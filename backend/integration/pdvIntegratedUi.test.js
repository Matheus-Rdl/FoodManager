/* ERP COMPANY — FOODMANAGER
 * @file integration/pdvIntegratedUi.test.js
 * @module PDV
 * @layer Tests
 * @description EN: Real read-only PDV browser integration / PT: Integração real do PDV em leitura no navegador
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | Relative product locator and confirmed recovery / Seletor relativo de produto e recuperação confirmada
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Persistent catalog and read-only boundary / Catálogo persistido e fronteira de leitura
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {seedQaProducts,seedQaExtras,seedQaMenu} from './qaProductFixtures.js';
const menu='/api/v1/products/menu';
test('34.2 • authenticated real catalog, refresh, narrow layout and blocked sales',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1366,height:768}}),api=createLabApi(context.request,lab.origin);
  const scope=await loginLabOwner(api,lab.accounts[0],lab.code);
  await seedQaProducts(api,scope);await seedQaExtras(api,scope);await seedQaMenu(api,scope);
  const page=await context.newPage(),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.name));
  page.on('request',r=>{const path=new URL(r.url()).pathname;if(path.startsWith('/api/v1/')&&r.method()!=='GET'&&!path.startsWith('/api/v1/auth/'))writes.push([r.method(),path]);});
  await page.goto(lab.origin+'/vendas');await page.getByRole('button',{name:'Abrir Caixa',exact:true}).waitFor();
  assert.equal(await page.getByRole('region',{name:'Catálogo PDV'}).count(),0);
  await api.post('/api/v1/cash/open',{revision:0});
  await page.reload();await page.getByText('Catálogo confirmado · somente consulta',{exact:true}).waitFor();
  const current=await api.get(menu),product=current.rows.find(r=>r.kind==='product'&&r.availability==='available');assert.ok(product);
  const catalog=page.getByRole('region',{name:'Catálogo PDV'}),search=catalog.getByRole('textbox',{name:'Pesquisar produto ou código'});
  await page.keyboard.press('F2');assert.ok(await search.evaluate(el=>document.activeElement===el));await search.fill(product.name);
  // EN: The inner locator is relative to each article, not to the catalog region.
  // PT: O seletor interno é relativo a cada artigo, não à região do catálogo.
  const card=catalog.locator('article').filter({has:page.getByText(product.name,{exact:true})});await card.waitFor();assert.equal(await card.count(),1);
  assert.match(await card.innerText(),/Disponível/);const normalizeSpace=text=>text.replace(/\s+/gu,' ').trim();assert.ok(normalizeSpace(await card.innerText()).includes(normalizeSpace((product.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}))));
  assert.equal(await card.getByRole('button').count(),0);assert.ok(await page.getByRole('button',{name:'Finalização bloqueada',exact:true}).isDisabled());
  const changed=await api.post(menu+'/'+product.id+'/availability',{revision:current.revision,kind:'product',availability:'manual'});assert.equal(changed.rows.find(r=>r.id===product.id).availability,'manual');
  await page.getByRole('button',{name:'Consultar catálogo',exact:true}).click();await card.getByText('Até liberação manual',{exact:true}).waitFor();assert.equal(await search.inputValue(),product.name);
  // EN: Transport fault injected only into this browser; persisted data remains untouched. PT: Falha de transporte apenas neste navegador; dados persistidos intactos.
  await page.route('**/api/v1/products/menu',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));
  await page.getByRole('button',{name:'Consultar catálogo',exact:true}).click();await page.getByText(/Catálogo não autorizado/).waitFor();assert.equal(await page.getByText(product.name,{exact:true}).count(),0);
  await page.unroute('**/api/v1/products/menu');await page.getByRole('button',{name:'Consultar catálogo',exact:true}).click();await search.waitFor();
  // EN: Recovery must show the persisted product again, not just an empty shell.
  // PT: A recuperação deve mostrar novamente o produto persistido, não apenas a estrutura vazia.
  await search.fill(product.name);await card.getByText('Até liberação manual',{exact:true}).waitFor();
  for(const [width,height] of [[1280,800],[800,1280],[390,844],[320,640]]){await page.setViewportSize({width,height});await search.waitFor();assert.ok(await catalog.evaluate(el=>el.scrollWidth<=el.clientWidth+1),`overflow ${width}x${height}`);}
  await page.getByRole('button',{name:/Ver carrinho/}).click();const sheet=page.getByRole('dialog',{name:'Tela do pedido'});await sheet.waitFor();assert.ok(await sheet.getByRole('button',{name:'Finalização bloqueada'}).isDisabled());await sheet.getByRole('button',{name:'Voltar aos produtos'}).click();await sheet.waitFor({state:'detached'});
  await context.setOffline(true);await catalog.waitFor({state:'detached'});await context.setOffline(false);await search.waitFor({timeout:30000});await search.fill(product.name);await card.getByText('Até liberação manual',{exact:true}).waitFor();
  assert.deepEqual(writes,[]);assert.deepEqual(errors,[]);await api.logout();await page.reload();await page.getByRole('region',{name:'Caixa — integrado'}).waitFor({state:'detached'});
});
