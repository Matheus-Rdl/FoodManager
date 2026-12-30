/* ERP COMPANY — FOODMANAGER
 * @file integration/deliveryIntegratedUi.test.js
 * @module Delivery
 * @layer Tests
 * @description EN: Normal build with synthetic MongoDB / PT: Build normal com MongoDB sintético
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Persistent browser test / Teste persistente de navegador
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
const root='/api/v1/delivery/regions';
test('43.3 • navegador normal: cadastro, recarga, histórico, conflito e recepção somente leitura',{timeout:180000},async t=>{
  const lab=await startLab();let browser;t.after(async()=>{try{await browser?.close()}finally{await lab.close()}});
  browser=await chromium.launch();const context=await browser.newContext({viewport:{width:1366,height:768}}),api=createLabApi(context.request,lab.origin);
  await loginLabOwner(api,lab.accounts[0],lab.code);const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  const view=page.getByRole('region',{name:'Regiões e taxas',exact:true}),newButton=view.getByRole('button',{name:'+ Nova região',exact:true});
  await page.goto(lab.origin+'/delivery');await newButton.waitFor();assert.equal(await view.locator('tbody tr').count(),0);assert.equal(await page.getByText('LAB QA · Delivery 43.2').count(),0);
  async function newDraft(name){await newButton.click();const d=page.getByRole('dialog',{name:'Nova região'});await d.locator('[name=name]').fill(name);await d.locator('[name=sub]').fill('Rua QA');await d.locator('[name=fee]').fill('7,25');return d}
  let dialog=await newDraft('Bairro integrado QA');await dialog.getByRole('button',{name:'Salvar região'}).click();await dialog.waitFor({state:'detached'});await view.getByRole('cell',{name:'Bairro integrado QA',exact:true}).waitFor();
  const initial=await api.get(root);assert.equal(initial.regions[0].feeCents,725);await page.reload();await view.getByRole('cell',{name:'Bairro integrado QA',exact:true}).waitFor();
  await view.getByRole('button',{name:'Editar Bairro integrado QA — Rua QA',exact:true}).click();dialog=page.getByRole('dialog',{name:'Editar região'});await dialog.locator('[name=fee]').fill('9,50');await dialog.getByRole('button',{name:'Salvar região'}).click();assert.match(await dialog.innerText(),/Confirme as alterações/);await dialog.getByRole('button',{name:'Confirmar e salvar'}).click();await dialog.waitFor({state:'detached'});assert.match(await view.locator('.fd-history').innerText(),/7,25.*9,50/s);
  await view.getByRole('checkbox',{name:'Valor mínimo para entrega'}).check();await view.getByRole('textbox',{name:'Valor mínimo (R$)'}).fill('35,20');await view.getByRole('button',{name:'Salvar configuração'}).click();await page.waitForFunction(()=>document.querySelector('.fd-history')?.textContent.includes('35,20'));assert.equal((await api.get(root)).minimum.cents,3520);
  dialog=await newDraft('Conflito QA');const current=await api.get(root);await api.post(root,{id:null,revision:current.regionRevision,value:{name:'Concorrência QA',sub:'',feeCents:0,active:true},confirmDuplicate:false,confirmFee:false});await dialog.getByRole('button',{name:'Salvar região'}).click();await page.getByRole('alert').filter({hasText:'Outra alteração foi registrada'}).waitFor();await page.getByRole('button',{name:'Consultar novamente'}).click();await newButton.waitFor();assert.ok(!(await api.get(root)).regions.some(r=>r.name==='Conflito QA'));
  await page.setViewportSize({width:768,height:768});assert.equal(await page.locator('.fm-content').evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  await page.setViewportSize({width:1366,height:768});
  await api.logout();const receiver=lab.accounts[8];await api.post('/api/v1/auth/login',{username:receiver.username,password:receiver.password});await page.goto(lab.origin+'/delivery');await view.getByRole('cell',{name:'Bairro integrado QA',exact:true}).waitFor();assert.equal(await newButton.count(),0);assert.equal(await view.getByRole('button',{name:/^Editar /}).count(),0);assert.equal(await view.getByText('Histórico administrativo').count(),0);assert.equal(await view.getByRole('button',{name:'Salvar configuração'}).count(),0);assert.deepEqual(errors,[]);
});
