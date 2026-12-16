/* ERP COMPANY — FOODMANAGER
 * @file tests/movements.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for account movements.
 *              PT: Testes de movimentações de contas.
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

import test from 'node:test'
import assert from 'node:assert/strict'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { createAccountSession, getAccountsView } from '../src/features/financial/data/accountSession.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'
import { getFinancialLaunchesDemo, summarizeLaunches } from '../src/features/financial/data/financialLaunchesDemo.js'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'
import { getObligations } from '../src/features/financial/data/obligations.js'
import { getTransferTotals, getMovementRows, filterMovements, summarizeMovements, validateTransferDraft } from '../src/features/financial/data/movements.js'

const draft = { sourceId: 'bank', destinationId: 'cash', amount: '500,25', notes: 'Reforço de caixa' }
const account = (view, id) => view.accounts.find((item) => item.id === id)
const setup = () => { const session = createLaunchSession(); const saved = session.transfer(draft); assert.ok(saved.row); return { session, saved: saved.row, rows: session.getSnapshot() } }

test('transferência usa centavos, data fixa e identificador único', () => {
  const { session, saved } = setup()
  assert.equal(saved.amount, 50025); assert.equal(saved.date, '2026-11-30'); assert.equal(saved.type, 'transfer')
  assert.notEqual(session.transfer(draft).row.id, saved.id)
  assert.ok(Object.isFrozen(saved))
})
test('transferência altera ambas as contas, preservando saldo consolidado', () => {
  const { rows } = setup(); const before = getAccountsView(); const after = getAccountsView([], rows)
  assert.equal(account(after, 'bank').balance, account(before, 'bank').balance - 50025)
  assert.equal(account(after, 'cash').balance, account(before, 'cash').balance + 50025)
  assert.equal(after.balance, before.balance)
})
test('transferência não muda receitas, despesas, obrigações ou gráficos', () => {
  const { rows } = setup()
  assert.deepEqual(getFinancialLaunchesDemo({ extraRows: rows }), getFinancialLaunchesDemo())
  assert.deepEqual(getDashboardDemo(30, rows), getDashboardDemo(30))
  assert.deepEqual(getObligations(rows), getObligations())
  const before = getFinancialOverviewDemo(); const after = getFinancialOverviewDemo(30, 'all', rows)
  for (const key of ['received', 'paid', 'result', 'payable', 'receivable', 'bars', 'incomeCategories', 'expenseCategories', 'balance']) assert.deepEqual(after[key], before[key])
})
test('visão financeira por conta concilia transferências em ambos os períodos', () => {
  const { rows } = setup(); const view = getAccountsView([], rows)
  for (const period of [7, 30]) for (const id of ['bank', 'cash', 'card', 'all']) {
    const overview = getFinancialOverviewDemo(period, id, rows)
    assert.equal(overview.balance, id === 'all' ? view.balance : account(view, id).balance)
    assert.equal(overview.balance, overview.opening + overview.result + overview.transferIn - overview.transferOut)
  }
})
test('origem igual ao destino é rejeitada', () => { assert.ok(validateTransferDraft({ ...draft, destinationId: 'bank' }).errors.destinationId) })
test('contas desconhecidas são rejeitadas', () => { const result = validateTransferDraft({ ...draft, sourceId: 'missing', destinationId: 'missing' }); assert.ok(result.errors.sourceId); assert.ok(result.errors.destinationId) })
test('valores inválidos são rejeitados sem gravar', () => { const session = createLaunchSession(); for (const amount of ['0', '-1', '1,234', 'NaN', '', '10000000']) assert.equal(session.transfer({ ...draft, amount }).row, null); assert.equal(session.getSnapshot().length, 0) })
test('saldo insuficiente é rejeitado; valor igual ao saldo é permitido', () => {
  const session = createLaunchSession(); const balance = account(getAccountsView(), 'cash').balance
  const transfer = { ...draft, sourceId: 'cash', destinationId: 'bank' }
  assert.ok(session.transfer({ ...transfer, amount: ((balance+1)/100).toFixed(2) }).errors.amount)
  assert.ok(session.transfer({ ...transfer, amount: (balance/100).toFixed(2) }).row)
  assert.equal(account(getAccountsView([], session.getSnapshot()), 'cash').balance, 0)
  assert.ok(session.transfer({ ...transfer, amount: '0,01' }).errors.amount)
})
test('novas contas em memória podem enviar e receber', () => {
  const accounts = createAccountSession(); const newAccount = accounts.add({ label: 'Caixa adicional', type: 'cash', opening: '100' }).account
  const session = createLaunchSession(accounts.getSnapshot)
  assert.ok(session.transfer({ ...draft, sourceId: newAccount.id, destinationId: 'bank', amount: '100' }).row)
  assert.ok(session.transfer({ ...draft, sourceId: 'bank', destinationId: newAccount.id, amount: '12,34' }).row)
  assert.equal(account(getAccountsView(accounts.getSnapshot(), session.getSnapshot()), newAccount.id).balance, 1234)
})
test('um evento notifica assinantes uma vez e mantém snapshot imutável', () => {
  const session = createLaunchSession(); let calls = 0; const unsubscribe = session.subscribe(() => calls++)
  const previous = session.getSnapshot(); assert.ok(session.transfer(draft).row); assert.equal(calls, 1); assert.equal(previous.length, 0)
  assert.ok(Object.isFrozen(session.getSnapshot())); unsubscribe(); session.transfer(draft); assert.equal(calls, 1)
})
test('extrato projeta duas pontas vinculadas e exclui obrigações não liquidadas', () => {
  const { rows, saved } = setup(); const movements = getMovementRows({ extraRows: rows }); const legs = movements.filter((row) => row.reference === saved.id)
  assert.equal(legs.length, 2); assert.equal(new Set(legs.map((row) => row.id)).size, 2)
  assert.deepEqual(legs.map((row) => row.direction).sort(), ['in', 'out']); assert.ok(legs.every((row) => row.amount === saved.amount))
  assert.ok(movements.every((row) => row.status === 'settled')); assert.equal(getMovementRows({ accountId: 'bank', extraRows: rows }).filter((row) => row.reference === saved.id).length, 1)
})
test('totais do extrato conciliam a variação de saldo por conta e período', () => {
  const { rows } = setup()
  for (const id of ['bank','cash','card','all']) for (const period of [7,30]) {
    const movement = summarizeMovements(getMovementRows({ accountId: id, period, extraRows: rows }))
    const overview = getFinancialOverviewDemo(period, id, rows)
    assert.equal(movement.net, overview.balance - overview.opening)
  }
})
test('filtros de extrato buscam por referência, tipo e texto sem acento', () => {
  const { rows, saved } = setup(); const movements = getMovementRows({ extraRows: rows })
  assert.equal(filterMovements(movements, { type: 'transfer', query: 'reforco caixa' }).length, 2)
  assert.equal(filterMovements(movements, { query: saved.id }).length, 2)
  assert.equal(filterMovements(movements, { type: 'expense', query: saved.id }).length, 0)
})
test('estorno registra operação inversa, conserva original e restaura saldos', () => {
  const { session, saved } = setup(); const reversal = session.reverseTransfer(saved.id).row
  assert.equal(reversal.reversalOf, saved.id); assert.equal(reversal.sourceId, saved.destinationId); assert.equal(reversal.amount, saved.amount)
  const rows = session.getSnapshot(); const before = getAccountsView(); const after = getAccountsView([], rows)
  assert.equal(rows.length, 2); assert.ok(rows.includes(saved)); assert.equal(account(after,'bank').balance, account(before,'bank').balance); assert.equal(account(after,'cash').balance, account(before,'cash').balance)
  assert.equal(getMovementRows({ extraRows: rows }).filter((row) => row.reference === saved.id && row.reversed).length, 2)
})
test('estorno duplicado, de estorno ou de identificador inválido é bloqueado', () => {
  const { session, saved } = setup(); const reversal = session.reverseTransfer(saved.id).row
  for (const id of [saved.id, reversal.id, 'missing']) assert.equal(session.reverseTransfer(id).row, null)
  assert.equal(session.getSnapshot().length, 2)
})
test('estorno sem saldo de origem não altera o histórico', () => {
  const { session, saved } = setup(); const cash = account(getAccountsView([], session.getSnapshot()), 'cash')
  assert.ok(session.transfer({ ...draft, sourceId: 'cash', destinationId: 'bank', amount: (cash.balance/100).toFixed(2) }).row)
  const before = session.getSnapshot(); assert.ok(session.reverseTransfer(saved.id).errors.amount); assert.equal(session.getSnapshot(), before)
})
test('transferências líquidas consolidadas sempre zeram e não viram receita', () => {
  const { rows } = setup(); assert.deepEqual(getTransferTotals(rows), { incoming: 50025, outgoing: 50025, net: 0 })
  assert.deepEqual(getTransferTotals(rows, 'bank'), { incoming: 0, outgoing: 50025, net: -50025 })
  assert.equal(getTransferTotals(rows, 'bank', '2026-11-01', '2026-11-29').net, 0)
  assert.deepEqual(summarizeLaunches(getFinancialLaunchesDemo({ extraRows: rows })), summarizeLaunches(getFinancialLaunchesDemo()))
})
