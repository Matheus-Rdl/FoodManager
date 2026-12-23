/* ERP COMPANY — FOODMANAGER
 * @file integration/cashPreviewUi.test.js
 * @module QA
 * @layer Tests
 * @description EN: Cash browser QA with isolated authentication / PT: QA de navegador do Caixa com autenticação isolada
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.2 | Matheus Rodrigues | TEST | Preserve preview and validate integrated route / Preservar prévia e validar rota integrada
 * @history 2026-12-23 | 0.1.1 | Matheus Rodrigues | FIX | Accessible combobox locators / Seletores acessíveis das caixas de seleção
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Cash browser QA with isolated authentication / QA de navegador do Caixa com autenticação isolada
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner,seedQaTeam} from './qaLabFixtures.js';
const qaRoot=fileURLToPath(new URL('../../frontend/dist-qa-cash/',import.meta.url));
const normalRoot=fileURLToPath(new URL('../../frontend/dist/',import.meta.url));
async function chunks(root){const files=await readdir(join(root,'assets'));return (await Promise.all(files.filter(x=>x.endsWith('.js')).map(x=>readFile(join(root,'assets',x),'utf8')))).join('\n');}
test('33.1 • build normal não contém a prévia e build QA contém',async()=>{
  assert.doesNotMatch(await chunks(normalRoot),/Caixa — laboratório QA|Gerente — abertura vetada/);
  assert.match(await chunks(qaRoot),/Caixa — laboratório QA/);
});
test('33.1 • Chromium / MongoDB sintético — fluxos da prévia', {timeout:300000},async t=>{
  const lab=await startLab(qaRoot);let browser;
  t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1366,height:768}});
  const api=createLabApi(context.request,lab.origin),owner=lab.accounts[0],scope=await loginLabOwner(api,owner,lab.code);
  const fixtures=await seedQaTeam(api,owner,scope);assert.equal(fixtures.count,5);
  const page=await context.newPage(), errors=[],writes=[];page.on('pageerror',e=>errors.push(e.name));page.on('request',r=>{if(/\/api\/v1\/(cash|orders|products|payments)/.test(r.url()))writes.push(r.url().split('?')[0]);});
  await page.goto(lab.origin+'/vendas');const region=page.getByRole('region',{name:'Caixa — laboratório QA',exact:true});await region.waitFor();
  // EN: Implicit labels include option text; match the unique combobox by name prefix. PT: Rótulos implícitos incluem opções; localizar a caixa de seleção única pelo início do nome.
  const profile=region.getByRole('combobox',{name:/^Perfil simulado(?:\s|$)/}),scenario=region.getByRole('combobox',{name:/^Cenário(?:\s|$)/});
  assert.equal(await profile.count(),1);assert.equal(await scenario.count(),1);
  const button=name=>region.getByRole('button',{name,exact:true});const dialog=region.getByRole('dialog');
  for(const role of ['owner','manager','supervisor']){await profile.selectOption(role);await button('Abrir Caixa').click();await dialog.getByRole('button',{name:'Cancelar',exact:true}).click();assert.equal(await dialog.count(),0);await button('Abrir Caixa').click();await dialog.getByRole('button',{name:'Confirmar abertura',exact:true}).click();await button('Caixa aberto').waitFor();await button('Reiniciar prévia').click();}
  await profile.selectOption('reception');assert.equal(await button('Abrir Caixa').count(),0);await button('Solicitar abertura').click();await dialog.getByRole('button',{name:'Enviar solicitação',exact:true}).click();assert.equal(await button('Solicitar abertura').count(),0);await profile.selectOption('owner');await button('Abrir Caixa').click();await dialog.getByRole('button',{name:'Confirmar abertura',exact:true}).click();
  await button('Adicionar Pastel de carne').click();const cart=region.getByRole('region',{name:'Pedido ilustrativo'});assert.match(await cart.innerText(),/30,00/);
  for(const [role,total,means,detail] of [['owner',true,true,true],['reception',false,false,true],['receptionTotal',true,false,true],['blind',false,false,true],['attendant',false,false,false]]){await profile.selectOption(role);if(detail){await button('Caixa aberto').click();assert.equal(await dialog.getByRole('region',{name:'Faturamento acumulado',exact:true}).count(),Number(total));assert.equal(await dialog.getByRole('region',{name:'Vendas por meio de pagamento',exact:true}).count(),Number(means));await page.keyboard.press('Escape');assert.equal(await dialog.count(),0);}else assert.ok(await button('Caixa aberto').isDisabled());}
  await profile.selectOption('owner');assert.match(await cart.innerText(),/30,00/);
  await scenario.selectOption('offline');assert.ok(await button('Adicionar Pastel de carne').isDisabled());await button('Simular reconexão').click();assert.equal(await button('Adicionar Pastel de carne').isDisabled(),false);
  await scenario.selectOption('checking');assert.ok(await button('Adicionar Pastel de carne').isDisabled());await scenario.selectOption('pending');await button('Abrir Caixa').click();await dialog.getByRole('button',{name:'Confirmar abertura',exact:true}).click();await scenario.selectOption('midnight');await button('Caixa aberto').click();assert.match(await dialog.innerText(),/23\/12\/2026/);await page.keyboard.press('Escape');
  await scenario.selectOption('expired');assert.equal(await cart.count(),0);await profile.selectOption('reception');await button('Caixa aberto').waitFor();await profile.selectOption('owner');await button('Simular nova autenticação').click();assert.match(await cart.innerText(),/Nenhum produto/);
  await region.getByLabel('Simular dois dispositivos').check();assert.equal(await region.locator('.fc-devices').getByText('Caixa aberto',{exact:true}).count(),2);
  await button('Usar tablet').click();await button('Caixa aberto').waitFor();await button('Usar computador').click();
  for(const [width,height] of [[1366,768],[1280,800],[800,1280],[390,844],[320,640]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>{const main=document.querySelector('.fm-content');return main.scrollWidth<=main.clientWidth+1}));await page.locator('.fm-content').evaluate(el=>el.scrollTop=el.scrollHeight);const sticky=await region.locator('.fc-sticky').boundingBox(),main=await page.locator('.fm-content').boundingBox();assert.ok(sticky.y>=main.y-1&&sticky.y<main.y+main.height);await button('Caixa aberto').click();assert.ok(await dialog.isVisible());await page.keyboard.press('Escape');}
  await page.reload();await region.waitFor();await button('Abrir Caixa').waitFor();assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
});
test('33.2 • rota normal integrada e sem prévia', {timeout:120000},async t=>{
  const lab=await startLab(normalRoot);let browser;t.after(async()=>{try{await browser?.close();}finally{await lab.close();}});browser=await chromium.launch();const context=await browser.newContext();await loginLabOwner(createLabApi(context.request,lab.origin),lab.accounts[0],lab.code);const page=await context.newPage();await page.goto(lab.origin+'/vendas');await page.locator('.fm-operator-id').waitFor();await page.getByRole('region',{name:'Caixa — integrado',exact:true}).waitFor();await page.getByRole('button',{name:'Abrir Caixa',exact:true}).waitFor();assert.equal(await page.getByRole('region',{name:'Caixa — laboratório QA',exact:true}).count(),0);assert.equal(await page.getByLabel('Perfil simulado').count(),0);
});
