/* ERP COMPANY — FOODMANAGER
 * @file frontend/tests/profileNavigation.test.mjs
 * @module People
 * @layer Test
 * @description EN: Profile navigation and job permission presentation / PT: Navegação de perfil e apresentação de permissões por função
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-19
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.1.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 1.0.0 | ERP Company | TEST | Profile rules / Regras do perfil
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { profileTabs, visibleProfileTabs, combinedPermissions, jobPermissions, pageOf, directory } from '../src/features/people/model.js'

const person={id:'p1',shared:false}
const access={read:true,full:true,link:true,manageAccount:true}
const choices=[{key:'staff.create',label:'Cadastrar pessoa'},{key:'sales.total',label:'Consultar faturamento'}]
const catalog={jobOptions:{choices},entries:[
  {id:'primary',type:'job_function',active:true,actions:['staff.create']},
  {id:'additional',type:'job_function',active:true,actions:['sales.total']},
  {id:'empty',type:'job_function',active:true,actions:[]},
  {id:'inactive',type:'job_function',active:false,actions:['staff.create']},
]}

test('30.4.3 • Acesso conserva a rota e as abas existentes',()=>{
  assert.equal(profileTabs.conta,'Acesso')
  assert.deepEqual(Object.keys(profileTabs),['resumo','dados','profissional','conta'])
  assert.deepEqual(visibleProfileTabs({access},person),Object.entries(profileTabs))
})
test('30.4.3 • a aba Acesso depende das quatro autorizações e do cadastro local',()=>{
  for (const key of Object.keys(access)) {
    for (const invalid of [false,undefined,'true',1]) {
      assert.equal(visibleProfileTabs({access:{...access,[key]:invalid}},person).some(([id])=>id==='conta'),false)
    }
  }
  assert.equal(visibleProfileTabs({access},{...person,shared:true}).some(([id])=>id==='conta'),false)
  assert.equal(visibleProfileTabs(null,null).length,3)
})
test('30.4.3 • ações configuradas por função',()=>{
  const original=structuredClone(catalog)
  assert.deepEqual(jobPermissions(catalog,'primary'),[choices[0]])
  assert.deepEqual(catalog,original)
  assert.deepEqual(jobPermissions(catalog,'empty'),[])
})
test('30.4.3 • catálogo inacessível, função ausente ou inativa não vira lista vazia',()=>{
  for (const id of [null,'','unknown','inactive']) assert.equal(jobPermissions(catalog,id),null)
  assert.equal(jobPermissions(null,'primary'),null)
  assert.equal(jobPermissions({...catalog,jobOptions:null},'primary'),null)
  assert.equal(jobPermissions({...catalog,entries:[{id:'primary',type:'job_function',active:true}]},'primary'),null)
})
test('30.4.3 • ações desconhecidas, duplicadas ou de outro tipo não são apresentadas',()=>{
  for (const entry of [{actions:['unknown']},{actions:['staff.create','staff.create']},{type:'income_category'}]) {
    const invalid={...catalog,entries:[{...catalog.entries[0],...entry}]}
    assert.equal(jobPermissions(invalid,'primary'),null)
  }
})
test('30.4.3 • navegação usa a lista filtrada completa, não somente a página',()=>{
  const rows=[{id:'p1',name:'Ana',active:true,code:1,phone:'1',jobIds:['primary']},
    {id:'p2',name:'Bia',active:true,code:2,phone:'2',jobIds:['primary']},
    {id:'p3',name:'Caio',active:true,code:3,phone:'3',jobIds:['additional']}]
  const result=pageOf(rows,{...directory.state,job:'primary',size:1,page:0})
  assert.deepEqual(result.all.map(p=>p.id),['p1','p2'])
  assert.deepEqual(result.rows.map(p=>p.id),['p1'])
})

test('30.5 • mostrar a ação uma vez com todas as origens e recalcular remoção',()=>{
  const data={...catalog,entries:catalog.entries.map((job,index)=>({
    ...job,name:['Caixa','Atendente'][index],actions:index===1?['staff.create','sales.total']:job.actions
  }))}
  const result=combinedPermissions(data,['primary','additional'])
  assert.equal(result.length,2)
  assert.deepEqual(result[0].sources,['Caixa','Atendente'])
  assert.deepEqual(combinedPermissions(data,['primary']).map(item=>item.key),['staff.create'])
  assert.deepEqual(combinedPermissions(data,[]),[])
  assert.equal(combinedPermissions(data,['primary','inactive']),null)
})
