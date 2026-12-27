/* ERP COMPANY — FOODMANAGER
 * @file integration/pdvIntegratedUi.test.js
 * @module PDV
 * @layer Tests
 * @description EN: Real PDV cart browser integration / PT: Integração real do carrinho PDV no navegador
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.2.2 | Matheus Rodrigues | TEST | Await held route completion / Aguarda conclusao da rota retida
 * @history 2026-12-24 | 0.2.1 | Matheus Rodrigues | TEST | Stable feedback during server delay / Retorno estável durante espera do servidor
 * @history 2026-12-24 | 0.2.0 | Matheus Rodrigues | TEST | Cart, recovery and responsive browser flow / Carrinho, recuperação e fluxo responsivo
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
test('35.2 • authenticated real catalog, cart, recovery, narrow layout and blocked sales',{timeout:300000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1366,height:768}}),api=createLabApi(context.request,lab.origin);
  const scope=await loginLabOwner(api,lab.accounts[0],lab.code);
  await seedQaProducts(api,scope);await seedQaExtras(api,scope);await seedQaMenu(api,scope);
  const page=await context.newPage(),errors=[],writes=[];page.on('pageerror',e=>errors.push(e.name));
  page.on('request',r=>{const path=new URL(r.url()).pathname;if(path.startsWith('/api/v1/')&&r.method()!=='GET'&&!path.startsWith('/api/v1/auth/'))writes.push([r.method(),path]);});
  await page.goto(lab.origin+'/vendas');await page.getByRole('button',{name:'Abrir Caixa',exact:true}).waitFor();
  assert.equal(await page.getByRole('region',{name:'Catálogo PDV'}).count(),0);
  await api.post('/api/v1/cash/open',{revision:0});
  await page.reload();await page.getByText('Catálogo confirmado · carrinho em memória',{exact:true}).waitFor();
  const current=await api.get(menu),product=current.rows.find(r=>r.kind==='product'&&r.availability==='available');assert.ok(product);
  const catalog=page.getByRole('region',{name:'Catálogo PDV'}),search=catalog.getByRole('textbox',{name:'Pesquisar produto ou código'});
  await page.keyboard.press('F2');assert.ok(await search.evaluate(el=>document.activeElement===el));await search.fill(product.name);
  // EN: The inner locator is relative to each article, not to the catalog region.
  // PT: O seletor interno é relativo a cada artigo, não à região do catálogo.
  const card=catalog.locator('article').filter({has:page.getByText(product.name,{exact:true})});await card.waitFor();assert.equal(await card.count(),1);
  assert.match(await card.innerText(),/Disponível/);const normalizeSpace=text=>text.replace(/\s+/gu,' ').trim();assert.ok(normalizeSpace(await card.innerText()).includes(normalizeSpace((product.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}))));
  assert.ok(await card.getByRole('button',{name:'Adicionar '+product.name,exact:true}).isDisabled());assert.ok(await page.getByRole('button',{name:'Finalização bloqueada',exact:true}).isDisabled());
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
  // EN: The previous read-only scenario remains intact before an explicit workspace creation.
  // PT: Cenário anterior em leitura preservado antes da criação explícita do workspace.
  assert.deepEqual(writes,[]);
  await page.setViewportSize({width:1366,height:768});
  const latest=await api.get(menu),chosen=latest.rows.find(r=>r.kind==='product'&&r.productKind==='prepared'&&r.availability==='available'),extra=latest.rows.find(r=>r.kind==='extra'&&r.availability==='available');assert.ok(chosen&&extra);
  await search.fill(chosen.name);const item=catalog.locator('article').filter({has:page.getByText(chosen.name,{exact:true})});
  const cart=page.getByRole('region',{name:'Pedido atual'}),add=item.getByRole('button',{name:'Adicionar '+chosen.name,exact:true});
  await page.getByRole('button',{name:'Novo pedido',exact:true}).click();await page.getByRole('navigation',{name:'Rascunhos'}).getByRole('button').first().waitFor();
  // EN: Hold an actual command response; verify no confirmation banner or layout displacement while waiting.
  // PT: Reter resposta real; verificar ausência de aviso de confirmação e deslocamento durante espera.
  const commands='**/api/v1/pdv/workspaces/*/commands';
  const progress=page.locator('.pdv-integrated-notice .pdv-sync-indicator');
  const geometry=()=>page.locator('.pdv-integrated').evaluate(el=>['.pdv-integrated-notice','.pdv-draft-bar','.pdv-columns'].map(selector=>{const {x,y,width,height}=el.querySelector(selector).getBoundingClientRect();return {x,y,width,height}}));
  await page.waitForFunction(()=>!document.querySelector('.pdv-integrated-notice button').disabled&&!document.querySelector('.pdv-sync-indicator[data-waiting=true]'));
  const before=await geometry();assert.equal(await progress.isVisible(),false);
  let release;const hold=new Promise(resolve=>{release=resolve});
  // EN: Release and await the intercepted command before removing its handler.
  // PT: Liberar e aguardar o comando interceptado antes de remover seu handler.
  let heldCommand,holdError,intercepted=0;
  const holdCommand=route=>{
    intercepted++;
    heldCommand=(async()=>{
      try{
        const response=await route.fetch({maxRedirects:0});
        await hold;
        await route.fulfill({response});
      }catch(error){holdError=error;}
    })();
    return heldCommand;
  };
  await page.route(commands,holdCommand,{times:1});
  try{await add.click();await progress.waitFor({state:'visible',timeout:5000});assert.ok(await add.isDisabled());assert.equal(await page.locator('.pdv-integrated-warning').count(),0);assert.deepEqual(await geometry(),before);}
  finally{
    release();
    // Await the actual route handler, including fulfill, not just the release signal.
    if(heldCommand)await heldCommand;
    await page.unroute(commands,holdCommand);
    // Also drain a handler that started during cleanup after a failed click.
    if(heldCommand)await heldCommand;
    if(holdError)throw holdError;
  }
  assert.equal(intercepted,1);

  const subtotal=cents=>normalizeSpace((cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}));
  const total=async cents=>{await cart.locator('.pdv-total').getByText(subtotal(cents),{exact:true}).waitFor()};
  await total(chosen.priceCents);await progress.waitFor({state:'hidden'});assert.equal(await page.locator('.pdv-integrated-warning').count(),0);assert.deepEqual(await geometry(),before);
  await item.getByRole('button',{name:'Personalizar '+chosen.name,exact:true}).click();let dialog=page.getByRole('dialog',{name:'Personalizar produto'});await dialog.locator('summary').click();await dialog.getByRole('button',{name:'Aumentar '+extra.name,exact:true}).click();await dialog.getByRole('button',{name:'Adicionar ao pedido',exact:true}).click();await total(chosen.priceCents*2+extra.priceCents);
  const first=page.getByRole('navigation',{name:'Rascunhos'}).getByRole('button').first();await cart.getByRole('textbox',{name:'Nome do cliente (opcional)'}).fill('Cliente QA');
  await page.getByRole('button',{name:'Novo pedido',exact:true}).click();await total(0);await first.click();await total(chosen.priceCents*2+extra.priceCents);assert.equal(await cart.getByRole('textbox',{name:'Nome do cliente (opcional)'}).inputValue(),'Cliente QA');
  // EN: Discard a real response after the server has committed a temporary command, then reconcile by GET.
  // PT: Descartar resposta real após comando temporário, conciliando por GET.
  let dropped=0;
  await page.route(commands,async route=>{const res=await route.fetch({maxRedirects:0});assert.equal(res.status(),200);dropped++;await route.abort();});
  await add.click();await page.getByText(/Resultado não confirmado/).waitFor();await page.unroute(commands);await page.getByRole('button',{name:'Consultar situação',exact:true}).click();await total(chosen.priceCents*3+extra.priceCents);assert.equal(dropped,1);
  await context.setOffline(true);await catalog.waitFor({state:'detached'});await context.setOffline(false);await search.waitFor({timeout:30000});await total(chosen.priceCents*3+extra.priceCents);
  await page.route('**/api/v1/pdv/workspaces/*',r=>r.fulfill({status:403,contentType:'application/json',body:'{}'}));await page.getByRole('button',{name:'Consultar catálogo',exact:true}).click();await page.getByText(/Acesso ao carrinho não autorizado/).waitFor();assert.equal(await cart.getByText(chosen.name,{exact:true}).count(),0);await page.unroute('**/api/v1/pdv/workspaces/*');await page.getByRole('button',{name:'Consultar catálogo',exact:true}).click();await total(chosen.priceCents*3+extra.priceCents);
  assert.equal(await cart.getByRole('textbox',{name:'Nome do cliente (opcional)'}).inputValue(),'');
  await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:/Ver carrinho/}).click();await sheet.waitFor();assert.ok(await sheet.getByRole('button',{name:'Finalização bloqueada'}).isDisabled());await sheet.getByRole('button',{name:'Voltar aos produtos'}).click();await sheet.waitFor({state:'detached'});
  assert.ok(writes.length>=5);assert.ok(writes.every(([method,path])=>method==='POST'&&/^\/api\/v1\/pdv\/workspaces(?:\/[a-f0-9-]+\/commands)?$/.test(path)));assert.deepEqual(errors,[]);await api.logout();await page.getByRole('button',{name:'Consultar catálogo',exact:true}).click();await page.getByRole('region',{name:'Caixa — integrado'}).waitFor({state:'detached'});
});
