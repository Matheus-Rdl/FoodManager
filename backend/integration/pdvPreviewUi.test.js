/* ERP COMPANY — FOODMANAGER
 * @file integration/pdvPreviewUi.test.js
 * @module QA
 * @layer Tests
 * @description EN: Browser and isolated lab verification / PT: Verificação de navegador e laboratório isolado
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.2 | Matheus Rodrigues | TEST | PDV product card readability / Legibilidade dos cards do PDV
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | PDV attendance mode / Modo atendimento do PDV
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | PDV browser QA / QA de navegador PDV
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner,seedQaTeam} from './qaLabFixtures.js';
const qaRoot=fileURLToPath(new URL('../../frontend/dist-qa-pdv/',import.meta.url));
const normalRoot=fileURLToPath(new URL('../../frontend/dist/',import.meta.url));
async function chunks(root){const files=await readdir(join(root,'assets'));return (await Promise.all(files.filter(x=>x.endsWith('.js')).map(x=>readFile(join(root,'assets',x),'utf8')))).join('\n');}
test('34.1 • normal bundle excludes PDV preview',async()=>{assert.doesNotMatch(await chunks(normalRoot),/PDV — laboratório QA|Simular aumento de R\$ 1/);assert.match(await chunks(qaRoot),/PDV — laboratório QA/);});
test('34.1 • authenticated browser, synthetic cart, payment, scenarios and viewports',{timeout:300000},async t=>{
  const lab=await startLab(qaRoot);let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1366,height:768}});const api=createLabApi(context.request,lab.origin),owner=lab.accounts[0],scope=await loginLabOwner(api,owner,lab.code);await seedQaTeam(api,owner,scope);
  const page=await context.newPage(),errors=[],commercial=[];page.on('pageerror',e=>errors.push(e.name));page.on('request',r=>{if(/\/api\/v1\/(cash|orders|products|payments)/.test(r.url()))commercial.push(r.method());});
  await page.goto(lab.origin+'/vendas');const root=page.getByRole('region',{name:'PDV — laboratório QA'});await root.waitFor();const button=name=>root.getByRole('button',{name,exact:true});const cart=root.getByRole('region',{name:'Pedido atual'});const dialog=root.getByRole('dialog');
  await page.keyboard.press('F2');assert.ok(await root.getByRole('textbox',{name:'Pesquisar produto ou código'}).evaluate(e=>e===document.activeElement));
  await button('Adicionar Carne').click();await button('Adicionar Carne').click();assert.match(await cart.innerText(),/28,00/);await cart.getByRole('button',{name:'Editar Carne',exact:true}).click();await dialog.getByLabel('Unidades a personalizar').fill('1');await dialog.getByRole('button',{name:'Aumentar Queijo',exact:true}).click();await dialog.getByRole('button',{name:'Salvar personalização'}).click();assert.match(await cart.innerText(),/34,00/);
  // EN: Verify actual card geometry, including offscreen rows. PT: Conferir geometria dos cards, inclusive linhas fora da área visível.
  const checkCards=async()=>{const findings=await root.locator('.pdv-products:not(.pdv-list) .pdv-product').evaluateAll(cards=>cards.map(card=>{const bounds=card.getBoundingClientRect(),name=card.querySelector('.pdv-product-name'),price=card.querySelector('.pdv-product-price'),status=card.querySelector('.pdv-error'),detail=card.querySelector('.pdv-product-detail'),pencil=card.querySelector('.pdv-icon'),r=document.createRange();r.selectNodeContents(price);const rects=[...r.getClientRects()];const inside=el=>{const b=el.getBoundingClientRect();return b.bottom<=bounds.bottom+1&&b.right<=bounds.right+1&&b.top>=bounds.top-1&&b.left>=bounds.left-1};return {name:name.textContent,full:name.title===name.textContent,clamp:getComputedStyle(name).webkitLineClamp,lines:rects.length,price:rects.every(b=>b.bottom<=bounds.bottom+1&&b.right<=bounds.right+1),fits:[name,price,pencil,status,detail].filter(Boolean).every(inside)}}));assert.ok(findings.length>0);for(const item of findings){assert.ok(item.full&&item.clamp==='2'&&item.lines===1&&item.price&&item.fits,JSON.stringify(item));}};
  await checkCards();
  const shell=page.locator('.fm-shell'), header=shell.locator('.fm-header'), sidebar=shell.locator('.fm-sidebar');
  const before=await root.boundingBox();await button('Tela cheia').click();assert.ok(await button('Sair da tela cheia').isVisible());assert.equal(await header.isVisible(),false);assert.equal(await sidebar.isVisible(),false);assert.equal(await root.locator('.pdv-lab').isVisible(),false);assert.match(await root.locator('.pdv-attendance-context').innerText(),/Hoje:.*Operador:/);const after=await root.boundingBox();assert.ok(after.height>before.height+50);assert.ok(after.width>before.width+50);assert.match(await cart.innerText(),/34,00/);
  await button('Lista compacta').click();await button('Bebidas').click();const price=root.locator('.pdv-product-price').first();assert.equal(await price.evaluate(e=>getComputedStyle(e).whiteSpace),'nowrap');assert.equal(await price.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects().length}),1);await button('Todos').click();await button('Cards').click();await checkCards();const longName='Frango com Bacon, Milho e Catupiry';await root.getByRole('button',{name:'Personalizar '+longName,exact:true}).click();assert.ok(await dialog.getByText(longName,{exact:true}).isVisible());await page.keyboard.press('Escape');
  await button('Sair da tela cheia').click();assert.ok(await header.isVisible());assert.ok(await sidebar.isVisible());assert.ok(await root.locator('.pdv-lab').isVisible());assert.match(await cart.innerText(),/34,00/);
  await button('Novo pedido').click();assert.match(await cart.innerText(),/Nenhum produto/);await root.getByRole('button',{name:/Rascunho 01/}).click();assert.match(await cart.innerText(),/34,00/);
  await button('Confirmar e receber').click();await dialog.getByLabel('Valor deste pagamento (R$)',{exact:true}).fill('10,00');await dialog.getByLabel('Valor entregue (R$)',{exact:true}).fill('20,00');await dialog.getByRole('button',{name:'Registrar pagamento'}).click();await dialog.getByRole('button',{name:'Pix',exact:true}).click();await dialog.getByLabel('Recebimento Pix conferido (simulação)').check();await dialog.getByRole('button',{name:'Registrar pagamento'}).click();await button('Pedidos em andamento').click();assert.match(await dialog.innerText(),/Pago/);await page.keyboard.press('Escape');
  await root.locator('summary').click();const scenario=root.getByRole('combobox',{name:/^Cenário(?:\s|$)/});await scenario.selectOption('offline');assert.ok(await button('Adicionar Carne').isDisabled());await button('Simular reconexão').click();await root.locator('summary').click();
  for(const [width,height] of [[1366,768],[1280,800],[800,1280],[390,844],[320,640]]){await page.setViewportSize({width,height});await page.waitForTimeout(350);assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));if(width<=800){await root.getByRole('button',{name:/Ver carrinho/}).click();assert.ok(await cart.isVisible());await button('Voltar aos produtos').click();}await button('Tela cheia').click();assert.equal(await header.isVisible(),false);assert.ok(await root.evaluate(el=>el.scrollWidth<=el.clientWidth+1));assert.ok(await button('Sair da tela cheia').isVisible());await checkCards();if(width<=800){await root.getByRole('button',{name:/Ver carrinho/}).click();assert.ok(await cart.isVisible());await button('Voltar aos produtos').click();}await button('Sair da tela cheia').click();assert.ok(await header.isVisible());}
  assert.deepEqual(errors,[]);assert.deepEqual(commercial,[]);
});
test('34.1 • normal route preserves integrated Cash',{timeout:120000},async t=>{const lab=await startLab(normalRoot);let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});browser=await chromium.launch();const context=await browser.newContext();await loginLabOwner(createLabApi(context.request,lab.origin),lab.accounts[0],lab.code);const page=await context.newPage();await page.goto(lab.origin+'/vendas');await page.getByRole('region',{name:'Caixa — integrado',exact:true}).waitFor();assert.equal(await page.getByRole('region',{name:'PDV — laboratório QA'}).count(),0);});
