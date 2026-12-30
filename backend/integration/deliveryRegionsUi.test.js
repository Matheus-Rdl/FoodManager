/* ERP COMPANY — FOODMANAGER
 * @file integration/deliveryRegionsUi.test.js
 * @module Delivery QA
 * @layer Tests
 * @description EN: Local React browser tests, no database / PT: Testes de navegador React local, sem banco
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Region browser verification / Verificação de regiões no navegador
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {createServer} from '../../frontend/node_modules/vite/dist/node/index.js';

test('43.2 • React regions, validation, history, responsive layout and isolated navigation',{timeout:120000},async t=>{
  const server=await createServer({configFile:fileURLToPath(new URL('../../frontend/vite.delivery.config.mjs',import.meta.url)),mode:'qa-delivery',server:{host:'127.0.0.1',port:0,strictPort:true,open:false}});
  let browser;t.after(async()=>{try{await browser?.close();}finally{await server.close();}});
  await server.listen();const addr=server.httpServer.address();assert.equal(addr.address,'127.0.0.1');const origin=`http://127.0.0.1:${addr.port}`;
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1366,height:768}});const page=await context.newPage();const errors=[],apiRequests=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/api/'))apiRequests.push(r.url());if(!r.url().startsWith(origin+'/')&&!r.url().startsWith('data:'))external.push(r.url());});
  const denied=await context.request.get(origin+'/api/v1/auth/session');assert.equal(denied.status(),404);await denied.dispose();
  await page.goto(origin+'/delivery-qa.html');const root=page.getByRole('region',{name:'Regiões e taxas — laboratório QA'});await root.waitFor();const rows=root.locator('tbody tr'),search=root.getByRole('textbox',{name:'Pesquisar região'}),status=root.getByRole('combobox',{name:'Situação',exact:true});
  assert.equal(await rows.count(),5);assert.equal(await root.getByRole('combobox',{name:/unidade/i}).count(),0);
  await search.fill('rua exemplo b');assert.equal(await rows.count(),1);assert.match(await rows.first().innerText(),/13,00/);await search.fill('');await status.selectOption('inactive');assert.equal(await rows.count(),1);await status.selectOption('all');
  await root.getByRole('button',{name:'+ Nova região',exact:true}).click();const dialog=page.getByRole('dialog',{name:'Nova região'});await dialog.getByRole('button',{name:'Salvar região'}).click();assert.equal(await dialog.locator('[name=name]').getAttribute('aria-invalid'),'true');assert.equal(await dialog.locator('[name=name]').evaluate(n=>n===document.activeElement),true);
  await dialog.locator('[name=name]').fill('Bairro QA adicional');await dialog.locator('[name=sub]').fill('Rua QA');await dialog.locator('[name=fee]').fill('7,25');await dialog.getByRole('button',{name:'Salvar região'}).click();await dialog.waitFor({state:'detached'});assert.equal(await rows.count(),6);
  await root.getByRole('button',{name:'Editar Bairro QA adicional — Rua QA',exact:true}).click();const edit=page.getByRole('dialog',{name:'Editar região'});await edit.locator('[name=fee]').fill('8,50');await edit.getByRole('button',{name:'Salvar região'}).click();assert.match(await edit.innerText(),/Confirme as alterações/);await edit.getByRole('button',{name:'Confirmar e salvar'}).click();await edit.waitFor({state:'detached'});assert.match(await root.getByRole('region',{name:'Cadastro de regiões'}).innerText(),/8,50/);
  await root.getByRole('button',{name:'Editar Bairro QA adicional — Rua QA',exact:true}).click();await edit.locator('[name=active]').selectOption('false');await edit.getByRole('button',{name:'Salvar região'}).click();await edit.waitFor({state:'detached'});await status.selectOption('inactive');assert.equal(await rows.count(),2);await status.selectOption('all');
  await root.getByRole('button',{name:'+ Nova região',exact:true}).click();await dialog.locator('[name=name]').fill('bairro exemplo sul');await dialog.locator('[name=sub]').fill('Rua QA distinta');await dialog.locator('[name=fee]').fill('12');assert.match(await dialog.innerText(),/Possível duplicidade/);await dialog.getByRole('button',{name:'Salvar região'}).click();await dialog.getByRole('button',{name:'Confirmar e salvar'}).click();await dialog.waitFor({state:'detached'});assert.equal(await rows.count(),7);
  await root.getByRole('checkbox',{name:'Valor mínimo para entrega'}).check();await root.getByRole('textbox',{name:'Valor mínimo (R$)'}).fill('0');await root.getByRole('button',{name:'Salvar configuração'}).click();assert.match(await root.getByRole('alert').innerText(),/maior que zero/);await root.getByRole('textbox',{name:'Valor mínimo (R$)'}).fill('35,20');await root.getByRole('button',{name:'Salvar configuração'}).click();assert.match(await root.locator('.fd-history').innerText(),/35,20/);
  for(const width of [1366,1024,768,390]){await page.setViewportSize({width,height:768});assert.equal(await page.locator('.fm-content').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true,`overflow ${width}`);await root.getByRole('button',{name:'+ Nova região',exact:true}).click();assert.equal(await dialog.evaluate(n=>n.getBoundingClientRect().width<=window.innerWidth),true);await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});}
  await page.setViewportSize({width:1366,height:768});await page.getByRole('button',{name:'Início',exact:true}).click();await root.waitFor({state:'detached'});await page.getByRole('button',{name:'Delivery',exact:true}).click();await root.waitFor();assert.equal(await rows.count(),5);
  await page.reload();await root.waitFor();assert.equal(await rows.count(),5);assert.deepEqual(errors,[]);assert.deepEqual(apiRequests,[]);assert.deepEqual(external,[]);
});
