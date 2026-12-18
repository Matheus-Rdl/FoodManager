/* ERP COMPANY — FOODMANAGER
 * @file tests/parameters.test.mjs
 * @module Parameters
 * @layer Tests
 * @description EN: Parameter center / PT: Central de parâmetros
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { filterFunctions,readVersions,readParameters,saveParameter,failureMessage } from '../src/features/settings/services/parameters.js'

const rows = [
  {name:'Recepção',active:true,value:'attendant'},
  {name:'Copa',active:false,value:'production'},
  {name:'Balcão',active:true,value:''},
]
test('30.3.2 • pesquisa com acentos, nomes e perfis sem alterar a origem',()=>{
  assert.deepEqual(filterFunctions(rows,' balcao ','active'),[rows[2]])
  assert.deepEqual(filterFunctions(rows,'atend','active'),[rows[0]])
  assert.deepEqual(filterFunctions(rows,'producao','active'),[])
  assert.deepEqual(filterFunctions(rows,'','inactive'),[rows[1]])
  assert.deepEqual(filterFunctions(rows,'','all'),[rows[2],rows[1],rows[0]])
  assert.equal(rows[0].name,'Recepção')
})
test('30.3.2 • API usa sessão e envia somente a revisão, a chave, a função e o valor',async t=>{
  const key='people.suggestedProfile'
  const call=t.mock.method(globalThis,'fetch',async()=>Response.json({data:{definition:{key},revision:7,unit:'private'}}))
  const data=await readParameters()
  await saveParameter(data,'job','')
  await readVersions(key,'job',20)
  const [get,post,history]=call.mock.calls.map(row=>row.arguments)
  assert.equal(get[0],'/api/v1/parameters')
  assert.equal(get[1].credentials,'same-origin')
  assert.equal(get[1].cache,'no-store')
  assert.equal(post[1].method,'POST')
  assert.deepEqual(JSON.parse(post[1].body),{id:'job',key,revision:7,value:''})
  assert.equal(history[0],'/api/v1/parameters/history')
  assert.deepEqual(JSON.parse(history[1].body),{id:'job',key,before:20})
})
test('30.3.2 • conflito, acesso restrito e falha de rede têm avisos distintos',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:409}))
  await assert.rejects(readParameters(),{status:409})
  assert.match(failureMessage({status:409}),/recarregue/)
  assert.match(failureMessage({status:403}),/permissão/)
  assert.match(failureMessage({status:401}),/Sessão/)
  assert.match(failureMessage(new Error()),/conexão/)
})
