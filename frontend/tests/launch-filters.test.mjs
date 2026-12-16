/* ERP COMPANY — FOODMANAGER
 * @file tests/launch-filters.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for entry filters.
 *              PT: Testes de filtros de lançamentos.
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
import { categoriesForFilter, filterLaunchRows, newLaunchFilters, normalizeSearch } from '../src/features/financial/data/launchFilters.js'
import { getFinancialLaunchesDemo, summarizeLaunches, paginateLaunches } from '../src/features/financial/data/financialLaunchesDemo.js'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { getPagination, paginateRows, PAGE_SIZE_OPTIONS } from '../src/utils/pagination.js'

const rows = getFinancialLaunchesDemo()
test('pesquisa ignora acentos, maiúsculas e espaços nas extremidades', () => {
  assert.equal(normalizeSearch('  BALCÃO '), 'balcao')
  assert.deepEqual(filterLaunchRows(rows, { query: 'balcao' }), filterLaunchRows(rows, { query: 'BALCÃO' }))
  assert.ok(filterLaunchRows(rows, { query: 'balcao' }).length > 0)
})
test('pesquisa combina palavras em campos diferentes', () => {
  const result = filterLaunchRows(rows, { query: 'balcao bancaria' })
  assert.ok(result.length > 0)
  assert.ok(result.every((row) => row.category === 'Balcão' && row.accountId === 'bank'))
})
test('pesquisa vazia e filtros padrão preservam a listagem', () => {
  assert.deepEqual(filterLaunchRows(rows, { query: '  ' }), rows)
  assert.deepEqual(filterLaunchRows(rows, newLaunchFilters()), rows)
})
test('pesquisa sem correspondência retorna lista vazia', () => {
  assert.deepEqual(filterLaunchRows(rows, { query: 'sem-correspondencia-xyz' }), [])
})
test('filtros de status distinguem liquidado, vencido e em aberto', () => {
  for (const status of ['settled', 'pending', 'overdue']) {
    const result = filterLaunchRows(rows, { status })
    assert.ok(result.length > 0)
    assert.ok(result.every((row) => row.status === status))
  }
})
test('categoria, origem e status combinam com período, tipo e conta', () => {
  const base = getFinancialLaunchesDemo({ period: 7, type: 'expense', accountId: 'bank' })
  const result = filterLaunchRows(base, { category: 'Ingredientes', status: 'settled', origin: 'Resumo diário fictício' })
  assert.ok(result.length > 0)
  assert.ok(result.every((row) => row.category === 'Ingredientes' && row.type === 'expense' && row.accountId === 'bank' && row.date >= '2026-11-24' && row.status === 'settled' && row.origin === 'Resumo diário fictício'))
})
test('categorias são compatíveis com o tipo selecionado', () => {
  assert.deepEqual(categoriesForFilter('income'), ['Balcão', 'Delivery', 'Retirada'])
  assert.ok(categoriesForFilter('expense').includes('Ingredientes'))
  assert.equal(categoriesForFilter().length, 7)
  assert.ok(!categoriesForFilter('expense').includes('Balcão'))
})
test('ordena data em ambas as direções', () => {
  for (const sort of ['date-asc', 'date-desc']) {
    const result = filterLaunchRows(rows, { sort })
    assert.ok(result.every((row, index) => !index || (sort === 'date-asc' ? result[index - 1].date <= row.date : result[index - 1].date >= row.date)))
  }
})
test('ordena valores em centavos, sem confundir sinal de despesa', () => {
  for (const sort of ['amount-asc', 'amount-desc']) {
    const result = filterLaunchRows(rows, { sort })
    assert.ok(result.every((row, index) => !index || (sort === 'amount-asc' ? result[index - 1].amount <= row.amount : result[index - 1].amount >= row.amount)))
  }
})
test('ordena vencimento e descrição', () => {
  const due = filterLaunchRows(rows, { sort: 'due-asc' })
  assert.ok(due.every((row, index) => !index || due[index - 1].dueDate <= row.dueDate))
  const desc = filterLaunchRows(rows, { sort: 'description-asc' })
  assert.ok(desc.every((row, index) => !index || desc[index - 1].description.localeCompare(row.description, 'pt-BR', { sensitivity: 'base' }) <= 0))
})
test('ordenação não modifica a lista original, é determinística e preserva totais', () => {
  const original = [...rows]
  const sorted = filterLaunchRows(rows, { sort: 'amount-desc' })
  assert.deepEqual(rows, original)
  assert.deepEqual(sorted, filterLaunchRows(rows, { sort: 'amount-desc' }))
  assert.deepEqual(summarizeLaunches(sorted), summarizeLaunches(rows))
  assert.throws(() => filterLaunchRows(rows, { sort: 'invalid' }), RangeError)
})
test('indicadores consideram todos os registros filtrados, não somente a página', () => {
  const filtered = filterLaunchRows(rows, { status: 'settled', category: 'Ingredientes' })
  const page = paginateRows(filtered, 1, 10)
  assert.equal(summarizeLaunches(filtered).count, filtered.length)
  assert.ok(summarizeLaunches(filtered).paid > summarizeLaunches(page.rows).paid)
  assert.equal(summarizeLaunches(filtered).received, 0)
})
test('paginação global funciona com os quatro tamanhos sem perder registros', () => {
  for (const size of PAGE_SIZE_OPTIONS) {
    const { pageCount } = getPagination(rows.length, 1, size)
    const combined = Array.from({ length: pageCount }, (_, index) => paginateRows(rows, index + 1, size).rows).flat()
    assert.deepEqual(combined, rows)
    assert.deepEqual(paginateRows(rows, 1, size), paginateLaunches(rows, 1, size))
  }
})
test('paginação limita páginas e lida com resultados vazios', () => {
  assert.deepEqual(getPagination(0, 7, 25), { page: 1, pageCount: 1, first: 0, last: 0 })
  assert.deepEqual(getPagination(26, 99, 25), { page: 2, pageCount: 2, first: 26, last: 26 })
  assert.deepEqual(getPagination(26, -3, 25), { page: 1, pageCount: 2, first: 1, last: 25 })
})
test('paginação rejeita entradas inválidas', () => {
  for (const params of [[-1, 1, 10], [1, 1.5, 10], [1, 1, 0], [1, 1, Infinity], [NaN, 1, 10]]) assert.throws(() => getPagination(...params), RangeError)
})
test('novo lançamento manual pode ser localizado na pesquisa e na página correta', () => {
  const session = createLaunchSession()
  const { row } = session.add({ type: 'income', description: 'Venda especial', amount: '42,30', date: '2026-11-30', dueDate: '2026-11-30', category: 'Balcão', accountId: 'bank', paymentMethod: 'Pix', status: 'settled', notes: 'Comanda teste' })
  assert.ok(row)
  const all = filterLaunchRows(getFinancialLaunchesDemo({ extraRows: session.getSnapshot() }))
  assert.deepEqual(filterLaunchRows(all, { query: 'venda especial comanda', origin: row.origin }).map((entry) => entry.id), [row.id])
  for (const size of PAGE_SIZE_OPTIONS) {
    const index = all.findIndex((entry) => entry.id === row.id)
    assert.ok(paginateRows(all, Math.floor(index / size) + 1, size).rows.some((entry) => entry.id === row.id))
  }
})
