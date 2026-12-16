/* ERP COMPANY — FOODMANAGER
 * @file tests/financial-overview-demo.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for sample financial overview.
 *              PT: Testes de visão geral financeira demonstrativa.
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
import { getFinancialOverviewDemo, demoAccounts } from '../src/features/financial/data/financialOverviewDemo.js'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)
for (const period of [7, 30]) {
  test(`${period} dias: financeiro coincide com a visão geral`, () => {
    const result = getFinancialOverviewDemo(period)
    const home = getDashboardDemo(period)
    for (const field of ['received', 'paid', 'result', 'rangeLabel']) assert.equal(result[field], home[field])
  })
  test(`${period} dias: soma das contas coincide com consolidado`, () => {
    const total = getFinancialOverviewDemo(period)
    const parts = demoAccounts.map(({ id }) => getFinancialOverviewDemo(period, id))
    for (const field of ['received', 'paid', 'result', 'opening', 'balance', 'payable', 'receivable']) assert.equal(sum(parts, field), total[field])
  })
  for (const account of ['all', ...demoAccounts.map(({ id }) => id)]) {
    test(`${period} dias / ${account}: gráficos e saldo conciliados em centavos`, () => {
      const result = getFinancialOverviewDemo(period, account)
      assert.equal(sum(result.bars, 'received'), result.received)
      assert.equal(sum(result.bars, 'paid'), result.paid)
      assert.equal(sum(result.incomeCategories, 'amount'), result.received)
      assert.equal(sum(result.expenseCategories, 'amount'), result.paid)
      assert.equal(result.received - result.paid, result.result)
      assert.equal(result.opening + result.result, result.balance)
      assert.equal(sum(result.accounts, 'balance'), result.balance)
      for (const field of ['received', 'paid', 'result', 'opening', 'balance', 'payable', 'receivable']) assert.ok(Number.isSafeInteger(result[field]))
      assert.equal(result.accounts.length, account === 'all' ? demoAccounts.length : 1)
    })
  }
}
for (const account of ['all', ...demoAccounts.map(({ id }) => id)]) {
  test(`${account}: saldo final e obrigações independem do período com a mesma data final`, () => {
    const short = getFinancialOverviewDemo(7, account)
    const long = getFinancialOverviewDemo(30, account)
    for (const field of ['balance', 'payable', 'receivable', 'snapshotLabel']) assert.equal(short[field], long[field])
    assert.notEqual(short.opening, long.opening)
  })
}
test('período inválido não produz indicadores', () => assert.throws(() => getFinancialOverviewDemo(90), RangeError))
test('conta inválida não cai silenciosamente em todas as contas', () => assert.throws(() => getFinancialOverviewDemo(30, 'unknown'), RangeError))
