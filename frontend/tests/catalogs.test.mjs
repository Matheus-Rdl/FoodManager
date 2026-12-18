/* ERP COMPANY — FOODMANAGER
 * @file tests/catalogs.test.mjs
 * @module Catalogs
 * @layer Tests
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { draftFor, visibleRows, financialOptions } from '../src/features/settings/services/catalogs.js'

const root = { ...draftFor('income_category', [], null, 'Balcão'), id:'a', type:'income_category', color:'#121212' }
const child = { ...draftFor(root.type, [root], null, 'Retirada',root.id), type:root.type, id:'b' }

test('Subcategoria herda cor e mantém sequência própria', () => {
  assert.equal(child.color,root.color)
  assert.equal(child.position,1)
  assert.equal(draftFor(root.type,[root,child],null,'Outra','a').position,2)
  assert.deepEqual(visibleRows([child,root],'','active',''),[root,child])
  assert.deepEqual(visibleRows([child,root],' BALCAO ','all',''),[root])
})

test('Função aceita filtro de setor e não envia sugestões antigas', () => {
  const job = {...draftFor('job_function',[],null,'Chefe'),sector:'Produção',active:false,id:'j'}
  assert.equal(Object.hasOwn(job,'profile'),false)
  assert.equal(Object.hasOwn(draftFor('job_function',[],{...job,profile:'production'}),'profile'),false)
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

import { paymentRows, paymentDraft, describe, channels, compatibleChannels } from '../src/features/settings/services/payments.js'

test('29.2 • quatro meios distintos sem ativação implícita',()=>{
  assert.deepEqual(paymentRows([]).map(r=>r.method),['cash','pix','credit','debit'])
  assert.ok(paymentRows([]).every(r=>!r.active && !r.id))
  const row={...paymentDraft(null,'pix'),position:20,id:'a',changedBy:'test'}
  assert.equal(paymentRows([row]).at(-1).id,'a')
  assert.deepEqual(paymentDraft(row,'pix'),{method:'pix',name:'Pix',active:true,position:20,channels:Object.keys(channels)})
  assert.equal(describe(['takeaway','delivery'],channels),'Viagem · Delivery')
})
test('29.2 • edição de equipamento não envia auditoria ou campos internos',()=>{
  const draft=paymentDraft()
  assert.deepEqual(paymentDraft({...draft,id:'a',changedAt:100,codes:['old']}),draft)
  assert.deepEqual(draft.accepted,['credit','debit'])
  assert.deepEqual(draft.uses,['counter'])
})

test('29.2 • cruzar meios ativos, modalidades e uso físico do terminal',()=>{
  const available=[{channel:'delivery',methods:['credit']},{channel:'takeaway',methods:['cash']},
    {channel:'dineIn',methods:['debit']}]
  const row=paymentDraft()
  assert.deepEqual(compatibleChannels(row,available),['dineIn'])
  assert.deepEqual(compatibleChannels({...row,uses:['delivery']},available),['delivery'])
  assert.deepEqual(compatibleChannels({...row,active:false},available),[])
})
