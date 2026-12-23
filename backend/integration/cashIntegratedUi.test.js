/* ERP COMPANY — FOODMANAGER
 * @file integration/cashIntegratedUi.test.js
 * @module Cash
 * @layer Tests
 * @description EN: Cash HTTP MongoDB and browser integration / PT: Integração HTTP MongoDB e navegador do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.2.0 | Matheus Rodrigues | TEST | Real cash and menu browser flow / Fluxo real de Caixa e Cardápio no navegador
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Cash HTTP MongoDB and browser integration / Integração HTTP MongoDB e navegador do Caixa
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {seedQaProducts,seedQaExtras,seedQaMenu} from './qaProductFixtures.js';
const root='/api/v1/cash';
async function status(context,origin,path,body){const res=await context.request.post(origin+path,{headers:{Origin:origin},data:body,maxRedirects:0});try{return res.status();}finally{await res.dispose();}}
async function secondDevice(browser,lab,ownerApi,index){
  const account=typeof index==='number'?lab.accounts[index]:index;
  const context=await browser.newContext(),api=createLabApi(context.request,lab.origin);
  const pending=await api.post('/api/v1/auth/devices/request',{username:account.username,password:account.password});
  await ownerApi.post('/api/v1/auth/devices/approve',{id:pending.id,name:'Dispositivo QA '+randomUUID().slice(0,8),purpose:'Balcão',confirm:true,expiresAt:null});
  await api.post('/api/v1/auth/login',{username:account.username,password:account.password});return {context,api,account};
}
test('33.2 • two authenticated devices, request, atomic concurrent opening, reload and logout',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext(),owner=lab.accounts[0],api=createLabApi(context.request,lab.origin);await loginLabOwner(api,owner,lab.code);
  const reception=await secondDevice(browser,lab,api,8),manager=await secondDevice(browser,lab,api,3),attendant=await secondDevice(browser,lab,api,5);
  const first=await context.newPage(),second=await reception.context.newPage(),errors=[];for(const page of [first,second])page.on('pageerror',e=>errors.push(e.name));
  await first.goto(lab.origin+'/vendas');await first.getByRole('button',{name:'Abrir Caixa',exact:true}).waitFor();
  await second.goto(lab.origin+'/vendas');await second.getByRole('button',{name:'Solicitar abertura',exact:true}).waitFor();
  assert.equal(await second.getByRole('button',{name:'Abrir Caixa',exact:true}).count(),0);assert.equal(await status(reception.context,lab.origin,root+'/open',{revision:0}),403);
  await second.getByRole('button',{name:'Solicitar abertura',exact:true}).click();await second.getByRole('dialog').getByRole('button',{name:'Enviar solicitação',exact:true}).click();await second.getByText(/Solicitação de/).waitFor();
  const pending=await api.get(root+'/current');assert.equal(pending.revision,1);assert.equal(pending.status,'closed');assert.ok(pending.pending);
  assert.equal(await status(reception.context,lab.origin,root+'/requests',{revision:1}),409);
  assert.equal(await status(context,lab.origin,root+'/open',{revision:1,unit:'other'}),422);
  const results=await Promise.all([status(context,lab.origin,root+'/open',{revision:1}),status(manager.context,lab.origin,root+'/open',{revision:1})]);assert.deepEqual(results.sort(),[200,409]);
  const active=await api.get(root+'/current');assert.equal(active.revision,2);assert.equal(active.status,'open');assert.equal(active.pending,null);assert.equal(active.total,null);assert.equal(active.payment,null);
  await second.bringToFront();await second.evaluate(()=>window.dispatchEvent(new Event('focus')));await second.getByRole('button',{name:'Caixa aberto',exact:true}).waitFor({timeout:25000});
  await second.getByRole('button',{name:'Caixa aberto',exact:true}).click();assert.match(await second.getByRole('dialog').innerText(),/Faturamento disponível após/);await second.keyboard.press('Escape');
  const limited=await attendant.api.get(root+'/current');assert.equal(limited.status,'open');assert.equal(limited.detail,null);assert.equal(limited.pending,null);
  await first.bringToFront();await first.reload();await first.getByRole('button',{name:'Caixa aberto',exact:true}).waitFor();assert.ok(await first.getByRole('button',{name:'Finalização bloqueada',exact:true}).isDisabled());
  await api.logout();assert.equal((await reception.api.get(root+'/current')).detail.id,active.detail.id);assert.deepEqual(errors,[]);
});
test('33.2 • real separate synthetic units do not share an open cash session',{timeout:300000},async t=>{
  const a=await startLab();t.after(()=>a.close());const b=await startLab();t.after(()=>b.close());const browser=await chromium.launch();t.after(()=>browser.close());
  const ac=await browser.newContext(),bc=await browser.newContext(),api=createLabApi(ac.request,a.origin),other=createLabApi(bc.request,b.origin);
  await loginLabOwner(api,a.accounts[0],a.code);await loginLabOwner(other,b.accounts[0],b.code);
  assert.equal((await api.post(root+'/open',{revision:0})).status,'open');assert.equal((await other.get(root+'/current')).status,'closed');
});

// EN: Real managed accounts inherit only their current job actions. PT: Contas gerenciadas herdam apenas ações atuais das funções.
test('33.2 • managed jobs through Equipe, live removal, request cannot open',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext(),owner=lab.accounts[0],api=createLabApi(context.request,lab.origin);await loginLabOwner(api,owner,lab.code);
  const catalogs='/api/v1/catalogs',people='/api/v1/people',auth='/api/v1/auth';
  async function createManaged(name,actions,position){
    const value={name,active:true,description:'',color:'#013E34',position,sector:'QA',actions};
    const state=await api.post(catalogs,{id:null,type:'job_function',revision:(await api.get(catalogs)).revision,value});
    const job=state.entries.find(j=>j.name===name);assert.ok(job?.id);
    const person=await api.post(people,{id:null,revision:0,value:{name:'Profissional '+name,phone:'11900000000'}});
    await api.post(people+'/assign',{id:person.id,revision:(await api.get(catalogs)).revision,value:{kind:'CLT',start:new Date(Date.now()-7*86400000).toISOString().slice(0,10),jobIds:[job.id]}});
    const account=await api.post(people+'/account/create',{id:person.id,username:'qa_cash_'+randomUUID().replaceAll('-','')});
    await api.logout();const first=await api.post(auth+'/login',{username:account.username,password:account.password});assert.equal(first.mustChangePassword,true);
    const password=randomUUID()+'!7';await api.post(auth+'/password/first',{newPassword:password,confirmation:password});await api.logout();await api.post(auth+'/login',{username:owner.username,password:owner.password});
    return {job,value,...await secondDevice(browser,lab,api,{username:account.username,password})};
  }
  const manager=await createManaged('Gerente QA',['order.dineIn','cash.open','cash.read'],1);
  const reception=await createManaged('Recepção QA',['order.dineIn','cash.request','cash.read'],2);
  const named=await createManaged('Proprietário QA',['order.dineIn'],3);
  assert.deepEqual((await manager.api.get(root+'/current')).rights,{open:true,request:false,detail:true});
  assert.deepEqual((await reception.api.get(root+'/current')).rights,{open:false,request:true,detail:true});
  assert.deepEqual((await named.api.get(root+'/current')).rights,{open:false,request:false,detail:false});
  assert.equal(await status(reception.context,lab.origin,root+'/open',{revision:0}),403);
  await reception.api.post(root+'/requests',{revision:0});
  async function update(actions){await api.post(catalogs,{id:manager.job.id,type:'job_function',revision:(await api.get(catalogs)).revision,value:{...manager.value,actions}});}
  await update(['order.dineIn','cash.read']);assert.equal((await manager.api.get(root+'/current')).rights.open,false);
  assert.equal(await status(manager.context,lab.origin,root+'/open',{revision:1}),403);
  await update(manager.value.actions);assert.equal((await manager.api.get(root+'/current')).rights.open,true);
  const opened=await manager.api.post(root+'/open',{revision:1});assert.equal(opened.status,'open');assert.equal(opened.pending,null);assert.equal((await reception.api.get(root+'/current')).detail.id,opened.detail.id);
});

// EN: Full synthetic cardapio and two actual browser sessions. PT: Cardápio sintético completo e duas sessões reais de navegador.
test('33.3 • persisted cash opening restores product and extra, shared menu and no same-shift replay',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext(),api=createLabApi(context.request,lab.origin);
  const scope=await loginLabOwner(api,lab.accounts[0],lab.code);
  assert.equal(await seedQaProducts(api,scope),53);assert.equal(await seedQaExtras(api,scope),4);assert.equal(await seedQaMenu(api,scope,{includeExtraNext:true}),56);
  const menu='/api/v1/products/menu',before=await api.get(menu),product=before.rows.find(r=>r.kind==='product'&&r.availability==='next'),extra=before.rows.find(r=>r.kind==='extra'&&r.availability==='next');
  assert.ok(product&&extra);assert.equal(before.rows.filter(r=>r.availability==='next').length,2);
  const reception=await secondDevice(browser,lab,api,8),cash=await context.newPage(),menuPage=await reception.context.newPage(),errors=[];
  for(const page of [cash,menuPage])page.on('pageerror',e=>errors.push(e.name));
  await menuPage.goto(lab.origin+'/produtos');const row=name=>menuPage.getByRole('row').filter({has:menuPage.getByRole('cell',{name,exact:true})});
  await row(product.name).getByText('Até próximo expediente',{exact:true}).waitFor();
  await reception.api.post(root+'/requests',{revision:0});assert.deepEqual((await reception.api.get(menu)).rows,before.rows);
  assert.equal(await status(reception.context,lab.origin,root+'/open',{revision:1}),403);
  await cash.goto(lab.origin+'/vendas');await cash.getByRole('button',{name:'Abrir Caixa',exact:true}).click();await cash.getByRole('dialog').getByRole('button',{name:'Confirmar abertura',exact:true}).click();
  await cash.getByRole('button',{name:'Caixa aberto',exact:true}).waitFor();
  const after=await api.get(menu);assert.equal(after.revision,before.revision+1);
  for(const item of before.rows){const current=after.rows.find(r=>r.id===item.id);assert.deepEqual(current,{...item,availability:item.availability==='next'?'available':item.availability});}
  await menuPage.bringToFront();await menuPage.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await row(product.name).getByText('Disponível',{exact:true}).waitFor({timeout:25000});
  await menuPage.getByRole('combobox',{name:'Itens',exact:true}).selectOption('extra');await row(extra.name).getByText('Disponível',{exact:true}).waitFor();
  assert.equal(await menuPage.getByRole('button',{name:'Alterar disponibilidade de '+extra.name,exact:true}).count(),0);
  const changed=await api.post(menu+'/'+product.id+'/availability',{revision:after.revision,kind:'product',availability:'next'});
  assert.equal(changed.rows.find(r=>r.id===product.id).availability,'next');
  assert.equal(await status(context,lab.origin,root+'/open',{revision:2}),409);
  await cash.reload();await cash.getByRole('button',{name:'Caixa aberto',exact:true}).waitFor();
  assert.equal((await api.get(menu)).revision,changed.revision);await menuPage.reload();await row(product.name).getByText('Até próximo expediente',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
});
