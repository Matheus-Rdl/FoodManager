/* ERP COMPANY — FOODMANAGER
 * @file integration/orders.test.js
 * @module Orders
 * @layer Tests
 * @description EN: Real HTTP and MongoDB orders integration / PT: Integração HTTP e MongoDB de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Orders across sessions and restart / Pedidos entre sessões e reinício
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
const orders='/api/v1/orders';
test('36.2 • HTTP/MongoDB: scoped concurrent orders, durable receipt, state and print intention',{timeout:300000},async t=>{
  const lab=await startLab(null,{cashQa:true});t.after(()=>lab.close());
  const a=client(lab.origin),b=client(lab.origin),owner=lab.accounts[0],attendant=lab.accounts[5];
  await a(orders+'/current/0',{status:401});await post(a,auth+'/devices/activate',{username:owner.username,password:owner.password,code:lab.code});await login(a,owner);
  await a(orders+'/current/0',{status:409});
  const categories=await post(a,'/api/v1/catalogs',{id:null,type:'product_category',revision:0,value:{name:'Categoria QA',description:'',active:true,color:'#013e34',position:1,parentId:'',expenseId:''}});
  const category=categories.entries.find(x=>x.type==='product_category');assert.ok(category);
  const productView=await post(a,products,{revision:categories.revision,value:{name:'Pastel QA',description:'',kind:'prepared',categoryId:category.id,subcategoryId:null,fillingId:null,beverage:null,priceCents:1400}},201);
  const p=productView.rows[0];let menu=await a(menuPath);await post(a,menuPath+'/'+p.id+'/availability',{revision:menu.revision,kind:'product',availability:'available'});
  await post(a,'/api/v1/cash/open',{revision:0});
  const pending=await post(b,auth+'/devices/request',{username:owner.username,password:owner.password});await post(a,auth+'/devices/approve',{id:pending.id,confirm:true,name:'Tablet QA',purpose:'PDV',expiresAt:null});await login(b,attendant);
  async function draft(request,mode){let w=await post(request,pdv,{correlationId:randomUUID()},201);const path=pdv+'/'+w.id+'/commands';w=(await post(request,path,operation(w,'createDraft',{mode}))).workspace;const draftId=w.drafts[0].id;w=(await post(request,path,operation(w,'add',{draftId,productId:p.id,qty:2,extras:[],removal:'',note:'QA'}))).workspace;return {workspaceId:w.id,draftId,expectedRevision:w.revision,operationId:randomUUID(),customerName:''};}
  const first=await draft(a,'dineIn'),second=await draft(b,'takeaway');
  await post(a,orders+'/confirm',{...first,totalCents:1},422);
  const [x,y]=await Promise.all([post(a,orders+'/confirm',first,201),post(b,orders+'/confirm',second,201)]);
  assert.deepEqual([x.order.number,y.order.number].sort((l,r)=>l-r),[1,2]);assert.equal(x.order.totalCents,2800);assert.equal('totalCents' in y.order,false);assert.equal(x.order.id,first.draftId);assert.equal(y.order.id,second.draftId);
  assert.equal((await a(pdv+'/'+first.workspaceId)).drafts.length,0);assert.deepEqual(await post(a,orders+'/confirm',first,201),x);
  await post(a,orders+'/confirm',{...first,customerName:'Diferente'},409);await b(orders+'/confirmation/'+x.order.id,{status:404});
  const ownList=await a(orders+'/current/0'),counterList=await b(orders+'/current/0');assert.equal(ownList.orders.length,2);assert.deepEqual(ownList.orders.map(o=>o.id),counterList.orders.map(o=>o.id));assert.ok(counterList.orders.every(o=>!('totalCents' in o)&&o.lines.every(l=>!('baseCents' in l))));
  await a(orders+'/current/0?unit=other',{status:400});await post(b,orders+'/'+x.order.id+'/commands',{operationId:randomUUID(),expectedRevision:0,action:'ready'},403);
  const ready={operationId:randomUUID(),expectedRevision:0,action:'ready'};const prepared=await post(a,orders+'/'+x.order.id+'/commands',ready);assert.equal(prepared.order.state,'ready');assert.ok(prepared.order.readyAt);assert.deepEqual(await post(a,orders+'/'+x.order.id+'/commands',ready),prepared);
  await post(a,orders+'/'+x.order.id+'/commands',{operationId:randomUUID(),expectedRevision:0,action:'start'},409);
  const done=await post(a,orders+'/'+x.order.id+'/commands',{operationId:randomUUID(),expectedRevision:1,action:'complete'});assert.equal(done.order.state,'completed');assert.equal(done.order.payment,'unpaid');assert.equal(done.order.active,true);
  const delivery=await draft(a,'delivery');await post(a,orders+'/confirm',delivery,409);
  await lab.cashQa.restartHttp();const receipt=await a(orders+'/confirmation/'+x.order.id);assert.equal(receipt.state,'completed');assert.equal(receipt.id,x.order.id);assert.equal(receipt.number,x.order.number);
  assert.equal((await a(orders+'/current/0')).orders.length,2);assert.equal((await post(a,orders+'/confirm',first,201)).order.id,x.order.id);
  await lab.cashQa.recoverAudit();const persisted=await lab.cashQa.inspectOrders();assert.equal(persisted.length,2);assert.ok(persisted.every(o=>o.printIntent.length===2&&o.printIntent.every(p=>p.state==='pendingIntegration')&&(o.auditPending??[]).length===0));assert.equal(persisted.find(o=>o.id===x.order.id).history.length,3);
  await post(a,auth+'/devices/revoke',{id:pending.id,reason:'QA',confirm:true});await b(orders+'/current/0',{status:401});
  await a('/api/v1/pdv/payments',{status:404});await logout(a);await a(orders+'/current/0',{status:401});
});
