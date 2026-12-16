/* ERP COMPANY — FOODMANAGER
 * @file tests/category-session.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for in-memory categories.
 *              PT: Testes de categorias em memória.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultCategories, getRootCategories, getSubcategories } from '../src/features/financial/data/categoryCatalog.js'
import { createCategorySession, validateCategoryDraft } from '../src/features/financial/data/categorySession.js'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { newLaunchDraft } from '../src/features/financial/data/launchValidation.js'
import { getFinancialLaunchesDemo, summarizeLaunches, getCategoryBreakdown } from '../src/features/financial/data/financialLaunchesDemo.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'
import { categoriesForFilter, filterLaunchRows } from '../src/features/financial/data/launchFilters.js'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'

const root = (patch = {}) => ({ label: 'Embalagens', type: 'expense', parentId: '', ...patch })
const draft = (patch = {}) => ({ ...newLaunchDraft(), type: 'expense', description: 'Compra teste', amount: '25,75', accountId: 'bank', paymentMethod: 'Pix', category: 'Embalagens', ...patch })
function setup() {
  const catalog = createCategorySession()
  const parent = catalog.add(root()).category
  const child = catalog.add(root({ label: 'Sacolas', parentId: parent.id })).category
  const launches = createLaunchSession(() => [], catalog.getSnapshot)
  return { catalog, parent, child, launches }
}

test('sete categorias originais têm IDs únicos e permanecem imutáveis', () => {
  assert.equal(defaultCategories.length, 7)
  assert.equal(new Set(defaultCategories.map(({ id }) => id)).size, 7)
  assert.ok(Object.isFrozen(defaultCategories) && defaultCategories.every(Object.isFrozen))
  assert.equal(getRootCategories('income').length, 3)
  assert.equal(getRootCategories('expense').length, 4)
})
test('linhas demonstrativas possuem categoria principal válida e não inventam subcategoria', () => {
  for (const row of getFinancialLaunchesDemo()) {
    assert.ok(defaultCategories.some((c) => c.id === row.categoryId && c.type === row.type && c.label === row.category))
    assert.equal(row.subcategoryId, null)
  }
})
test('nomes vazios, longos, reservados e tipos inválidos são rejeitados', () => {
  for (const label of ['', '  ', 'a'.repeat(81), 'ALL']) assert.ok(validateCategoryDraft(root({ label })).errors.label)
  assert.ok(validateCategoryDraft(root({ type: 'transfer' })).errors.type)
})
test('nomes principais duplicados são rejeitados, independentemente do tipo e acentos', () => {
  assert.ok(validateCategoryDraft(root({ label: '  BALCAO ', type: 'expense' })).errors.label)
  const { catalog } = setup()
  assert.ok(catalog.add(root({ label: 'embalagens' })).errors.label)
})
test('subcategorias só aceitam pais existentes, principais e do mesmo tipo', () => {
  const { catalog, child, parent } = setup()
  for (const parentId of ['unknown', child.id]) assert.ok(catalog.add(root({ parentId })).errors.parentId)
  assert.ok(catalog.add(root({ parentId: parent.id, type: 'income' })).errors.parentId)
})
test('duplicidade de subcategoria é restrita à mesma categoria principal', () => {
  const { catalog, parent } = setup()
  assert.ok(catalog.add(root({ label: ' SACÓLAS ', parentId: parent.id })).errors.label)
  assert.ok(catalog.add(root({ label: 'Sacolas', parentId: 'expense-outras' })).category)
})
test('catálogo retorna novas classificações sem modificar a base', () => {
  const { catalog, parent, child } = setup()
  assert.ok(getRootCategories('expense', catalog.getSnapshot()).includes(parent))
  assert.deepEqual(getSubcategories(parent.id, catalog.getSnapshot()), [child])
  assert.equal(getRootCategories('expense').length, 4)
  assert.deepEqual(getSubcategories(parent.id), [])
})
test('sessão notifica apenas cadastros válidos, com IDs únicos e snapshots imutáveis', () => {
  const s = createCategorySession(); let calls = 0; const unsubscribe = s.subscribe(() => calls++)
  const empty = s.getSnapshot(); assert.equal(s.add(root({ label: '' })).category, null); assert.equal(s.getSnapshot(), empty)
  const a = s.add(root()).category; const previous = s.getSnapshot(); const b = s.add(root({ label: 'Serviços' })).category
  unsubscribe(); s.add(root({ label: 'Outros testes' }))
  assert.notEqual(a.id,b.id); assert.equal(calls,2); assert.equal(previous.length,1); assert.ok(Object.isFrozen(previous) && Object.isFrozen(a)); assert.equal(createCategorySession().getSnapshot().length,0)
})
test('lançamento aceita nova categoria com subcategoria e preserva nomes e IDs', () => {
  const { launches, parent, child } = setup()
  const row = launches.add(draft({ subcategoryId: child.id })).row
  assert.equal(row.categoryId,parent.id); assert.equal(row.category,parent.label); assert.equal(row.subcategoryId,child.id); assert.equal(row.subcategory,child.label); assert.equal(row.amount,2575)
})
test('subcategoria é opcional e não cria classificação fictícia', () => {
  const { launches } = setup(); const row = launches.add(draft()).row
  assert.equal(row.subcategoryId,null); assert.equal(row.subcategory,null)
})
test('lançamento bloqueia categoria de outro tipo, subcategoria usada como raiz e pai incompatível', () => {
  const { launches, child } = setup()
  assert.ok(launches.add(draft({ type:'income' })).errors.category)
  assert.ok(launches.add(draft({ category:'Sacolas' })).errors.category)
  assert.ok(launches.add(draft({ category:'Ingredientes', subcategoryId:child.id })).errors.subcategoryId)
  assert.ok(launches.add(draft({ subcategoryId:'unknown' })).errors.subcategoryId)
  assert.equal(launches.getSnapshot().length,0)
})
test('filtros incluem novas categorias e pesquisam subcategoria sem acentos', () => {
  const { catalog, launches, child } = setup()
  const row = launches.add(draft({ subcategoryId:child.id })).row; launches.add(draft())
  const rows = getFinancialLaunchesDemo({ extraRows:launches.getSnapshot() })
  assert.ok(categoriesForFilter('expense',catalog.getSnapshot()).includes('Embalagens'))
  assert.ok(!categoriesForFilter('income',catalog.getSnapshot()).includes('Embalagens'))
  assert.deepEqual(filterLaunchRows(rows,{category:'Embalagens',subcategoryId:child.id,query:'SÁCOLAS'}).map(({id})=>id),[row.id])
})
for (const period of [7,30]) {
  test(`${period} dias: nova categoria concilia gráficos, caixa e listagem sem somar subcategoria duas vezes`, () => {
    const { launches, child, parent } = setup()
    launches.add(draft({subcategoryId:child.id})); launches.add(draft({status:'pending',amount:'10'}))
    const extraRows = launches.getSnapshot(); const base = getFinancialOverviewDemo(period); const view = getFinancialOverviewDemo(period,'all',extraRows)
    const totals = summarizeLaunches(getFinancialLaunchesDemo({period,extraRows})); const home = getDashboardDemo(period,extraRows)
    assert.equal(view.paid,base.paid+2575); assert.equal(view.payable,base.payable+1000)
    assert.equal(view.balance,base.balance-2575); assert.equal(view.paid,totals.paid); assert.equal(view.paid,home.paid)
    assert.deepEqual(view.expenseCategories.find(({label})=>label===parent.label),{label:parent.label,color:parent.color,amount:2575})
    assert.equal(view.expenseCategories.reduce((s,x)=>s+x.amount,0),view.paid)
    assert.ok(!view.expenseCategories.some(({label})=>label===child.label))
  })
}
test('nova categoria de receita entra no donut, sem incluir valores em aberto', () => {
  const { catalog, launches } = setup(); catalog.add(root({type:'income',label:'Eventos'}))
  launches.add(draft({type:'income',category:'Eventos'})); launches.add(draft({type:'income',category:'Eventos',status:'pending'}))
  const rows = getFinancialLaunchesDemo({extraRows:launches.getSnapshot()}); const result = getCategoryBreakdown(rows,'income')
  assert.equal(result.find(({label})=>label==='Eventos').amount,2575)
  assert.equal(result.reduce((s,x)=>s+x.amount,0),summarizeLaunches(rows).received)
})
