/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersIntegratedUi.test.js
 * @module Orders QA
 * @layer Test
 * @description EN: Persistent two-browser orders / PT: Pedidos persistentes em dois navegadores
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Real React and MongoDB / React e MongoDB reais
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {rm} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {buildOrdersLab,seedOrdersLab,authorizeSecondBrowser} from './ordersIntegratedLab.js';

test('36.3 • React/MongoDB: independent devices, confirmation recovery, operational state and restart',{timeout:300000},async t=>{
  const root=await buildOrdersLab();let lab,browser;
  t.after(async()=>{try{await browser?.close()}finally{try{await lab?.close()}finally{await rm(root,{recursive:true,force:true})}}});
  lab=await startLab(root,{cashQa:true});browser=await chromium.launch();
  const pc=await browser.newContext({viewport:{width:1366,height:768}}),tablet=await browser.newContext({viewport:{width:800,height:1280},hasTouch:true});
  await tablet.addInitScript(()=>{window.__fmQaDeviceProfile='tablet'});
  const a=createLabApi(pc.request,lab.origin),b=createLabApi(tablet.request,lab.origin),owner=lab.accounts[0];
  const scope=await loginLabOwner(a,owner,lab.code);await seedOrdersLab(a,scope);await authorizeSecondBrowser(a,b,owner,lab.accounts[8]);
  const page=await pc.newPage(),second=await tablet.newPage(),errors=[];for(const p of [page,second])p.on('pageerror',e=>errors.push(e.name));
  await Promise.all([page.goto(lab.origin+'/vendas'),second.goto(lab.origin+'/vendas')]);
  const nav=p=>p.locator('.pdv-header').getByRole('button',{name:/^Pedidos/});
  await nav(second).click({timeout:30000});const center=second.getByRole('region',{name:'Central de Pedidos'});await center.waitFor();await center.getByRole('button',{name:'+ Filtrar',exact:true}).click();await center.getByRole('button',{name:'Salão',exact:true}).click();await center.getByRole('button',{name:'Fechar filtros',exact:true}).click();
  const cart=page.getByRole('region',{name:'Pedido atual'}),catalog=page.getByRole('region',{name:'Catálogo PDV'});
  const product=(await a.get('/api/v1/products/menu')).rows.find(r=>r.kind==='product'&&r.availability==='available');assert.ok(product);
  const newDraft=()=>page.getByRole('button',{name:'Novo pedido',exact:true}).click();
  const add=async()=>{await catalog.getByRole('textbox',{name:'Pesquisar produto ou código'}).fill(product.name);await catalog.getByRole('button',{name:'Adicionar '+product.name,exact:true}).click();await cart.locator('.pdv-total').getByText((product.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),{exact:true}).waitFor()};
  await newDraft();await add();await cart.getByRole('textbox',{name:'Nome do cliente (opcional)'}).fill('Cliente fictício QA');await cart.getByRole('textbox',{name:'Observações do pedido'}).fill('Observação fictícia QA');
  // EN: Lose only the HTTP response, not the committed request. PT: Perder somente a resposta HTTP, não a gravação.
  let dropped=0;await page.route('**/api/v1/orders/confirm',async route=>{const response=await route.fetch({maxRedirects:0});assert.equal(response.status(),201);dropped++;await route.abort()},{times:1});
  await cart.getByRole('button',{name:'Confirmar pedido',exact:true}).click();
  const recovery=page.getByRole('button',{name:'Consultar situação',exact:true}),confirmed=page.getByText('Pedido #001 confirmado no servidor.',{exact:true});await recovery.or(confirmed).first().waitFor({timeout:30000});if(!await confirmed.isVisible()){try{await recovery.click({timeout:4000})}catch(e){if(!await confirmed.isVisible())throw e}}
  await confirmed.waitFor({timeout:30000});assert.equal(dropped,1);
  const row=center.locator('.fm-order').filter({hasText:'#001'});await row.waitFor({timeout:30000});assert.equal(await center.locator('.fm-order').count(),1);
  await row.getByRole('button',{name:'Detalhes do pedido #001'}).click();const detail=second.getByRole('dialog',{name:'Pedido #001'});await detail.getByText('Observações: Observação fictícia QA',{exact:true}).waitFor();assert.equal(await detail.getByRole('button',{name:'Editar no PDV'}).count(),0);assert.equal(await detail.getByRole('button',{name:'Receber (simulação)'}).count(),0);await detail.getByRole('button',{name:'Fechar detalhes'}).click();
  await row.getByRole('button',{name:'Iniciar preparo'}).click();await row.getByText('Em preparação',{exact:true}).waitFor();
  await nav(page).click();const pcRow=page.getByRole('region',{name:'Central de Pedidos'}).locator('.fm-order').filter({hasText:'#001'});await pcRow.getByText('Em preparação',{exact:true}).waitFor({timeout:30000});
  await pcRow.getByRole('button',{name:'Marcar como pronto'}).click();await row.getByText('Pronto',{exact:true}).waitFor({timeout:30000});await row.getByRole('button',{name:'Confirmar atendimento'}).click();await row.getByText('Concluído',{exact:true}).waitFor();await pcRow.getByText('Concluído',{exact:true}).waitFor({timeout:30000});
  await row.getByText('Pagamento pendente',{exact:true}).waitFor();let stored=await lab.cashQa.inspectOrders();assert.equal(stored.length,1);assert.equal(stored[0].state,'completed');assert.equal(stored[0].payment,'unpaid');
  await lab.cashQa.restartHttp();await second.reload();await nav(second).click();await center.getByRole('button',{name:'+ Filtrar',exact:true}).click();await center.getByRole('button',{name:'Salão',exact:true}).click();await center.getByRole('button',{name:'Fechar filtros',exact:true}).click();await row.getByText('Concluído',{exact:true}).waitFor({timeout:30000});stored=await lab.cashQa.inspectOrders();assert.equal(stored.length,1);assert.equal(stored[0].number,1);assert.deepEqual(errors,[]);
});
