/* ERP COMPANY — FOODMANAGER
 * @file backend/integration/agentUiBrowser.test.js
 * @module Printing QA
 * @layer Test
 * @description EN: Real Chromium synthetic UI / PT: Interface Chromium sintética
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic laboratory; explicit bounded physical integration; no production
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Real Chromium synthetic UI / Interface Chromium sintética
 */
import test from 'node:test';import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {physicalConfirmation} from './nativePrintingLab.js';
import {chromium} from 'playwright';import {setTimeout as delay} from 'node:timers/promises';
import {fixture,row} from '../tests/agentUiFixture.js';import {createRuntime} from '../../print-agent/runtime.mjs';import {startLocalUi} from '../../print-agent/localServer.mjs';
async function until(f){const end=Date.now()+10000;while(Date.now()<end){if(await f())return;await delay(100);}throw Error('Critério de interface não confirmado.');}
const text=async(page,selector,value)=>until(async()=>await page.locator(selector).textContent()===value);
test('41.5.6 • real Chromium, five screens, pause/resume, filters, closed window, offline, no print',{timeout:90000},async t=>{
  const f=await fixture(t),runtime=createRuntime({intervalMs:250,probe:async()=>null}),ui=await startLocalUi(runtime);t.after(()=>ui.close());const browser=await chromium.launch();t.after(()=>browser.close());
  let page=await browser.newPage({viewport:{width:1366,height:768}});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const go=async name=>page.locator('nav [data-page='+name+']').click();
  await page.goto(ui.url);await text(page,'#head-status','Não vinculada');await go('settings');await page.locator('#origin').fill(f.api.origin);await page.locator('#code').fill(f.api.activation);await page.getByRole('button',{name:'Vincular estação'}).click();await text(page,'#head-status','Pausado');assert.equal(await page.locator('#code').inputValue(),'');await page.locator('#interval').fill('500');await page.getByRole('button',{name:'Salvar intervalo'}).click();await until(()=>runtime.snapshot().intervalMs===500);
  await go('overview');f.rows.push(row(1),row(2,'pending','customer'));await text(page,'#counts .count:nth-child(1) strong','2');assert.equal(f.reservations,0);await page.locator('#toggle').click();await text(page,'#head-status','Em execução');await text(page,'#counts .count:nth-child(2) strong','2');
  await go('queue');assert.equal(await page.locator('#queue-rows tbody tr').count(),2);await page.locator('#queue-filter').selectOption('pending');await until(async()=>await page.locator('#queue-rows tbody tr').count()===0);await go('history');assert.equal(await page.locator('#history-rows tbody tr').count(),2);await page.locator('#history-filter').selectOption('customer');await until(async()=>await page.locator('#history-rows tbody tr').count()===1);
  await go('diagnostic');await page.locator('#probe').click();await text(page,'#diag-result','Somente Windows');await go('overview');await page.locator('#toggle').click();await text(page,'#head-status','Pausado');f.rows.push(row(3));await text(page,'#counts .count:nth-child(1) strong','1');assert.equal(f.reservations,2);await page.locator('#toggle').click();await text(page,'#head-status','Em execução');await page.close();f.rows.push(row(4,'pending','customer'));await until(()=>runtime.snapshot().counts.accepted===4);
  page=await browser.newPage({viewport:{width:800,height:1000}});page.on('pageerror',e=>errors.push(e.message));await page.goto(ui.url);await text(page,'#counts .count:nth-child(2) strong','4');assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.setViewportSize({width:420,height:850});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await f.api.close();await text(page,'#head-status','Desconectado');assert.match(await page.locator('#banner').textContent(),/Dados anteriores/);assert.equal(f.reservations,4);assert.equal(f.settlements,4);assert.deepEqual(errors,[]);
});

test('41.5.7.1 • real Chromium physical-labelled UI, injected native double only',{timeout:90000},async t=>{
 const physicalKey=randomBytes(32).toString('base64url'),f=await fixture(t,[row(1),row(2,'pending','customer')],{physicalKey});let sends=0;const runtime=createRuntime({physicalKey,confirmation:physicalConfirmation,platform:'win32',intervalMs:250,makeTransport:()=>({probe:async()=>true,send:async()=>({state:'accepted',jobId:++sends})})});const ui=await startLocalUi(runtime);t.after(()=>ui.close());const browser=await chromium.launch();t.after(()=>browser.close());const page=await browser.newPage();await page.goto(ui.url);await text(page,'#head-status','Não vinculada');await until(async()=> (await page.locator('#lab-mode').textContent()).includes('Laboratório físico'));await page.locator('nav [data-page=settings]').click();await page.locator('#origin').fill(f.api.origin);await page.locator('#code').fill(f.api.activation);await page.getByRole('button',{name:'Vincular estação'}).click();await text(page,'#head-status','Pausado');assert.equal(sends,0);await page.locator('nav [data-page=overview]').click();await page.locator('#toggle').click();await text(page,'#counts .count:nth-child(2) strong','2');assert.match(await page.locator('#counts .count:nth-child(2) small').textContent(),/spooler/);assert.match(await page.locator('#lab-mode').textContent(),/2\/6 tentativas/);assert.equal(sends,2);await page.locator('nav [data-page=history]').click();assert.equal(await page.locator('#history-rows tbody tr').count(),2);assert.match(await page.locator('#history-rows tbody tr').first().textContent(),/Aceita pelo spooler/);assert.ok(!(await page.content()).includes(physicalKey));
});
