/* ERP COMPANY — FOODMANAGER
 * @file tests/professionalLifecycle.test.mjs
 * @module People
 * @layer Test
 * @description EN: Lifecycle UI contract tests / PT: Testes do contrato visual do ciclo profissional
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | TEST | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0 | ERP Company | TEST | Lifecycle contract / Contrato do ciclo profissional
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {formatDate,workChanged,lifecycleView,lifecycleCommand} from '../src/features/people/lifecycleModel.js'
const value={kind:'CLT',start:'2026-01-01',jobIds:['a','b']}
const base={revision:12,value,editable:true,jobs:[{id:'a'},{id:'b'}],kinds:['CLT']}
const actions=Object.fromEntries(['startAbsence','terminate','returnFromAbsence','changeExpectedReturn','rehire'].map(x=>[x,true]))
const work=(status='active',patch={})=>({...base,lifecycle:{contract:1,status,start:value.start,today:'2026-12-21',actions,suspendAccessAvailable:true,...patch}})
const absence={start:'2026-12-01',expectedReturn:'2026-12-25',suspendAccess:true}
const terminated=work('terminated',{termination:{date:'2026-12-01',notes:'not for UI'}})

test('legacy and missing links cannot authorize new lifecycle commands',()=>{
  assert.deepEqual(lifecycleView(base).actions,[])
  assert.equal(lifecycleView(base).label,'Situação não disponível')
  assert.equal(lifecycleView({...base,value:null}).label,'Sem vínculo')
  assert.throws(()=>lifecycleCommand('terminate',{},lifecycleView(base)))
})
test('unknown version, invalid date and invalid revision fail closed',()=>{
  for(const w of [work('active',{contract:2}),work('active',{today:'2026-02-30'}),{...work(),revision:-1},work('other')])assert.equal(lifecycleView(w).ready,false)
})
test('only explicit boolean authority and appropriate status allow an action',()=>{
  assert.deepEqual(lifecycleView(work()).actions,['startAbsence','terminate'])
  assert.deepEqual(lifecycleView({...work(),editable:false}).actions,[])
  assert.deepEqual(lifecycleView(work('active',{actions:{terminate:1,startAbsence:'true'}})).actions,[])
  assert.deepEqual(lifecycleView(terminated).actions,['rehire'])
  assert.deepEqual(lifecycleView(work('leave',{absence})).actions,['changeExpectedReturn','returnFromAbsence','terminate'])
})
test('invalid absence and termination projection is not actionable',()=>{
  for(const w of [work('vacation'),work('leave',{absence:{...absence,expectedReturn:'2026-11-30'}}),work('terminated')])assert.equal(lifecycleView(w).ready,false)
})
test('termination projection excludes restricted notes',()=>assert.equal(JSON.stringify(lifecycleView(terminated)).includes('not for UI'),false))
test('valid absence is serialized without unrelated draft properties',()=>{
  const draft={status:'vacation',start:'2026-12-21',expectedReturn:'2026-12-30',suspendAccess:true,unit:'other',rights:['admin']}
  assert.deepEqual(lifecycleCommand('startAbsence',draft,lifecycleView(work())),{type:'startAbsence',status:'vacation',start:'2026-12-21',expectedReturn:'2026-12-30',suspendAccess:true})
})
test('future absence, impossible dates and reversed periods fail',()=>{
  const d={status:'vacation',start:'2026-12-21',expectedReturn:'2026-12-30',suspendAccess:false}
  for(const p of [{start:'2026-12-22'},{start:'2026-02-30'},{expectedReturn:'2026-12-20'},{suspendAccess:1}])assert.throws(()=>lifecycleCommand('startAbsence',{...d,...p},lifecycleView(work())))
})
test('change return allows anticipation or extension but not unchanged date',()=>{
  const v=lifecycleView(work('vacation',{absence}))
  for(const expectedReturn of ['2026-12-20','2027-01-03'])assert.deepEqual(lifecycleCommand('changeExpectedReturn',{expectedReturn},v),{type:'changeExpectedReturn',expectedReturn})
  assert.throws(()=>lifecycleCommand('changeExpectedReturn',{expectedReturn:absence.expectedReturn},v))
})
test('return does not send an account reactivation command',()=>{
  const v=lifecycleView(work('leave',{absence}))
  assert.deepEqual(lifecycleCommand('returnFromAbsence',{date:'2026-12-21',reactivate:true},v),{type:'returnFromAbsence',date:'2026-12-21'})
  assert.throws(()=>lifecycleCommand('returnFromAbsence',{date:'2026-12-22'},v))
})
test('termination requires reason and strips unrelated scope',()=>{
  const v=lifecycleView(work())
  assert.throws(()=>lifecycleCommand('terminate',{date:'2026-12-21',reason:' '},v))
  assert.deepEqual(lifecycleCommand('terminate',{date:'2026-12-21',reason:' Fim de contrato ',notes:' ',unit:'other'},v),{type:'terminate',date:'2026-12-21',reason:'Fim de contrato',notes:''})
})
test('rehire carries new bond data, never generated identity or account access',()=>{
  const v=lifecycleView(terminated),d={start:'2026-12-21',kind:'CLT',jobIds:['a','b'],linkId:'client-id',reactivate:true}
  assert.deepEqual(lifecycleCommand('rehire',d,v,terminated,{multiple:true}),{type:'rehire',start:d.start,kind:'CLT',jobIds:['a','b']})
  assert.throws(()=>lifecycleCommand('rehire',d,v,terminated,{multiple:false}))
  assert.throws(()=>lifecycleCommand('rehire',{...d,jobIds:['unknown']},v,terminated,{multiple:true}))
  assert.throws(()=>lifecycleCommand('rehire',{...d,jobIds:['a','a']},v,terminated,{multiple:true}))
})
test('work draft comparison treats job IDs as an unordered set and respects review',()=>{
  assert.equal(workChanged(value,{...value,jobIds:['b','a']}),false)
  assert.equal(workChanged(value,{...value,jobIds:['b','a']},true),true)
  assert.equal(workChanged(value,{...value,jobIds:[]}),true)
  assert.equal(workChanged(value,{...value,kind:'PJ'}),true)
  assert.equal(workChanged(value,{...value,start:'2026-01-02'}),true)
})
test('civil dates are displayed without timezone conversion',()=>{
  assert.equal(formatDate('2026-12-21'),'21/12/2026')
  assert.equal(formatDate('2026-02-30'),'—')
})

test('suspension not advertised cannot be sent',()=>{
  const v=lifecycleView(work('active',{suspendAccessAvailable:false}));
  const d={status:'vacation',start:'2026-12-21',expectedReturn:'2026-12-25',suspendAccess:true};
  assert.throws(()=>lifecycleCommand('startAbsence',d,v));
  assert.equal(lifecycleCommand('startAbsence',{...d,suspendAccess:false},v).suspendAccess,false);
});

// EN: Display only a known, server-supplied blocker; never infer authority.
// PT: Exibir somente bloqueio conhecido vindo do servidor; nunca inferir autorização.
test('termination blocker is sanitized and does not enable actions',()=>{
  const blocked=lifecycleView(work('active',{terminationBlock:'pendingProviders',actions:{terminate:false}}));
  assert.equal(blocked.terminationBlock,'pendingProviders');assert.equal(blocked.actions.includes('terminate'),false);
  assert.equal(lifecycleView(work('active',{terminationBlock:'private message'})).terminationBlock,undefined);
});
