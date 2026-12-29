/* ERP COMPANY — FOODMANAGER
 * @file integration/orders.test.js
 * @module Orders
 * @layer Tests
 * @description EN: Real HTTP and MongoDB orders integration / PT: Integração HTTP e MongoDB de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.7
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.7 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-28 | 0.1.6 | Matheus Rodrigues | TEST | Dispatch simulation with real orders / Simulação de envio com pedidos reais de teste
 * @history 2026-12-28 | 0.1.5 | Matheus Rodrigues | TEST | Serial reconciliation / Conciliação serial
 * @history 2026-12-28 | 0.1.4 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
 * @history 2026-12-27 | 0.1.3 | Matheus Rodrigues | FIX | Verify persisted financial inspection / Verificar inspeção financeira persistida
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FEAT | Integrated financial regression / Regressão financeira integrada
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {startLab} from './lab27.js';
import {createQueueProcessor} from '../src/printing/queueProcessor.js';
import {createIntegratedPrintWorker} from '../src/printing/integratedWorker.js';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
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
  // EN: Materialize durable snapshots after HTTP restart; independently reserve each copy. PT: Materializar snapshots após reinício HTTP; reservar cada via independentemente.
  assert.ok(persisted.every(o=>o.printOutbox.length===1&&o.printOutbox[0].event==='original'));
  const ps=lab.cashQa.printScope;let clock=Date.now();const q=lab.cashQa.printHarness(()=>clock);
  const queueProcessor=createQueueProcessor({scope:ps,worker:'qa-worker',queue:q});t.after(()=>queueProcessor.stop());
  const p2=createQueueProcessor({scope:ps,worker:'qa-worker',queue:lab.cashQa.printHarness(()=>clock)});t.after(()=>p2.stop());
  const results=await Promise.all([queueProcessor.cycle(),queueProcessor.cycle(),p2.cycle()]);assert.ok(results.every(r=>r.dispatch==='blocked'));
  assert.ok((await lab.cashQa.inspectPrintJobs()).every(j=>j.state==='pending'));
  assert.equal((await lab.cashQa.inspectPrintJobs()).length,4);
  assert.ok((await lab.cashQa.inspectOrders()).every(o=>o.printOutbox.length===0));
  const [j1,j2]=await Promise.all([q.reserve(ps,'qa-pc'),q.reserve(ps,'qa-tablet')]);assert.notEqual(j1.id,j2.id);
  await q.start(ps,'qa-pc',j1.id,j1.token);await q.settle(ps,'qa-pc',j1.id,j1.token,'accepted');
  await q.start(ps,'qa-tablet',j2.id,j2.token);clock+=30001;
  await lab.cashQa.restartHttp();const q2=lab.cashQa.printHarness(()=>clock);const restart=createQueueProcessor({scope:ps,worker:'qa-worker',queue:q2});t.after(()=>restart.stop());assert.equal((await restart.cycle()).recovered,1);
  assert.equal((await q2.inspect(ps,'qa-worker',j1.id)).state,'accepted');assert.equal((await q2.inspect(ps,'qa-worker',j2.id)).state,'uncertain');
  assert.equal((await q2.reconcile(ps,'qa-worker')).jobs,0);
  // EN: Stage 42.2 persists requests but cannot dispatch them. PT: 42.2 persiste solicitações sem despachá-las.
  const printJob=(await lab.cashQa.inspectPrintJobs()).find(j=>j._id===j1.id),uncertainJob=(await lab.cashQa.inspectPrintJobs()).find(j=>j._id===j2.id);
  const printPath=orders+'/'+printJob.orderId+'/printing',uncertainPath=orders+'/'+uncertainJob.orderId+'/printing';
  const persistedBefore=await lab.cashQa.inspectOrders(),printedOrder=persistedBefore.find(o=>o.id===printJob.orderId),uncertainOrder=persistedBefore.find(o=>o.id===uncertainJob.orderId);
  const manual={operationId:randomUUID(),expectedRevision:printedOrder.revision,event:printJob.event,eventRevision:printJob.eventRevision,vias:[printJob.via],reason:'QA'};
  await b(printPath,{status:403});await post(b,printPath,manual,403);
  await post(a,uncertainPath,{...manual,operationId:randomUUID(),expectedRevision:uncertainOrder.revision,event:uncertainJob.event,eventRevision:uncertainJob.eventRevision,vias:[uncertainJob.via]},409);
  const requested=await post(a,printPath,manual);assert.equal(requested.items[0].state,'pendingIntegration');assert.deepEqual(await post(a,printPath,manual),requested);await post(a,printPath,{...manual,operationId:randomUUID()},409);
  await lab.cashQa.restartHttp();const printHistory=await a(printPath);assert.equal(printHistory.manual.length,1);assert.equal(printHistory.manual[0].operationId,manual.operationId);assert.equal((await lab.cashQa.inspectPrintJobs()).length,4);
  const after=(await lab.cashQa.inspectOrders()).find(o=>o.id===printJob.orderId);assert.equal(after.revision,printedOrder.revision);assert.equal(after.totalCents,printedOrder.totalCents);assert.equal(after.payment,printedOrder.payment);assert.deepEqual(after.ledger,printedOrder.ledger);assert.equal(after.manualPrintRequests.length,1);assert.equal(after.manualPrintRevision,1);
  await post(a,auth+'/devices/revoke',{id:pending.id,reason:'QA',confirm:true});await b(orders+'/current/0',{status:401});
  await a('/api/v1/pdv/payments',{status:404});await logout(a);await a(orders+'/current/0',{status:401});
});

test('37.4 • HTTP/MongoDB: receipts, correction, concurrency, edit, cancellation and refund',{timeout:300000},async t=>{
  const lab=await startLab(null,{cashQa:true});t.after(()=>lab.close());
  const a=client(lab.origin),b=client(lab.origin),owner=lab.accounts[0],reception=lab.accounts[8];
  await post(a,auth+'/devices/activate',{username:owner.username,password:owner.password,code:lab.code});await login(a,owner);
  const categories=await post(a,'/api/v1/catalogs',{id:null,type:'product_category',revision:0,value:{name:'Categoria QA',description:'',active:true,color:'#013e34',position:1,parentId:'',expenseId:''}});
  const category=categories.entries.find(x=>x.type==='product_category');
  const p=(await post(a,products,{revision:categories.revision,value:{name:'Pastel QA',description:'',kind:'prepared',categoryId:category.id,subcategoryId:null,fillingId:null,beverage:null,priceCents:1400}},201)).rows[0];
  const menu=await a(menuPath);await post(a,menuPath+'/'+p.id+'/availability',{revision:menu.revision,kind:'product',availability:'available'});
  const methods={};let rev=0;
  for(const method of ['cash','pix','credit','debit']){const list=await post(a,'/api/v1/catalogs/payments',{id:null,revision:rev++,value:{method,name:method,active:true,position:rev,channels:['dineIn','takeaway']}});methods[method]=list.entries.find(m=>m.method===method).id;}
  const terminal=(await post(a,'/api/v1/catalogs/terminals',{id:null,revision:0,value:{name:'Terminal QA',active:true,code:'MQ-QA',operator:'QA',model:'',serial:'',notes:'',accepted:['credit','debit'],uses:['counter']}})).entries[0].id;
  await post(a,'/api/v1/cash/open',{revision:0});
  const pending=await post(b,auth+'/devices/request',{username:owner.username,password:owner.password});await post(a,auth+'/devices/approve',{id:pending.id,confirm:true,name:'Recepção QA',purpose:'PDV',expiresAt:null});await login(b,reception);
  let w=await post(a,pdv,{correlationId:randomUUID()},201);const path=pdv+'/'+w.id+'/commands';w=(await post(a,path,operation(w,'createDraft',{mode:'dineIn'}))).workspace;const draftId=w.drafts[0].id;
  w=(await post(a,path,operation(w,'add',{draftId,productId:p.id,qty:2,extras:[],removal:'',note:''}))).workspace;
  const {order}=await post(a,orders+'/confirm',{workspaceId:w.id,draftId,expectedRevision:w.revision,operationId:randomUUID(),customerName:''},201);
  const fp=orders+'/'+order.id+'/financial',opts=await b(orders+'/'+order.id+'/payment-options');assert.equal(opts.methods.length,4);assert.equal(opts.terminals[0].id,terminal);
  const cmd=(expectedRevision,action,input)=>({operationId:randomUUID(),expectedRevision,action,input});
  const first=cmd(0,'receive',{methodId:methods.cash,terminalId:null,amountCents:1000,tenderCents:1500,confirmed:true});
  let x=await post(b,fp,first);assert.equal(x.order.balanceCents,1800);assert.equal(x.order.receipts[0].changeCents,500);
  const correct=cmd(1,'correct',{receiptId:first.operationId,methodId:methods.pix,terminalId:null,tenderCents:null,confirmed:true,reason:'Classificação QA'});
  x=await post(b,fp,correct);assert.equal(x.order.receipts[0].method,'pix');assert.equal(x.order.ledger[0].method,'cash');
  const second=cmd(2,'receive',{methodId:methods.credit,terminalId:terminal,amountCents:1800,tenderCents:null,confirmed:true});
  // EN: Two distinct actors compete for one revision. PT: Dois operadores disputam a mesma revisão.
  const third={...second,operationId:randomUUID()};const raw=(request,body)=>request(fp,{method:'POST',body,status:200}).then(v=>({ok:true,v}),e=>({ok:false,e}));
  const race=await Promise.all([raw(a,second),raw(b,third)]);assert.equal(race.filter(v=>v.ok).length,1);assert.equal(race.find(v=>!v.ok).e.actual,409);
  const winner=race[0].ok?second:third,operator=race[0].ok?a:b;
  await lab.cashQa.restartHttp();x=await post(operator,fp,winner);assert.equal(x.order.receivedCents,2800);assert.equal(x.order.ledger.length,3);assert.equal(x.order.payment,'paid');
  const paidInspection=await lab.cashQa.inspectOrders();assert.equal(paidInspection.length,1);assert.equal(paidInspection[0].id,order.id);assert.equal(paidInspection[0].receivedCents,2800);assert.deepEqual(paidInspection[0].ledger.map(e=>e.kind),['receive','correct','receive']);
  await post(b,fp,cmd(3,'discount',{kind:'cents',value:100,reason:'QA'}),403);
  const editBody=cmd(3,'edit',{commands:[{action:'increase',input:{lineId:order.lines[0].id,qty:1}}],note:'QA',reason:'QA edição'});const preview=await post(a,fp+'/preview',editBody);assert.equal(preview.totalCents,4200);assert.equal((await a(fp)).revision,3);const edited=await post(a,fp,{...editBody,input:{...editBody.input,expectedMenuRevision:preview.menuRevision}});assert.equal(edited.order.balanceCents,1400);assert.equal(edited.order.receivedCents,2800);
  const cancelled=await post(a,fp,cmd(4,'cancel',{reason:'QA cancelamento'}));assert.equal(cancelled.order.active,true);assert.equal(cancelled.order.balanceCents,-2800);
  await post(b,fp,cmd(5,'refund',{receiptId:first.operationId,amountCents:1000,confirmed:true,reason:'QA'}),403);
  await post(a,fp,cmd(5,'refund',{receiptId:first.operationId,amountCents:1000,confirmed:true,reason:'QA'}));
  x=await post(a,fp,cmd(6,'refund',{receiptId:winner.operationId,amountCents:1800,confirmed:true,reason:'QA'}));assert.equal(x.order.active,false);assert.equal(x.order.receivedCents,0);
  const summary=await a('/api/v1/cash/receipts/current');assert.equal(summary.orders,1);assert.equal(summary.netCents,0);assert.equal(summary.refundPendingCents,0);assert.equal(summary.methods.find(m=>m.method==='pix').refundedCents,1000);
  await b('/api/v1/cash/receipts/current',{status:403});
  await lab.cashQa.recoverAudit();const persisted=await lab.cashQa.inspectOrders();assert.equal(persisted.length,1);assert.equal(persisted[0].revision,7);assert.equal(persisted[0].auditPending.length,0);assert.equal(persisted[0].printIntent.length,4);assert.equal(persisted[0].receivedCents,0);assert.deepEqual(persisted[0].ledger.map(e=>e.kind),['receive','correct','receive','refund','refund']);
  assert.deepEqual(persisted[0].printOutbox.map(e=>e.event),['original','change','cancel']);
  assert.equal(persisted[0].printOutbox[0].snapshot.totalCents,2800);assert.equal(persisted[0].printOutbox[1].snapshot.totalCents,4200);
  const ps=lab.cashQa.printScope,q=lab.cashQa.printHarness(Date.now),sent=[];
  const integrated=createIntegratedPrintWorker({scope:ps,worker:'qa-worker',station:'qa-pc',queue:q,store:lab.cashQa.printStore(),authorize:lab.cashQa.printAuthorize,render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:'28/12/2026'}),transport:{probe:async()=>true,send:async({id,bytes})=>{assert.ok(Buffer.isBuffer(bytes));sent.push(id);return {state:'accepted',jobId:sent.length};}}});t.after(()=>integrated.stop());
  const initial=await integrated.cycle();assert.deepEqual(initial.reconciled,{recovered:0,events:3,jobs:4,dispatch:'blocked'});assert.equal(initial.dispatch.state,'accepted');
  for(let i=0;i<3;i++)assert.equal((await integrated.cycle()).dispatch.state,'accepted');
  assert.equal((await integrated.cycle()).dispatch.state,'idle');assert.equal(sent.length,4);assert.equal(new Set(sent).size,4);
  const jobs=await lab.cashQa.inspectPrintJobs();assert.equal(jobs.length,4);assert.deepEqual(jobs.map(j=>j.event+':'+j.via).sort(),['cancel:kitchen','change:kitchen','original:customer','original:kitchen']);assert.ok(jobs.every(j=>j.state==='accepted'));
  const byId=new Map(jobs.map(j=>[j._id,j.event+':'+j.via]));assert.deepEqual(sent.map(id=>byId.get(id)),['original:kitchen','original:customer','change:kitchen','cancel:kitchen']);
  assert.equal((await lab.cashQa.inspectOrders())[0].printOutbox.length,0);
});
