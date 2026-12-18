/* ERP COMPANY — FOODMANAGER
 * @file tests/catalogs.test.mjs
 * @module Catalogs
 * @layer Tests
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { draftFor, visibleRows, financialOptions, profiles } from '../src/features/settings/services/catalogs.js'

const root = { ...draftFor('income_category', [], null, 'Balcão'), id:'a', type:'income_category', color:'#121212' }
const child = { ...draftFor(root.type, [root], null, 'Retirada',root.id), type:root.type, id:'b' }

test('Subcategoria herda cor e mantém sequência própria', () => {
  assert.equal(child.color,root.color)
  assert.equal(child.position,1)
  assert.equal(draftFor(root.type,[root,child],null,'Outra','a').position,2)
  assert.deepEqual(visibleRows([child,root],'','active',''),[root,child])
  assert.deepEqual(visibleRows([child,root],' BALCAO ','all',''),[root])
})

test('Função aceita filtro de setor e não oferece perfil privilegiado', () => {
  const job = {...draftFor('job_function',[],null,'Chefe'),sector:'Produção',active:false,id:'j'}
  assert.equal(job.profile,'')
  assert.deepEqual(Object.keys(profiles).sort(),['','attendant','courier','production','reception'])
  assert.deepEqual(visibleRows([job],'CHE','inactive','producao'),[job])
  assert.deepEqual(visibleRows([job],'','active',''),[])
})

test('Lançamento usa somente categorias financeiras ativas e preserva o vínculo após renomear', () => {
  const entries = [root,child,{...root,id:'c',type:'purchase_category'},{...root,id:'d',active:false}]
  const before = financialOptions(entries)
  const after = financialOptions([{...root,name:'Loja'},child])
  assert.equal(before.length,2)
  assert.equal(before.find(e=>e.id==='a').label,'Balcão')
  assert.equal(after.find(e=>e.id==='a').label,'Loja')
  assert.equal(after.find(e=>e.id==='b').parentId,'a')
})
