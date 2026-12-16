/* ERP COMPANY — FOODMANAGER
 * @file tests/financial-launches-demo.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for sample entries.
 *              PT: Testes de lançamentos demonstrativos.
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
import { demoAccounts, getFinancialLaunchesDemo, getCategoryBreakdown, summarizeLaunches, paginateLaunches, snapshotDate } from '../src/features/financial/data/financialLaunchesDemo.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'

const rows = getFinancialLaunchesDemo()
test('lançamentos possuem IDs únicos e valores positivos em centavos inteiros', () => {
  assert.equal(new Set(rows.map(({ id }) => id)).size, rows.length)
  assert.ok(rows.every(({ amount }) => Number.isSafeInteger(amount) && amount > 0))
})
test('registros são ordenados por data decrescente e não ultrapassam a data de referência', () => {
  assert.ok(rows.every((row, index) => row.date <= snapshotDate && (!index || rows[index - 1].date >= row.date)))
})
test('status em aberto e vencido correspondem às datas e não têm liquidação', () => {
  for (const row of rows) {
    if (row.status === 'settled') assert.equal(row.settledDate, row.date)
    else {
      assert.equal(row.settledDate, null)
      assert.equal(row.status === 'overdue', row.dueDate < snapshotDate)
    }
  }
})
test('filtrar por tipo mantém apenas receitas ou despesas', () => {
  for (const type of ['income', 'expense']) assert.ok(getFinancialLaunchesDemo({ type }).every((row) => row.type === type))
  assert.equal(getFinancialLaunchesDemo({type: 'income'}).length + getFinancialLaunchesDemo({type: 'expense'}).length, rows.length)
})
test('filtro de sete dias contém registros estáveis da listagem de trinta dias', () => {
  const short = getFinancialLaunchesDemo({ period: 7 })
  assert.ok(short.length < rows.length)
  assert.deepEqual(short, rows.filter((row) => row.date >= '2026-11-24'))
})
test('alterar uma linha retornada não modifica a base demonstrativa', () => {
  const copy = getFinancialLaunchesDemo()
  copy[0].amount = 0
  assert.ok(getFinancialLaunchesDemo()[0].amount > 0)
})
for (const period of [7, 30]) {
  for (const accountId of ['all', ...demoAccounts.map(({ id }) => id)]) {
    test(`listagem concilia com dashboard: ${period} dias / ${accountId}`, () => {
      const filtered = getFinancialLaunchesDemo({ period, accountId })
      const totals = summarizeLaunches(filtered)
      const overview = getFinancialOverviewDemo(period, accountId)
      if (accountId !== 'all') assert.ok(filtered.every((row) => row.accountId === accountId))
      for (const key of ['received', 'paid', 'payable', 'receivable', 'result']) assert.equal(totals[key], overview[key])
      assert.deepEqual(getCategoryBreakdown(filtered, 'income'), overview.incomeCategories)
      assert.deepEqual(getCategoryBreakdown(filtered, 'expense'), overview.expenseCategories)
    })
  }
}
test('obrigações em aberto não integram o resultado de caixa', () => {
  const open = rows.filter(({ status }) => status !== 'settled')
  const totals = summarizeLaunches(open)
  assert.equal(totals.received, 0)
  assert.equal(totals.paid, 0)
  assert.equal(totals.result, 0)
  assert.ok(totals.payable > 0 && totals.receivable > 0)
})
test('paginação percorre todos os registros sem duplicidade ou perda', () => {
  const first = paginateLaunches(rows)
  const combined = Array.from({ length: first.pageCount }, (_, index) => paginateLaunches(rows, index + 1).rows).flat()
  assert.deepEqual(combined, rows)
  assert.equal(first.first, 1)
  assert.equal(first.last, 10)
})
test('paginação limita páginas fora do intervalo e trata lista vazia', () => {
  assert.equal(paginateLaunches(rows, -2).page, 1)
  const last = paginateLaunches(rows, 9999)
  assert.equal(last.page, last.pageCount)
  assert.equal(last.last, rows.length)
  assert.deepEqual(paginateLaunches([]), { rows: [], page: 1, pageCount: 1, first: 0, last: 0 })
})
test('filtros e paginação inválidos são rejeitados', () => {
  assert.throws(() => getFinancialLaunchesDemo({ period: 90 }), RangeError)
  assert.throws(() => getFinancialLaunchesDemo({ accountId: 'unknown' }), RangeError)
  assert.throws(() => getFinancialLaunchesDemo({ type: 'transfer' }), RangeError)
  assert.throws(() => paginateLaunches(rows, 1, 0), RangeError)
  assert.throws(() => paginateLaunches(rows, 1.5), RangeError)
})
