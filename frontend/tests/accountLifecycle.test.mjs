/* ERP COMPANY — FOODMANAGER
 * @file tests/accountLifecycle.test.mjs
 * @module People
 * @layer Tests
 * @description EN: Account lifecycle contract / PT: Contrato do ciclo de vida da conta
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-19
 * @lastModified 2026-12-19
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.0.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-19 | 1.0.0 | ERP Company | TEST | Technical password reset only / Redefinição exclusiva do técnico
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { validAccountAction, canAccountAction, manageAccount, accountState } from '../src/features/people/model.js'

const status={linked:true,account:{manageable:true,active:true,member:true,actions:{
  suspend:true,reactivate:false,resetPassword:true,revokeSessions:true,terminate:true,
}}}

test('30.4.2 • nenhum reset comercial mesmo com resposta de API antiga',async t=>{
  assert.equal(validAccountAction('resetPassword'),false)
  assert.equal(canAccountAction(status,'resetPassword'),false)
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>assert.fail('Requisição indevida'))
  await assert.rejects(manageAccount('fixture','resetPassword'),{status:422})
  assert.equal(fetchMock.mock.callCount(),0)
})
test('30.4.2 • quatro operações de gestão dependem de autorização explícita',()=>{
  for(const action of ['suspend','reactivate','revokeSessions','terminate']) {
    assert.equal(validAccountAction(action),true)
    assert.equal(canAccountAction(status,action),status.account.actions[action])
    assert.equal(canAccountAction({...status,account:{...status.account,manageable:false}},action),false)
  }
})
test('30.4.2 • solicitação de gestão não envia dados de credenciais ou escopo',async t=>{
  const calls=[]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,body:JSON.parse(options.body),cache:options.cache})
    return new Response(JSON.stringify({data:{active:false,member:true}}),{status:200})
  })
  await manageAccount('fixture','suspend')
  assert.deepEqual(calls,[{url:'/api/v1/people/account/manage',body:{id:'fixture',action:'suspend'},cache:'no-store'}])
})
test('30.4.2 • senha pendente continua visível sem conceder operação de redefinição',()=>{
  const pending={...status,account:{...status.account,requiresReset:true}}
  assert.equal(accountState(pending).key,'reset')
  assert.equal(canAccountAction(pending,'resetPassword'),false)
})
