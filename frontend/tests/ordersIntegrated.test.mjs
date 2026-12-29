/* ERP COMPANY — FOODMANAGER
 * @file tests/ordersIntegrated.test.mjs
 * @module Orders
 * @layer Tests
 * @description EN: Order client transport and synchronization safety / PT: Segurança de transporte e sincronização de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Persistent client contracts / Contratos do cliente persistente
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createOrdersApi,projectOrder,printingChoices,projectPrinting} from '../src/features/orders/ordersApi.js'
import {createOrdersSync} from '../src/features/orders/ordersSync.js'
import {createCartController} from '../src/features/pdv/cartController.js'
import {applyCommand,project} from '../../backend/src/pdv/model.js'
const uuid=randomUUID,shift=uuid(),date='2026-12-27',serverNow=10000,productId=uuid()
const err=status=>Object.assign(new Error('not confirmed'),{status})
const raw=(number=1,patch={})=>({id:uuid(),number,date,shift,mode:'dineIn',customerName:'Cliente QA',note:'Observação geral',createdAt:1000,updatedAt:1000,state:'awaiting',revision:0,payment:'unpaid',active:true,lines:[{id:uuid(),qty:2,name:'Pastel QA',note:'Sem cebola',removal:'',extras:[],lineCents:2800}],totalCents:2800,receivedCents:0,rights:{start:true,ready:true,complete:false},...patch})
const envelope=(data,status=200)=>({status,json:async()=>({success:true,data})})
const page=(orders,next=null,patch={})=>({shift,date,serverNow,orders,next,...patch})
test('36.3 • project operational state, general note, authoritative totals and financial redaction',()=>{
  const x=raw(),o=projectOrder(x);assert.equal(o.stage,'Aguardando preparo');assert.equal(o.note,'Observação geral');assert.equal(o.items[0].note,'Sem cebola');assert.equal(o.totalCents,2800);assert.equal(o.canPay,false);assert.equal(o.canEdit,false);
  const {totalCents,receivedCents,...hidden}=x;const redacted=projectOrder(hidden);assert.equal(redacted.totalCents,null);assert.equal(redacted.items[0].totalCents,null);assert.equal(Object.hasOwn(redacted,'receivedCents'),false);
  assert.throws(()=>projectOrder({...x,totalCents:1}));assert.throws(()=>projectOrder({...x,active:false}));assert.throws(()=>projectOrder({...x,revision:-1}));
})
test('36.3 • list all 51 rows with scoped cursor and server clock, no client scope or cache',async()=>{
  const rows=Array.from({length:51},(_,i)=>raw(i+1)),calls=[];const api=createOrdersApi(async(path,opts)=>{calls.push({path,opts});return envelope(path.endsWith('/0')?page(rows.slice(0,50),50):page(rows.slice(50)))});const data=await api.list();assert.equal(data.orders.length,51);assert.equal(data.serverNow,serverNow);assert.deepEqual(calls.map(x=>x.path),['/api/v1/orders/current/0','/api/v1/orders/current/50']);assert.ok(calls.every(x=>x.opts.method==='GET'&&x.opts.body===undefined&&x.opts.credentials==='same-origin'&&x.opts.cache==='no-store'&&x.opts.redirect==='error'));
})
test('36.3 • reject inconsistent shift, duplicate or invalid cursor without publishing partial list',async()=>{
  const rows=Array.from({length:50},(_,i)=>raw(i+1));for(const tail of [page([raw(51)],null,{shift:'foreign'}),page([raw(50)]),page([{...raw(51),id:rows[0].id}]),page([raw(51)],51)]){const api=createOrdersApi(async path=>envelope(path.endsWith('/0')?page(rows,50):tail));await assert.rejects(api.list())}
})
test('36.3 • send only confirmation contract, preserve note and respect server action rights',async()=>{
  const order=raw(),op=uuid(),calls=[];const api=createOrdersApi(async(path,opts)=>{calls.push({path,opts});return envelope(path.endsWith('confirm')?{order}: {order:{...order,state:'ready',revision:1,updatedAt:2000,rights:{start:false,ready:false,complete:true}},appliedRevision:1},path.endsWith('confirm')?201:200)});
  const body={workspaceId:uuid(),draftId:order.id,expectedRevision:2,operationId:op,customerName:'QA',note:'Observação',totalCents:1};const o=await api.confirm(body);assert.deepEqual(JSON.parse(calls[0].opts.body),{workspaceId:body.workspaceId,draftId:order.id,expectedRevision:2,operationId:op,customerName:'QA',note:'Observação'});await assert.rejects(api.command(o,'Concluído',uuid()));assert.equal(calls.length,1);const result=await api.command(o,'Pronto',op);assert.equal(result.stage,'Pronto');assert.deepEqual(JSON.parse(calls[1].opts.body),{operationId:op,expectedRevision:0,action:'ready'});
})
test('36.3 • single-flight reads, queued refresh after confirmation and no initial arrival sound',async()=>{
  const a=projectOrder(raw()),b=projectOrder(raw(2));let calls=0,release,arrivals=0;const api={list:async()=>{calls++;if(calls===1)return new Promise(resolve=>{release=resolve});return page([a,b])}};const c=createOrdersSync({api,now:()=>3000,onArrival:n=>{arrivals+=n}});const first=c.start();assert.equal(await c.refresh(),false);assert.equal(await c.refresh({afterMutation:true}),false);assert.equal(calls,1);release(page([a]));await first;await new Promise(resolve=>setImmediate(resolve));assert.equal(calls,2);assert.equal(arrivals,1);assert.equal(c.getSnapshot().orders[1].freshAt,3000);assert.equal(c.getSnapshot().clockOffset,7000);c.stop();assert.deepEqual(c.getSnapshot().orders,[]);
})
test('36.3 • action response lost or conflict refreshes authoritative state without mutation replay',async()=>{
  const a=projectOrder(raw());let data=a,writes=0,reads=0;const api={list:async()=>{reads++;return page([data])},command:async()=>{writes++;data={...a,revision:1,stage:'Pronto',rights:{start:false,ready:false,complete:true}};throw err(503)}};const c=createOrdersSync({api});await c.start();await c.change(a.id,'Pronto');assert.equal(writes,1);assert.equal(reads,2);assert.equal(c.getSnapshot().orders[0].stage,'Pronto');assert.match(c.getSnapshot().error,/nenhuma operação foi reenviada/);assert.equal(await c.change(a.id,'Pronto'),false);c.stop();
})
test('36.3 • denial/offline and late reads clear private projection, no stale publication',async()=>{
  const a=projectOrder(raw());let release,deny=false;const api={list:async()=>deny?Promise.reject(err(403)):page([a])};const c=createOrdersSync({api});await c.start();deny=true;await c.refresh();assert.equal(c.getSnapshot().verified,false);assert.deepEqual(c.getSnapshot().orders,[]);deny=false;await c.start();api.list=()=>new Promise(resolve=>{release=resolve});const pending=c.refresh();c.suspend();release(page([a]));await pending;assert.deepEqual(c.getSnapshot().orders,[]);assert.equal(c.getSnapshot().verified,false);c.stop();
})
const ctx={allow:()=>true},menu={revision:1,rights:{read:true},rows:[{id:productId,kind:'product',productKind:'prepared',active:true,availability:'available',name:'Pastel QA',code:1,priceCents:1400}]};
const scope={company:'alpha',unit:'lab_'+ 'a'.repeat(24),operator:'qa'};
function cartLab(){
  let w,stored,mode='ok';const attempts=[],readCalls=[];const workspace=()=>project(w,ctx,menu);
  const api={create:async()=>{w={id:uuid(),revision:0,closed:false,drafts:[],invalidatedDrafts:[]};return workspace()},read:async()=>{readCalls.push('read');return workspace()},command:async(_id,b)=>{w=applyCommand(w,b.action,b.input,ctx,menu);return {workspace:workspace()}}};
  const ordersApi={confirm:async b=>{attempts.push(structuredClone(b));if(mode==='conflict')throw err(409);if(!stored)stored={id:b.draftId,number:1};if(mode==='lost'){mode='ok';throw err(503)}w.drafts=w.drafts.filter(d=>d.id!==b.draftId);w.revision++;return stored;},receipt:async draftId=>{if(stored?.id!==draftId)throw err(404);return stored}};
  const c=createCartController({api,ordersApi,uuid});c.bind(scope);c.setGate(1);
  const add=async()=>{const draftId=c.getSnapshot().active;await c.command('add',{draftId,productId,qty:1,extras:[],removal:'',note:''});return draftId};
  return {c,attempts,readCalls,add,mode:m=>{mode=m}}
}
test('36.3 • confirm selected draft, preserve other draft and general note',async()=>{
  const l=cartLab(),c=l.c;await c.newDraft();const first=await l.add();c.contact(first,'name','QA');c.contact(first,'note','Nota geral');await c.newDraft();const second=await l.add();c.select(first);await c.confirmDraft();assert.equal(c.getSnapshot().pending,null);assert.deepEqual(c.getSnapshot().confirmedOrder,{id:first,number:1});assert.deepEqual(c.getSnapshot().workspace.drafts.map(d=>d.id),[second]);assert.equal(l.attempts[0].note,'Nota geral');assert.equal(l.attempts[0].customerName,'QA');
})
test('36.3 • lost response, automatic read only, explicit same operation retry and no duplicate',async()=>{
  const l=cartLab(),c=l.c;await c.newDraft();const draftId=await l.add();l.mode('lost');await c.confirmDraft();assert.equal(c.getSnapshot().pending.kind,'confirm');assert.equal(await c.newDraft(),false);assert.equal(await c.discard(),false);await c.refresh();assert.equal(l.attempts.length,1);assert.equal(c.getSnapshot().pending.kind,'confirm');assert.match(c.getSnapshot().notice,/Pedido localizado/);await c.refresh({retryConfirmation:true});assert.equal(l.attempts.length,2);assert.deepEqual(l.attempts[1],l.attempts[0]);assert.equal(c.getSnapshot().confirmedOrder.id,draftId);assert.equal(c.getSnapshot().workspace.drafts.length,0);
})
test('36.3 • definitive conflict releases same draft only after reconciliation, no blind retry',async()=>{
  const l=cartLab(),c=l.c;await c.newDraft();const draftId=await l.add();l.mode('conflict');await c.confirmDraft();assert.equal(l.attempts.length,1);assert.equal(c.getSnapshot().pending,null);assert.equal(c.getSnapshot().workspace.drafts[0].id,draftId);assert.match(c.getSnapshot().notice,/Confirmação recusada/);assert.equal(c.getSnapshot().confirmedOrder,null);
})
test('36.3 • delivery and empty drafts cannot use confirm and scope changes reset data',async()=>{
  const l=cartLab(),c=l.c;await c.newDraft();assert.equal(await c.confirmDraft(),false);const draftId=await l.add();await c.command('changeMode',{draftId,mode:'delivery'});assert.equal(await c.confirmDraft(),false);assert.equal(l.attempts.length,0);c.bind({...scope,unit:'other'});assert.equal(c.getSnapshot().workspace,null);
})

test('42.3 • print API exact request, redaction and explicit operation identity',async()=>{const orderId=uuid(),operationId=uuid(),b={operationId,expectedRevision:0,event:'original',eventRevision:0,vias:['kitchen'],reason:'QA'},receipt={operationId,event:'original',eventRevision:0,at:1000,actor:'qa',items:[{via:'kitchen',kind:'reprint',state:'pendingIntegration'}]},calls=[];const p={orderId,orderRevision:0,canRequest:true,canRecover:false,canCustomer:false,automatic:[{event:'original',eventRevision:0,via:'kitchen',state:'accepted',attempts:1,createdAt:1000}],outbox:[],manual:[]};const api=createOrdersApi(async(path,opts)=>{calls.push({path,opts});return envelope(opts.method==='POST'?receipt:p)});assert.deepEqual(await api.printing(orderId),p);assert.equal(printingChoices(p)[0].vias[0].enabled,true);assert.deepEqual(await api.print(orderId,b),receipt);assert.deepEqual(JSON.parse(calls[1].opts.body),b);assert.throws(()=>projectPrinting({...p,automatic:[{...p.automatic[0],via:'customer'}]},orderId));assert.equal(projectOrder(raw(1,{printingAccess:true})).printingAccess,true);});
test('42.3 • choices block in-flight, uncertain, outbox, missing original and unauthorized; accepted repeat available',()=>{const orderId=uuid(),base={orderId,orderRevision:1,canRequest:true,canRecover:false,canCustomer:true,automatic:[{event:'change',eventRevision:1,via:'kitchen',state:'accepted',attempts:1,createdAt:1000}],manual:[],outbox:[]};assert.equal(printingChoices(base)[0].vias[1].enabled,true);for(const state of ['pendingIntegration','pending','reserved','sending','failed','uncertain','cancelled','accepted']){const p={...base,manual:[{operationId:uuid(),event:'change',eventRevision:1,at:1000,actor:'qa',items:[{via:'customer',kind:'firstManual',state}]}]};assert.equal(printingChoices(p)[0].vias[1].enabled,state==='accepted')}assert.ok(printingChoices({...base,canRequest:false})[0].vias.every(v=>!v.enabled));assert.ok(printingChoices({...base,outbox:[{event:'change',eventRevision:1,vias:['kitchen']}]})[0].vias.every(v=>!v.enabled));});

test('42.4 • exact recovery API and UI hint; found not transport accepted, pending resolution blocks',async()=>{const orderId=uuid(),operationId=uuid(),b={operationId,expectedRevision:0,event:'original',eventRevision:0,via:'kitchen',targetOperationId:null,expectedState:'uncertain',decision:'found',reason:'QA'},receipt={operationId,event:'original',eventRevision:0,at:1000,actor:'qa',decision:'found',targetOperationId:null,items:[{via:'kitchen',kind:'conference',state:'pendingIntegration'}]},calls=[];const p={orderId,orderRevision:0,canRequest:true,canRecover:true,canCustomer:false,automatic:[{event:'original',eventRevision:0,via:'kitchen',state:'uncertain',attempts:1,createdAt:1000}],outbox:[],manual:[]};const api=createOrdersApi(async(path,opts)=>{calls.push({path,opts});return envelope(opts.method==='POST'?receipt:p)});assert.equal(printingChoices(await api.printing(orderId))[0].vias[0].recoverable,true);assert.deepEqual(await api.recoverPrint(orderId,b),receipt);assert.deepEqual(JSON.parse(calls[1].opts.body),b);assert.equal(printingChoices({...p,manual:[receipt]})[0].vias[0].recoverable,false);const found={...p,automatic:[{...p.automatic[0],resolution:'found'}],manual:[{...receipt,items:[{...receipt.items[0],state:'confirmedFound'}]}]};assert.equal(printingChoices(projectPrinting(found,orderId))[0].vias[0].state,'confirmedFound');assert.equal(printingChoices(found)[0].vias[0].enabled,true);assert.equal(printingChoices(found)[0].vias[0].recoverable,false);assert.throws(()=>projectPrinting({...p,automatic:[{...p.automatic[0],state:'accepted',resolution:'found'}]},orderId));});
