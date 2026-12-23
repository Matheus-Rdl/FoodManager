/* ERP COMPANY — FOODMANAGER
 * @file tests/cashPreview.test.mjs
 * @module QA
 * @layer Tests
 * @description EN: Cash preview model and contract tests / PT: Testes de modelo e contratos da prévia
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Cash preview model and contract tests / Testes de modelo e contratos da prévia
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cartTotal,initialPreview,isLabSession,rights,transition,viewFor} from '../src/features/cash/previewModel.js'
const event=(s,type,role='owner',rest={})=>transition(s,{type,role,...rest})
const opened=()=>event(initialPreview(),'open')
const scenario=(s,id,role='owner')=>event(s,'scenario',role,{id})
test('real lab session projection requires alpha, synthetic unit and sales access',()=>{const s={company:'alpha',unit:'lab_'+ 'a'.repeat(24),operator:'owner_lab',pages:['overview','sales']};assert.ok(isLabSession(s));for(const change of [{company:'beta'},{unit:'main'},{operator:''},{pages:['overview']},{denied:true},{restricted:true}])assert.equal(!!isLabSession({...s,...change}),false)})
test('open allowed only for leadership and not vetoed; one shared shift',()=>{for(const r of ['owner','manager','supervisor','blind']){const s=event(initialPreview(),'open',r);assert.equal(s.status,'open');assert.strictEqual(event(s,'open','supervisor'),s)}for(const r of ['reception','receptionTotal','attendant','denied','unknown']){const s=initialPreview();assert.strictEqual(event(s,'open',r),s)}})
test('reception request single, satisfied by opening; other profiles cannot request',()=>{const s=initialPreview();assert.strictEqual(event(s,'request'),s);const requested=event(s,'request','reception');assert.equal(requested.status,'closed');assert.ok(requested.request);assert.strictEqual(event(requested,'request','receptionTotal'),requested);assert.equal(event(requested,'open','supervisor').request,null)})
test('financial projections protect total and payment independently',()=>{const s=opened();for(const role of ['owner','manager','supervisor']){const v=viewFor(s,role);assert.equal(v.total,124800);assert.equal(v.payment.reduce((a,x)=>a+x.cents,0),124800)}assert.equal(viewFor(s,'reception').total,null);assert.equal(viewFor(s,'receptionTotal').total,124800);assert.equal(viewFor(s,'receptionTotal').payment,null);assert.equal(viewFor(s,'blind').total,null);assert.equal(viewFor(s,'blind').payment,null);assert.equal(viewFor(s,'attendant').detail,null);assert.equal(viewFor(s,'attendant').delivery,false)})
test('cart is per simulated operator, integer cents, not changed by projections',()=>{const s=opened();assert.equal(cartTotal(viewFor(s,'owner').cart),1800);const t=event(s,'add','reception',{id:'carne'});assert.equal(cartTotal(viewFor(t,'owner').cart),1800);assert.equal(cartTotal(viewFor(t,'reception').cart),1200);assert.equal(cartTotal(viewFor(t,'attendant').cart),0);assert.equal(cartTotal(viewFor(event(t,'remove','reception',{id:'carne'}),'reception').cart),0)})
test('offline blocks mutations and detail, preserves in-memory cart',()=>{const s=scenario(opened(),'offline');assert.equal(viewFor(s,'owner').indicator,'Sem conexão');assert.equal(viewFor(s,'owner').detail,null);assert.strictEqual(event(s,'add','owner',{id:'carne'}),s);assert.equal(cartTotal(viewFor(s,'owner').cart),1800);assert.equal(viewFor(event(s,'reconnect'),'owner').blocked,false)})
test('conferência blocks everyone; pending previous closure permits next opening',()=>{const s=scenario(opened(),'checking');for(const r of ['owner','manager','supervisor','reception','attendant'])assert.equal(viewFor(s,r).blocked,true);const p=scenario(s,'pending');assert.ok(p.previousPending);assert.equal(event(p,'open').status,'open')})
test('midnight preserves shift; duplicate keeps same shift',()=>{const s=opened(),m=scenario(s,'midnight');assert.equal(m.shift.date,'23/12/2026');assert.match(m.clock,/24\/12/);assert.deepEqual(scenario(m,'duplicate').shift,s.shift)})
test('expired operator loses private cart and detail while other operator sees open shift',()=>{const s=scenario(opened(),'expired');assert.equal(viewFor(s,'owner').blocked,true);assert.equal(viewFor(s,'owner').detail,null);assert.deepEqual(viewFor(s,'owner').cart,{});assert.equal(viewFor(s,'reception').indicator,'Caixa aberto');assert.deepEqual(viewFor(event(s,'reauth'),'owner').cart,{})})
test('reset and unsupported actions never send operations',()=>{const s=opened();assert.strictEqual(event(s,'checkout'),s);assert.strictEqual(event(s,'print'),s);assert.strictEqual(event(s,'add','owner',{id:'unknown'}),s);assert.deepEqual(event(s,'reset'),initialPreview());assert.equal(rights('unknown').operate,false)})
const source=path=>readFileSync(new URL(path,import.meta.url),'utf8')
test('preview route is explicit compile mode, loopback and protected outlet',()=>{const router=source('../src/routes/router.jsx'), preview=source('../src/features/cash/CashPreview.jsx');assert.match(router,/import\.meta\.env\.MODE === 'qa-cash' && window\.location\.hostname === '127\.0\.0\.1'/);assert.match(router,/element: <AuthGate \/>/);assert.match(router,/!cashRoute\.length \|\| id !== 'sales'/);assert.match(preview,/api\.read\(\)/);assert.match(preview,/isLabSession\(result\)/);assert.match(source('../src/App.jsx'),/!mayOpen\(pages, active\)/)})
test('cash simulation has no storage, commercial APIs or print call',()=>{const text=['previewModel.js','CashPreview.jsx','CashPresentation.jsx'].map(x=>source('../src/features/cash/'+x)).join('\n');assert.doesNotMatch(text,/\b(?:localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|print)\s*[.(]/);assert.doesNotMatch(text,/\/api\/v1\/(?:cash|orders|products|payments)/);assert.match(text,/Finalização — etapa 34–37/)})
test('lab command uses separate build and existing isolated lab; other modes preserved',()=>{const scripts=JSON.parse(source('../../backend/package.json')).scripts;assert.match(scripts['lab:qa:cash'],/--mode qa-cash --outDir dist-qa-cash/);assert.match(scripts['lab:qa:products'],/--products$/);assert.match(scripts['lab:qa:products:integrated'],/--products-integrated$/);const lab=source('../../backend/integration/labQa.js');assert.match(lab,/await startLab\(webRoot\)/);assert.match(lab,/loginLabOwner/);assert.match(lab,/seedQaTeam/);assert.match(lab,/cash \? '\/vendas'/)})
