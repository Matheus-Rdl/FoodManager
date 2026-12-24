/* ERP COMPANY — FOODMANAGER
 * @file integration/pdvCart.test.js
 * @module PDV
 * @layer Tests
 * @description EN: Real HTTP and MongoDB cart integration / PT: Integração real HTTP e MongoDB do carrinho
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | Independent HTTP connections and sanitized diagnostics / Conexões HTTP independentes e diagnóstico sanitizado
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Scoped HTTP cart lifecycle / Ciclo HTTP delimitado do carrinho
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {startLab} from './lab27.js';
const auth='/api/v1/auth',pdv='/api/v1/pdv/workspaces',products='/api/v1/products',menuPath=products+'/menu';
// EN: A fresh socket per request avoids stale pooled connections after lab restart.
// PT: Uma conexão por requisição evita reutilizar sockets após reinício do laboratório.
function readHttp(url, {method, headers, body}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest(url, {method, headers: {...headers, Connection:'close'}, agent:false, signal:AbortSignal.timeout(30000)}, res => {
      const chunks=[];
      res.on('data', chunk => chunks.push(chunk));
      res.once('error', reject);
      res.once('end', () => resolve({status:res.statusCode, headers:res.headers, text:Buffer.concat(chunks).toString('utf8')}));
    });
    req.once('error', reject);
    req.end(body);
  });
}
// EN: No credentials, bodies, cookies or query values in diagnostics; no redirects or replay.
// PT: Sem credenciais, corpos, cookies ou valores de consulta no diagnóstico; sem redirecionar ou repetir.
function client(origin) {
  const lab=new URL(origin);
  assert.equal(lab.protocol,'http:');assert.equal(lab.hostname,'127.0.0.1');assert.ok(lab.port);
  assert.equal(lab.origin,origin);
  const cookies=new Map();let sequence=0;
  return async(path,{method='GET',body,status=200,foreign=false}={})=>{
    const url=new URL(path,origin);assert.equal(url.origin,origin);
    const route=url.pathname.replace(/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi,':id');
    const label=`HTTP #${++sequence} ${method} ${route}`;
    const data=body===undefined?undefined:JSON.stringify(body);
    let res;
    try {
      res=await readHttp(url,{method,headers:{Origin:foreign?'https://invalid.example':origin,Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(data===undefined?{}:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)})},body:data});
    } catch(error) {
      const code=error?.code??error?.name??'UNKNOWN';
      throw new Error(`${label}: transport failed (${/^[A-Za-z0-9_]+$/.test(code)?code:'UNKNOWN'})`);
    }
    for(const raw of res.headers['set-cookie']??[]){const pair=raw.split(';')[0],at=pair.indexOf('='),k=pair.slice(0,at),v=pair.slice(at+1);if(v)cookies.set(k,v);else cookies.delete(k);}
    assert.equal(res.status,status,label);assert.match(res.headers['cache-control']??'',/no-store/,label);
    if(status===204)return;
    let payload;try {payload=JSON.parse(res.text);} catch {throw new Error(`${label}: invalid JSON response`);}
    if(status<300){assert.equal(payload.success,true,label);return payload.data;}
    assert.equal(payload.status,status,label);
  };
}
const post=(request,path,body,status=200)=>request(path,{method:'POST',body,status});
const login=(request,account)=>post(request,auth+'/login',{username:account.username,password:account.password});
const logout=request=>post(request,auth+'/logout',undefined,204);
const operation=(w,action,input,operationId=randomUUID())=>({operationId,expectedRevision:w.revision,action,input});
test('35.1 • HTTP/MongoDB: authoritative cents, availability, isolated devices, receipts and revoked sessions',{timeout:300000},async t=>{
  const lab=await startLab(null,{cashQa:true});t.after(()=>lab.close());const a=client(lab.origin),b=client(lab.origin),owner=lab.accounts[0],attendant=lab.accounts[5];
  await a(pdv+'/'+randomUUID(),{status:401});await post(a,auth+'/devices/activate',{username:owner.username,password:owner.password,code:lab.code});await login(a,owner);
  const correlationId=randomUUID();await post(a,pdv,{correlationId},409);
  const categories=await post(a,'/api/v1/catalogs',{id:null,type:'product_category',revision:0,value:{name:'Categoria QA',description:'',active:true,color:'#013e34',position:1,parentId:'',expenseId:''}});const category=categories.entries.find(x=>x.type==='product_category');assert.ok(category);
  const productView=await post(a,products,{revision:categories.revision,value:{name:'Pastel QA',description:'',kind:'prepared',categoryId:category.id,subcategoryId:null,fillingId:null,beverage:null,priceCents:1400}},201);const p=productView.rows[0];
  const extras=await post(a,products+'/extras',{revision:productView.revision,value:{name:'Queijo QA',description:'',priceCents:600}},201);const e=extras.rows[0];
  let menu=await a(menuPath);for(const [item,kind] of [[p,'product'],[e,'extra']])menu=await post(a,menuPath+'/'+item.id+'/availability',{revision:menu.revision,kind,availability:'available'});
  await post(a,'/api/v1/cash/open',{revision:0});let w=await post(a,pdv,{correlationId},201);assert.equal(w.salesEnabled,false);assert.equal((await a(pdv+'/creation/'+correlationId)).id,w.id);assert.equal((await post(a,pdv,{correlationId},201)).id,w.id);
  const path=pdv+'/'+w.id,command=async(action,input)=>{const result=await post(a,path+'/commands',operation(w,action,input));w=result.workspace;return result;};await command('createDraft',{mode:'dineIn'});const draftId=w.drafts[0].id;
  const input={draftId,productId:p.id,qty:2,extras:[{id:e.id,qty:1}],removal:'',note:''};await post(a,path+'/commands',operation(w,'add',{...input,priceCents:1}),422);
  const first=operation(w,'add',input);let result=await post(a,path+'/commands',first);w=result.workspace;assert.equal(w.drafts[0].itemsSubtotalCents,4000);assert.deepEqual(await a(path+'/operations/'+first.operationId),result);assert.deepEqual(await post(a,path+'/commands',first),result);await post(a,path+'/commands',{...first,input:{...input,qty:3}},409);
  menu=await a(menuPath);await a(products+'/'+p.id,{method:'PATCH',body:{revision:menu.revision,value:{priceChange:{previousCents:1400,newCents:1600}}}});menu=await a(menuPath);await a(products+'/extras/'+e.id,{method:'PATCH',body:{revision:menu.revision,value:{priceChange:{previousCents:600,newCents:750}}}});
  await command('increase',{draftId,lineId:w.drafts[0].lines[0].id,qty:1});assert.equal(w.drafts[0].itemsSubtotalCents,6350);assert.deepEqual(w.drafts[0].lines.map(l=>l.baseCents),[1400,1600]);
  menu=await a(menuPath);await post(a,menuPath+'/'+e.id+'/availability',{revision:menu.revision,kind:'extra',availability:'manual'});w=await a(path);assert.equal(w.drafts[0].blocked,true);assert.equal(w.drafts[0].itemsSubtotalCents,6350);await post(a,path+'/commands',operation(w,'add',input),409);
  await command('personalize',{draftId,lineId:w.drafts[0].lines[0].id,qty:1,extras:[],removal:'Sem cebola',note:''});assert.equal(w.drafts[0].itemsSubtotalCents,5750);
  // EN: A distinct authorized browser and a distinct operator cannot read the original cart. PT: Outro navegador e operador não leem o carrinho original.
  const pending=await post(b,auth+'/devices/request',{username:owner.username,password:owner.password});await post(a,auth+'/devices/approve',{id:pending.id,confirm:true,name:'Tablet QA',purpose:'PDV',expiresAt:null});await login(b,attendant);
  await b(path,{status:403});await b(path+'/operations/'+first.operationId,{status:403});await b(products,{status:403});const cash=await b('/api/v1/cash/current');assert.equal(cash.status,'open');assert.equal(cash.detail,null);
  let own=await post(b,pdv,{correlationId:randomUUID()},201);assert.deepEqual(own.allowedModes,['dineIn','takeaway']);await post(b,pdv+'/'+own.id+'/commands',operation(own,'createDraft',{mode:'delivery'}),403);own=(await post(b,pdv+'/'+own.id+'/commands',operation(own,'createDraft',{mode:'takeaway'}))).workspace;assert.equal(own.drafts[0].mode,'takeaway');
  await post(a,auth+'/devices/revoke',{id:pending.id,reason:'QA',confirm:true});await b(pdv+'/'+own.id,{status:401});await a(path+'?scope=forged',{status:400});await a(path+'/commands',{method:'POST',body:operation(w,'clear',{draftId}),foreign:true,status:403});
  const add={draftId,productId:p.id,qty:1,extras:[],removal:'',note:''};const contenders=await Promise.allSettled([post(a,path+'/commands',operation(w,'add',add)),post(a,path+'/commands',operation(w,'add',add))]);assert.equal(contenders.filter(x=>x.status==='fulfilled').length,1);const conflict=contenders.find(x=>x.status==='rejected').reason;assert.equal(conflict.code,'ERR_ASSERTION');assert.equal(conflict.actual,409);assert.equal(conflict.expected,200);w=await a(path);assert.equal(w.drafts[0].itemsSubtotalCents,7350);
  // EN: No sale or payment endpoint; process recreation loses RAM, not persisted menu. PT: Sem endpoint de venda/pagamento; recriação perde RAM, não o cardápio persistido.
  await a('/api/v1/pdv/orders',{status:404});await a('/api/v1/pdv/payments',{status:404});t.diagnostic('35.1 • restarting isolated HTTP server; next requests must use fresh sockets');await lab.cashQa.restartHttp();await a(path,{status:409});assert.equal((await a(menuPath)).rows.find(x=>x.id===p.id).priceCents,1600);const fresh=await post(a,pdv,{correlationId:randomUUID()},201);assert.deepEqual(fresh.drafts,[]);await logout(a);await a(pdv+'/'+fresh.id,{status:401});await login(a,owner);await a(pdv+'/'+fresh.id,{status:409});
});
