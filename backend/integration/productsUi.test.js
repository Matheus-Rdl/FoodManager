/* ERP COMPANY — FOODMANAGER
 * @file integration/productsUi.test.js
 * @module Products
 * @layer Test
 * @description EN: Browser and real MongoDB integration / PT: Integração de navegador e MongoDB real
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @version 0.4.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | TEST | Price confirmation and persistence scenarios / Cenários de confirmação e persistência de preços
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Integrated extra browser cases / Cenários de navegador integrado de acréscimos
 * @history 2026-12-21 | 0.1.1 | Matheus Rodrigues | FIX | Unambiguous product search and form locators / Seletores inequívocos de pesquisa e formulário de produtos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Browser and MongoDB integration test / Teste integrado de navegador e MongoDB
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {seedQaProducts,seedQaExtras,seedQaMenu} from './qaProductFixtures.js';
const root='/api/v1/products';
// EN: Test ordinary build, not preview. PT: Testar build normal, não a prévia.
test('31.2 • browser HTTP/MongoDB: persistência, revisão e permissões', {timeout:300000}, async t=>{
  const lab=await startLab();
  let browser;
  t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext();
  const api=createLabApi(context.request,lab.origin);
  const owner=lab.accounts[0],scope=await loginLabOwner(api,owner,lab.code);
  assert.equal(await seedQaProducts(api,scope),53);
  const page=await context.newPage();
  const products=page.getByRole('region',{name:'Produtos — integrado',exact:true});
  const search=products.getByRole('textbox',{name:'Pesquisar',exact:true});
  const errors=[];page.on('pageerror',err=>errors.push(err.name));
  await page.goto(lab.origin+'/produtos');
  await page.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();
  assert.equal(await page.getByText('Perfil simulado',{exact:true}).count(),0);
  const initial=await api.get(root);
  const category=initial.categories.find(c=>c.name==='Salgados').id;
  const filling=initial.fillings.find(f=>f.name==='Carne').id;
  async function draft(name){
    await products.getByRole('button',{name:/^＋ Novo produto$/}).click();
    const dialog=page.getByRole('dialog');
    await dialog.getByRole('combobox',{name:'Categoria *',exact:true}).selectOption(category);
    await dialog.getByRole('textbox',{name:'Nome *',exact:true}).fill(name);
    await dialog.getByRole('combobox',{name:'Recheio principal',exact:true}).selectOption(filling);
    await dialog.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).fill('17,50');
    return dialog;
  }
  let dialog=await draft('Persistência 31.2 QA');await dialog.getByRole('button',{name:'Salvar',exact:true}).click();
  await page.getByText('Operação registrada.',{exact:true}).waitFor();
  let view=await api.get(root),created=view.rows.find(p=>p.name==='Persistência 31.2 QA');
  assert.ok(created?.id);assert.equal(created.priceCents,1750);
  await page.reload();await page.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();
  await search.fill('Persistência 31.2 QA');
  await page.getByRole('cell',{name:created.name,exact:true}).waitFor();
  await products.getByRole('button',{name:'Editar '+created.name,exact:true}).click();
  dialog=page.getByRole('dialog');assert.equal(await dialog.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).getAttribute('readonly'),null);
  await dialog.getByRole('textbox',{name:'Nome *',exact:true}).fill('Editado 31.2 QA');await dialog.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByText('Operação registrada.',{exact:true}).waitFor();
  await search.fill('Editado 31.2 QA');
  await products.getByRole('button',{name:'Editar Editado 31.2 QA',exact:true}).click();dialog=page.getByRole('dialog');
  await dialog.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).fill('19,00');await dialog.getByRole('button',{name:'Salvar',exact:true}).click();
  let confirmation=page.getByRole('dialog',{name:'Confirmar alteração de preço',exact:true});await confirmation.waitFor();assert.equal((await api.get(root)).rows.find(p=>p.id===created.id).priceCents,1750);
  await confirmation.getByRole('button',{name:'Cancelar',exact:true}).click();dialog=page.getByRole('dialog',{name:'Editar produto',exact:true});await dialog.getByRole('button',{name:'Salvar',exact:true}).click();
  await confirmation.getByRole('button',{name:'Confirmar alteração',exact:true}).click();await page.getByText('Operação registrada.',{exact:true}).waitFor();
  assert.equal((await api.get(root)).rows.find(p=>p.id===created.id).priceCents,1900);
  for(const [label,active] of [['Inativar',false],['Reativar',true]]){
    await products.getByRole('button',{name:'Mais ações de Editado 31.2 QA',exact:true}).click();
    await page.locator('.fp-more-menu:popover-open').getByRole('button',{name:label,exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true}).click();await page.getByText('Operação registrada.',{exact:true}).waitFor();
    view=await api.get(root);const p=view.rows.find(p=>p.id===created.id);assert.equal(p.active,active);assert.equal(p.code,created.code);assert.equal(p.priceCents,1900);
  }
  dialog=await draft('Conflito 31.2 QA');view=await api.get(root);
  await api.post(root+'/fillings',{revision:view.revision,id:null,value:{name:'Concorrência QA',active:true}});
  await dialog.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByText(/Conflito de revisão/).waitFor();
  assert.ok(!(await api.get(root)).rows.some(p=>p.name==='Conflito 31.2 QA'));
  await products.getByRole('button',{name:'Consultar novamente',exact:true}).click();await products.getByRole('button',{name:/^＋ Novo produto$/}).waitFor();
  assert.deepEqual(errors,[]);
  await api.logout();const reception=lab.accounts[8];await api.post('/api/v1/auth/login',{username:reception.username,password:reception.password});
  const response=await context.request.get(lab.origin+root,{maxRedirects:0});assert.equal(response.status(),403);await response.dispose();
  const session=await api.get('/api/v1/auth/session');assert.ok(session.pages.includes('products-menu'));assert.ok(!session.pages.includes('products-admin'));
});

test('31.3 • browser HTTP/MongoDB: acréscimos, revisão compartilhada e permissões',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch({headless:true});const context=await browser.newContext();const api=createLabApi(context.request,lab.origin),owner=lab.accounts[0];
  const scope=await loginLabOwner(api,owner,lab.code);assert.equal(await seedQaProducts(api,scope),53);assert.equal(await seedQaExtras(api,scope),4);
  const page=await context.newPage(),region=page.getByRole('region',{name:'Produtos — integrado',exact:true}),extraPath=root+'/extras';
  const tab=label=>region.getByRole('navigation',{name:'Seções de Produtos',exact:true}).getByRole('button',{name:label,exact:true});
  const notice=region.getByText('Operação registrada.',{exact:true});const errors=[];page.on('pageerror',e=>errors.push(e.name));
  await page.goto(lab.origin+'/produtos');await region.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();await tab('Acréscimos').click();await region.getByText('Queijo QA',{exact:true}).waitFor();
  assert.equal(await region.getByRole('combobox',{name:'Categoria',exact:true}).count(),0);
  async function newExtra(name){await region.getByRole('button',{name:'＋ Novo acréscimo',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Novo acréscimo',exact:true});await dialog.getByRole('textbox',{name:'Nome *',exact:true}).fill(name);await dialog.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).fill('8,50');return dialog;}
  let d=await newExtra('Extra persistente QA');await d.getByRole('button',{name:'Salvar',exact:true}).click();await notice.waitFor();
  let snapshot=await api.get(extraPath),row=snapshot.rows.find(r=>r.name==='Extra persistente QA');assert.equal(row.code,58);assert.equal(row.priceCents,850);
  await page.reload();await region.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();await tab('Acréscimos').click();await region.getByRole('cell',{name:'Extra persistente QA',exact:true}).waitFor();
  await region.getByRole('button',{name:'Editar Extra persistente QA',exact:true}).click();d=page.getByRole('dialog',{name:'Editar acréscimo',exact:true});assert.equal(await d.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).getAttribute('readonly'),null);await d.getByRole('textbox',{name:'Nome *',exact:true}).fill('Extra editado QA');await d.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).fill('9,50');await d.getByRole('button',{name:'Salvar',exact:true}).click();const confirmation=page.getByRole('dialog',{name:'Confirmar alteração de preço',exact:true});await confirmation.waitFor();assert.equal((await api.get(extraPath)).rows.find(r=>r.id===row.id).priceCents,850);await confirmation.getByRole('button',{name:'Confirmar alteração',exact:true}).click();await notice.waitFor();
  for(const [label,active] of [['Inativar',false],['Reativar',true]]){await region.getByRole('button',{name:'Mais ações de Extra editado QA',exact:true}).click();await page.locator('.fp-more-menu:popover-open').getByRole('button',{name:label,exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true}).click();await notice.waitFor();snapshot=await api.get(extraPath);const updated=snapshot.rows.find(r=>r.id===row.id);assert.equal(updated.active,active);assert.equal(updated.code,58);assert.equal(updated.priceCents,950);}
  await region.getByRole('button',{name:'Cards',exact:true}).click();await region.getByRole('heading',{name:'Extra editado QA',exact:true}).waitFor();await region.getByRole('button',{name:'Lista',exact:true}).click();
  await tab('Produtos').click();await region.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();const productView=await api.get(root);
  await region.getByRole('button',{name:'＋ Novo produto',exact:true}).click();d=page.getByRole('dialog');await d.getByRole('combobox',{name:'Categoria *',exact:true}).selectOption(productView.categories.find(c=>c.name==='Salgados').id);await d.getByRole('textbox',{name:'Nome *',exact:true}).fill('Produto após extra QA');await d.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).fill('14,00');await d.getByRole('button',{name:'Salvar',exact:true}).click();await notice.waitFor();assert.equal((await api.get(root)).rows.find(r=>r.name==='Produto após extra QA').code,59);
  await tab('Acréscimos').click();await region.getByRole('cell',{name:'Extra editado QA',exact:true}).waitFor();d=await newExtra('Conflito extra QA');snapshot=await api.get(extraPath);await api.create(extraPath,{revision:snapshot.revision,value:{name:'Extra concorrente QA',description:'',priceCents:600}});await d.getByRole('button',{name:'Salvar',exact:true}).click();await region.getByText(/Conflito de revisão/).waitFor();assert.ok(!(await api.get(extraPath)).rows.some(r=>r.name==='Conflito extra QA'));await region.getByRole('button',{name:'Consultar novamente',exact:true}).click();await region.getByRole('cell',{name:'Extra concorrente QA',exact:true}).waitFor();
  assert.deepEqual(errors,[]);await api.logout();const reception=lab.accounts[8];await api.post('/api/v1/auth/login',{username:reception.username,password:reception.password});const res=await context.request.get(lab.origin+extraPath,{maxRedirects:0});assert.equal(res.status(),403);await res.dispose();
});

// EN: Two authorized devices, real HTTP/MongoDB and independent sessions. PT: Dois dispositivos autorizados, HTTP/MongoDB e sessões independentes.
test('32.2 • browser menu synchronization, operational roles and persistence',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch({headless:true});const ownerContext=await browser.newContext(),ownerApi=createLabApi(ownerContext.request,lab.origin),owner=lab.accounts[0];
  const scope=await loginLabOwner(ownerApi,owner,lab.code);await seedQaProducts(ownerApi,scope);await seedQaExtras(ownerApi,scope);assert.equal(await seedQaMenu(ownerApi,scope),56);
  const receptionContext=await browser.newContext(),receptionApi=createLabApi(receptionContext.request,lab.origin),reception=lab.accounts[8];
  const pending=await receptionApi.post('/api/v1/auth/devices/request',{username:reception.username,password:reception.password});
  await ownerApi.post('/api/v1/auth/devices/approve',{id:pending.id,name:'Tablet QA',purpose:'Balcão',confirm:true,expiresAt:null});
  await receptionApi.post('/api/v1/auth/login',{username:reception.username,password:reception.password});
  const first=await ownerContext.newPage(),second=await receptionContext.newPage(),errors=[];for(const page of [first,second])page.on('pageerror',e=>errors.push(e.name));
  await first.goto(lab.origin+'/produtos');await first.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();
  await first.getByRole('navigation',{name:'Seções de Produtos'}).getByRole('button',{name:'Cardápio',exact:true}).click();
  await second.goto(lab.origin+'/produtos');await second.getByRole('cell',{name:'Carne QA',exact:true}).waitFor();
  const nav=second.getByRole('navigation',{name:'Seções de Produtos'});assert.equal(await nav.getByRole('button').count(),1);assert.equal(await nav.getByRole('button',{name:'Cardápio',exact:true}).count(),1);
  assert.equal(await second.getByRole('button',{name:'＋ Novo produto',exact:true}).count(),0);
  const row=page=>page.getByRole('row').filter({has:page.getByRole('cell',{name:'Carne QA',exact:true})});
  await row(second).getByText('Disponível',{exact:true}).waitFor();
  await first.getByRole('button',{name:'Alterar disponibilidade de Carne QA',exact:true}).click();
  let dialog=first.getByRole('dialog',{name:'Alterar disponibilidade',exact:true});await dialog.getByRole('combobox',{name:'Disponibilidade',exact:true}).selectOption('next');await dialog.getByRole('button',{name:'Confirmar',exact:true}).click();
  await row(first).getByText('Até próximo expediente',{exact:true}).waitFor();
  // EN: Focus refresh is deterministic in headless; visible periodic synchronization is also covered by the UI harness.
  // PT: Retorno ao foco determinístico em headless; consulta periódica visível também coberta no laboratório isolado.
  await second.bringToFront();await second.evaluate(()=>window.dispatchEvent(new Event('focus')));
  await row(second).getByText('Até próximo expediente',{exact:true}).waitFor({timeout:20000});
  await second.getByRole('button',{name:'Alterar disponibilidade de Carne QA',exact:true}).click();dialog=second.getByRole('dialog',{name:'Alterar disponibilidade',exact:true});await dialog.getByRole('combobox',{name:'Disponibilidade',exact:true}).selectOption('available');await dialog.getByRole('button',{name:'Confirmar',exact:true}).click();await row(second).getByText('Disponível',{exact:true}).waitFor();
  await second.reload();await row(second).getByText('Disponível',{exact:true}).waitFor();
  await second.getByRole('combobox',{name:'Itens',exact:true}).selectOption('extra');await second.getByRole('cell',{name:'Queijo QA',exact:true}).waitFor();assert.equal(await second.getByRole('button',{name:'Alterar disponibilidade de Queijo QA',exact:true}).count(),0);
  const admin=await receptionContext.request.get(lab.origin+root,{maxRedirects:0});assert.equal(admin.status(),403);await admin.dispose();assert.deepEqual(errors,[]);
});