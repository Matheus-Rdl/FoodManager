/* ERP COMPANY — FOODMANAGER
 * @file tests/pdvCart.test.mjs
 * @module PDV
 * @layer Tests
 * @description EN: Cart transport and lifecycle tests / PT: Testes de transporte e ciclo do carrinho
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Cart client contracts / Contratos do cliente de carrinho
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createCartApi,validateWorkspace,validateCommand} from '../src/features/pdv/cartApi.js'
import {createCartController} from '../src/features/pdv/cartController.js'
import {applyCommand,project} from '../../backend/src/pdv/model.js'
const productId=randomUUID(),extraId=randomUUID(),scope={company:'alpha',unit:'u',operator:'owner'}
const ctx={allow:()=>true}
const menu=()=>({revision:1,rights:{read:true},rows:[{id:productId,kind:'product',productKind:'prepared',active:true,availability:'available',name:'Pastel QA',code:1,priceCents:1400},{id:extraId,kind:'extra',active:true,availability:'available',name:'Queijo QA',code:2,priceCents:600}]})
const error=status=>Object.assign(new Error('not confirmed'),{status})
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function lab(){
  let w=null,m=menu(),receipts=new Map(),correlation=null
  const calls=[],faults={};const view=()=>validateWorkspace(project(w,ctx,m))
  const api={
    async create(c){calls.push('create');correlation=c;w={id:randomUUID(),revision:0,closed:false,drafts:[],invalidatedDrafts:[]};if(faults.create)throw error(503);return view()},
    async creation(c){calls.push('creation');assert.equal(c,correlation);return view()},
    async read(id){calls.push('read');if(faults.read)throw error(faults.read);assert.equal(id,w.id);return view()},
    async command(id,body){calls.push(body.action);assert.equal(id,w.id);assert.equal(body.expectedRevision,w.revision);validateCommand(body);w=applyCommand(w,body.action,body.input,ctx,m);const r={receipt:{operationId:body.operationId,appliedRevision:w.revision},workspace:view()};receipts.set(body.operationId,r);if(faults.command)throw error(503);return r},
    async receipt(id,op){calls.push('receipt');assert.equal(id,w.id);if(faults.receipt)throw error(faults.receipt);return {...receipts.get(op),workspace:view()}}
  }
  const controller=createCartController({api,uuid:randomUUID});controller.bind(scope);controller.setGate(1)
  return {controller,calls,faults,api,view,getMenu:()=>m,changePrice(){m={...m,revision:m.revision+1,rows:m.rows.map(p=>p.id===productId?{...p,priceCents:1600}:p)}},blockExtra(){m={...m,revision:m.revision+1,rows:m.rows.map(p=>p.id===extraId?{...p,availability:'manual'}:p)}}}
}
const selected=c=>c.getSnapshot().workspace.drafts.find(d=>d.id===c.getSnapshot().active)
const add=(c,qty=1)=>c.command('add',{draftId:selected(c).id,productId,qty,extras:[{id:extraId,qty:1}],removal:'',note:''})
test('35.2 • server projection, price snapshots, partial personalization and blocked availability',async()=>{
  const l=lab(),c=l.controller;assert.equal(await c.newDraft(),true);await add(c,2);assert.equal(selected(c).itemsSubtotalCents,4000)
  l.changePrice();c.setGate(2);await tick();assert.equal(selected(c).itemsSubtotalCents,4000);assert.equal(selected(c).lines[0].priceChanged,true)
  await c.command('increase',{draftId:selected(c).id,lineId:selected(c).lines[0].id,qty:1});assert.equal(selected(c).itemsSubtotalCents,6200)
  await c.command('personalize',{draftId:selected(c).id,lineId:selected(c).lines[0].id,qty:1,extras:[],removal:'Sem cebola',note:'QA'});assert.equal(selected(c).itemsSubtotalCents,5600)
  l.blockExtra();c.setGate(3);await tick();assert.equal(selected(c).blocked,true);assert.equal(selected(c).itemsSubtotalCents,5600)
  await c.command('remove',{draftId:selected(c).id,lineId:selected(c).lines.find(x=>x.blocked).id});assert.equal(selected(c).lines.length,2)
})
test('35.2 • independent drafts, local contacts, mode changes and explicit close',async()=>{
  const {controller:c,calls}=lab();await c.newDraft();const first=selected(c).id;await add(c);c.contact(first,'name','Cliente QA');await c.newDraft();assert.notEqual(selected(c).id,first);assert.equal(selected(c).itemsSubtotalCents,0);assert.equal(c.getSnapshot().contacts[selected(c).id],undefined)
  await c.command('changeMode',{draftId:selected(c).id,mode:'delivery'});assert.equal(selected(c).deliveryFeeCents,null);c.select(first);assert.equal(c.getSnapshot().contacts[first].name,'Cliente QA');assert.equal(selected(c).itemsSubtotalCents,2000);assert.equal(await c.discard(),true);assert.equal(calls.at(-1),'close');assert.equal(c.getSnapshot().workspace,null)
})
test('35.2 • uncertain creation is recovered with GET only, never automatically repeated',async()=>{
  const {controller:c,calls,faults}=lab();faults.create=true;assert.equal(await c.newDraft(),false);assert.equal(c.getSnapshot().pending.kind,'creation');assert.equal(await c.newDraft(),false);await c.refresh();assert.equal(c.getSnapshot().pending,null);assert.equal(c.getSnapshot().workspace.drafts.length,0);await c.newDraft();assert.deepEqual(calls,['create','creation','createDraft'])
})
test('35.2 • lost command response recovers receipt without duplicate addition',async()=>{
  const {controller:c,calls,faults}=lab();await c.newDraft();faults.command=true;assert.equal(await add(c),false);assert.equal(await add(c),false);assert.equal(c.getSnapshot().pending.kind,'command');await c.refresh();assert.equal(selected(c).itemsSubtotalCents,2000);assert.equal(calls.filter(x=>x==='add').length,1);assert.equal(calls.at(-1),'receipt')
})
test('35.2 • offline/suspension hides projection until GET, keeps verified contacts only in same scope',async()=>{
  const {controller:c,calls}=lab();await c.newDraft();await add(c);const id=selected(c).id;c.contact(id,'name','QA');c.pause();assert.equal(c.getSnapshot().visible,false);assert.equal(await add(c),false);c.setGate(1);await tick();assert.equal(c.getSnapshot().visible,true);assert.equal(c.getSnapshot().contacts[id].name,'QA');assert.equal(calls.at(-1),'read');c.bind({...scope,unit:'other'});assert.equal(c.getSnapshot().workspace,null);assert.deepEqual(c.getSnapshot().contacts,{})
})
test('35.2 • permission denial hides and clears private data; session expiry drops workspace',async()=>{
  const {controller:c,faults}=lab();await c.newDraft();await add(c);c.contact(selected(c).id,'name','QA');faults.read=403;await c.refresh();assert.equal(c.getSnapshot().workspace,null);assert.deepEqual(c.getSnapshot().contacts,{});assert.equal(c.getSnapshot().visible,false);faults.read=401;c.setGate(1);await tick();assert.equal(c.getSnapshot().workspace,null);assert.match(c.getSnapshot().notice,/Sessão encerrada/)
})
test('35.2 • aborted late response cannot publish after scope change',async()=>{
  const l=lab(),c=l.controller;await c.newDraft();const previous=l.view();let resolve;l.api.read=()=>new Promise(r=>resolve=r);const req=c.refresh();c.bind({...scope,operator:'other'});resolve(previous);await req;assert.equal(c.getSnapshot().workspace,null);assert.equal(c.getSnapshot().visible,false)
})
test('35.2 • lost workspace stays blocked until explicit abandonment',async()=>{
  const {controller:c,faults}=lab();await c.newDraft();faults.read=409;await c.refresh();assert.equal(c.getSnapshot().lost,true);assert.equal(await c.newDraft(),false);c.abandon();assert.equal(c.getSnapshot().workspace,null);assert.match(c.getSnapshot().notice,/descartada/)
})
test('35.2 • API exact HTTP paths, same-origin, commands without money or scope',async()=>{
  const l=lab(),c=l.controller;await c.newDraft();const w=l.view(),op=randomUUID(),cor=randomUUID(),calls=[]
  const api=createCartApi(async(path,options)=>{calls.push({path,options});return {status:path.endsWith('workspaces')?201:200,json:async()=>({success:true,data:path.includes('/commands')||path.includes('/operations/')?{receipt:{operationId:op,appliedRevision:w.revision},workspace:w}:w})}})
  await api.create(cor);await api.creation(cor);await api.read(w.id);await api.command(w.id,{operationId:op,expectedRevision:w.revision,action:'clear',input:{draftId:w.drafts[0].id}});await api.receipt(w.id,op)
  assert.deepEqual(calls.map(x=>x.options.method),['POST','GET','GET','POST','GET']);assert.ok(calls.every(x=>x.options.credentials==='same-origin'&&x.options.cache==='no-store'&&x.options.redirect==='error'));assert.ok(calls.filter(x=>x.options.method==='GET').every(x=>x.options.body===undefined));assert.match(calls[1].path,/\/creation\//);assert.match(calls[4].path,/\/operations\//)
  await assert.rejects(api.command(w.id,{operationId:op,expectedRevision:w.revision,action:'add',input:{draftId:w.drafts[0].id,productId,qty:1,extras:[],removal:'',note:'',priceCents:1}}));assert.equal(calls.length,5)
})
test('35.2 • malformed projection and forged totals rejected; no false commercial release',async()=>{
  const l=lab(),c=l.controller;await c.newDraft();await add(c);const w=l.view();for(const change of [{salesEnabled:true},{catalogRevision:-1},{drafts:[{...w.drafts[0],itemsSubtotalCents:1}]},{drafts:[{...w.drafts[0],deliveryFeeCents:0}]}])assert.throws(()=>validateWorkspace({...w,...change}));let n=0;await assert.rejects(createCartApi(async()=>{n++;throw new Error('offline')}).create(randomUUID()));assert.equal(n,1)
})

test('42.5 • passive verified read preserves local typing but blocks server commands',async()=>{
  const l=lab(),c=l.controller;await c.newDraft();await add(c);const id=selected(c).id;c.contact(id,'name','Cliente ');
  const snapshot=l.view();let release;l.api.read=()=>new Promise(r=>release=r);const task=c.refresh();
  assert.equal(c.getSnapshot().refreshing,true);assert.equal(c.getSnapshot().busy,true);
  c.contact(id,'name','Cliente fictício');c.contact(id,'note','Digitando durante a consulta');assert.equal(c.getSnapshot().contacts[id].name,'Cliente fictício');assert.equal(await add(c),false);assert.equal(await c.confirmDraft(),false);
  release(snapshot);await task;assert.equal(c.getSnapshot().refreshing,false);assert.equal(c.getSnapshot().contacts[id].note,'Digitando durante a consulta');assert.equal(c.getSnapshot().contacts[id].name,'Cliente fictício');assert.equal(c.getSnapshot().verified,true);
});
test('42.5 • a changed gate, denial or unresolved mutation never permits local edits',async()=>{
  const l=lab(),c=l.controller;await c.newDraft();const id=selected(c).id;c.contact(id,'name','Original');let release;l.api.read=()=>new Promise(r=>release=r);const task=c.refresh();c.setGate(2);c.contact(id,'name','Bloqueado');assert.equal(c.getSnapshot().contacts[id].name,'Original');c.deny();release(l.view());await task;assert.deepEqual(c.getSnapshot().contacts,{});assert.equal(c.getSnapshot().refreshing,false);assert.equal(c.getSnapshot().verified,false);
  const other=lab(),o=other.controller;await o.newDraft();const otherId=selected(o).id;o.contact(otherId,'name','Original');other.faults.command=true;await add(o);o.contact(otherId,'name','Bloqueado');assert.equal(o.getSnapshot().contacts[otherId].name,'Original');assert.equal(o.getSnapshot().refreshing,false);
});
