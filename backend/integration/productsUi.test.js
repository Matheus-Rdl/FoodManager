/* ERP COMPANY — FOODMANAGER
 * @file integration/productsUi.test.js
 * @module Products
 * @layer Test
 * @description EN: Browser and real MongoDB integration / PT: Integração de navegador e MongoDB real
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.1 | Matheus Rodrigues | FIX | Unambiguous product search and form locators / Seletores inequívocos de pesquisa e formulário de produtos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Browser and MongoDB integration test / Teste integrado de navegador e MongoDB
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {seedQaProducts} from './qaProductFixtures.js';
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
  dialog=page.getByRole('dialog');assert.notEqual(await dialog.getByRole('textbox',{name:'Preço de venda (R$) *',exact:true}).getAttribute('readonly'),null);
  await dialog.getByRole('textbox',{name:'Nome *',exact:true}).fill('Editado 31.2 QA');await dialog.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByText('Operação registrada.',{exact:true}).waitFor();
  await search.fill('Editado 31.2 QA');
  for(const [label,active] of [['Inativar',false],['Reativar',true]]){
    await products.getByRole('button',{name:'Mais ações de Editado 31.2 QA',exact:true}).click();
    await page.locator('.fp-more-menu:popover-open').getByRole('button',{name:label,exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Confirmar',exact:true}).click();await page.getByText('Operação registrada.',{exact:true}).waitFor();
    view=await api.get(root);const p=view.rows.find(p=>p.id===created.id);assert.equal(p.active,active);assert.equal(p.code,created.code);assert.equal(p.priceCents,1750);
  }
  dialog=await draft('Conflito 31.2 QA');view=await api.get(root);
  await api.post(root+'/fillings',{revision:view.revision,id:null,value:{name:'Concorrência QA',active:true}});
  await dialog.getByRole('button',{name:'Salvar',exact:true}).click();await page.getByText(/Conflito de revisão/).waitFor();
  assert.ok(!(await api.get(root)).rows.some(p=>p.name==='Conflito 31.2 QA'));
  await products.getByRole('button',{name:'Consultar novamente',exact:true}).click();await products.getByRole('button',{name:/^＋ Novo produto$/}).waitFor();
  assert.deepEqual(errors,[]);
  await api.logout();const reception=lab.accounts[8];await api.post('/api/v1/auth/login',{username:reception.username,password:reception.password});
  const response=await context.request.get(lab.origin+root,{maxRedirects:0});assert.equal(response.status(),403);await response.dispose();
  const session=await api.get('/api/v1/auth/session');assert.ok(!session.pages.includes('products'));
});
