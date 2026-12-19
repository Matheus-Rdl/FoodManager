/* ERP COMPANY — FOODMANAGER
 * @file frontend/tests/profileNavigation.test.mjs
 * @module People
 * @layer Test
 * @description EN: Profile navigation and job permission presentation / PT: Navegação de perfil e apresentação de permissões por função
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-19
 * @lastModified 2026-12-19
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-19 | 1.0.0 | ERP Company | TEST | Profile rules / Regras do perfil
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { profileTabs, visibleProfileTabs, primaryJobPermissions, pageOf, directory } from '../src/features/people/model.js'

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
test('30.4.3 • somente ações configuradas na função principal são exibidas',()=>{
  const original=structuredClone(catalog)
  assert.deepEqual(primaryJobPermissions(catalog,'primary'),[choices[0]])
  assert.deepEqual(catalog,original)
  assert.deepEqual(primaryJobPermissions(catalog,'empty'),[])
})
test('30.4.3 • catálogo inacessível, função ausente ou inativa não vira lista vazia',()=>{
  for (const id of [null,'','unknown','inactive']) assert.equal(primaryJobPermissions(catalog,id),null)
  assert.equal(primaryJobPermissions(null,'primary'),null)
  assert.equal(primaryJobPermissions({...catalog,jobOptions:null},'primary'),null)
  assert.equal(primaryJobPermissions({...catalog,entries:[{id:'primary',type:'job_function',active:true}]},'primary'),null)
})
test('30.4.3 • ações desconhecidas, duplicadas ou de outro tipo não são apresentadas',()=>{
  for (const entry of [{actions:['unknown']},{actions:['staff.create','staff.create']},{type:'income_category'}]) {
    const invalid={...catalog,entries:[{...catalog.entries[0],...entry}]}
    assert.equal(primaryJobPermissions(invalid,'primary'),null)
  }
})
test('30.4.3 • navegação usa a lista filtrada completa, não somente a página',()=>{
  const rows=[{id:'p1',name:'Ana',active:true,code:1,phone:'1',primary:'primary'},
    {id:'p2',name:'Bia',active:true,code:2,phone:'2',primary:'primary'},
    {id:'p3',name:'Caio',active:true,code:3,phone:'3',primary:'additional'}]
  const result=pageOf(rows,{...directory.state,job:'primary',size:1,page:0})
  assert.deepEqual(result.all.map(p=>p.id),['p1','p2'])
  assert.deepEqual(result.rows.map(p=>p.id),['p1'])
})
