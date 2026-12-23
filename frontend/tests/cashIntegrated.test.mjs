/* ERP COMPANY — FOODMANAGER
 * @file tests/cashIntegrated.test.mjs
 * @module Cash
 * @layer Tests
 * @description EN: Cash API contract and isolation / PT: Contrato e isolamento da API de Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.1 | Matheus Rodrigues | TEST | Verify initial refresh scheduling and cleanup / Verificar agendamento inicial e limpeza
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Cash API contract and isolation / Contrato e isolamento da API de Caixa
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createCashApi,validateCash} from '../src/features/cash/cashApi.js'
const snapshot={revision:0,status:'closed',unit:'Matriz',operator:'owner',serverDate:'2026-12-23',serverTime:'14:00',previousPending:false,rights:{open:true,request:false,detail:true},detail:null,pending:null,total:null,payment:null}
const ok=()=>({status:200,json:async()=>({success:true,data:snapshot})})
test('cash integrated API exact same-origin contract',async()=>{
  const calls=[],api=createCashApi(async(...args)=>{calls.push(args);return ok()})
  await api.read();await api.change('open',0);await api.change('request',1)
  assert.deepEqual(calls.map(([path,o])=>[path,o.method,o.body?JSON.parse(o.body):null]),[['/api/v1/cash/current','GET',null],['/api/v1/cash/open','POST',{revision:0}],['/api/v1/cash/requests','POST',{revision:1}]])
  assert.ok(calls.every(([,o])=>o.credentials==='same-origin'&&o.redirect==='error'&&o.cache==='no-store'))
})
test('cash API rejects fake amounts and malformed or forbidden details',()=>{
  assert.equal(validateCash(snapshot),snapshot)
  for(const change of [{total:0},{payment:[]},{revision:-1},{status:'open'},{rights:{open:true,detail:false,request:false},detail:{id:'a'}},{serverDate:'bad'},{status:'unknown'}])assert.throws(()=>validateCash({...snapshot,...change}))
})
test('cash API never retries uncertain writes and rejects unsupported commands',async()=>{
  let calls=0;const api=createCashApi(async()=>{calls++;throw new Error('network')});await assert.rejects(api.change('open',0));assert.equal(calls,1);assert.throws(()=>api.change('close',0));assert.throws(()=>api.change('open',-1));assert.equal(calls,1)
})
test('cash API rejects error or invalid success payload',async()=>{
  for(const status of [401,403,409,503])await assert.rejects(createCashApi(async()=>({status})).read(),{status})
  await assert.rejects(createCashApi(async()=>({status:200,json:async()=>({success:false,data:snapshot})})).read())
})
test('integrated route is distinct from QA, no fixtures, storage, sale or print calls',()=>{
  const source=p=>readFileSync(new URL(p,import.meta.url),'utf8'),ui=source('../src/features/cash/CashIntegrated.jsx'),router=source('../src/routes/router.jsx'),presentation=source('../src/features/cash/CashPresentation.jsx')
  assert.match(router,/CashPreview\.jsx/);assert.match(router,/CashIntegrated\.jsx/);assert.doesNotMatch(ui+presentation,/from ['"].*previewModel|localStorage|sessionStorage|window\.print/);assert.match(ui,/Finalização bloqueada/);assert.match(ui,/setInterval\(\(\)=>refresh\(\),10000\)/)
})

// EN: Exercise the actual effect body with controlled timers and event targets.
// PT: Exercitar o corpo real do efeito com temporizadores e eventos controlados.
test('cash initial read is deferred; cleanup cancels timers and aborts in-flight request',()=>{
  const ui=readFileSync(new URL('../src/features/cash/CashIntegrated.jsx',import.meta.url),'utf8')
  const effect=ui.match(/useEffect\(\(\)=>\{([\s\S]*?)\n  \},\[\]\)/)
  assert.ok(effect,'cash effect must be present')
  const timers=new Map(),intervals=new Map(),events=new Map(),calls=[],live={current:false},running={current:null}
  let id=0,aborts=0
  const target=name=>({addEventListener(event,fn){events.set(`${name}:${event}`,fn)},removeEventListener(event,fn){assert.equal(events.get(`${name}:${event}`),fn);events.delete(`${name}:${event}`)}})
  const context={live,running,refresh:force=>calls.push(force),document:target('document'),window:target('window'),setTimeout:(fn,ms)=>{assert.equal(ms,0);timers.set(++id,fn);return id},clearTimeout:key=>timers.delete(key),setInterval:(fn,ms)=>{assert.equal(ms,10000);intervals.set(++id,fn);return id},clearInterval:key=>intervals.delete(key)}
  const setup=()=>runInNewContext(`(()=>{${effect[1]}})()`,context)
  let cleanup=setup()
  assert.equal(live.current,true);assert.equal(calls.length,0);assert.equal(timers.size,1);assert.equal(intervals.size,1);assert.equal(events.size,4)
  cleanup();assert.equal(live.current,false);assert.equal(timers.size,0);assert.equal(intervals.size,0);assert.equal(events.size,0)
  // Simulate remount and one-shot execution; no stale first-mount callback.
  cleanup=setup();const [key,initial]=timers.entries().next().value;timers.delete(key);initial()
  assert.deepEqual(calls,[true]);intervals.values().next().value();assert.deepEqual(calls,[true,undefined])
  running.current={abort(){aborts++}};cleanup();assert.equal(aborts,1);assert.equal(running.current,null);assert.equal(live.current,false);assert.equal(timers.size,0);assert.equal(intervals.size,0);assert.equal(events.size,0)
})
