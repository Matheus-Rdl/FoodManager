/* ERP COMPANY — FOODMANAGER
 * @file tests/launch-session.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for in-memory entries.
 *              PT: Testes de lançamentos em memória.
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
import { newLaunchDraft, parseAmountCents, isValidDate, validateLaunchDraft } from '../src/features/financial/data/launchValidation.js'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { getFinancialLaunchesDemo, summarizeLaunches } from '../src/features/financial/data/financialLaunchesDemo.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'

const draft = (patch = {}) => ({ ...newLaunchDraft(), description: 'Venda teste', amount: '123,45', accountId: 'cash', category: 'Balcão', paymentMethod: 'Pix', ...patch })

test('valor monetário é convertido em centavos sem arredondamento binário', () => {
  for (const [input, expected] of [['123,45',12345],['0,01',1],['3.2',320],['9',900],['9999999,99',999999999]]) assert.equal(parseAmountCents(input), expected)
})
test('valores inválidos, negativos, zero, exponenciais e milhar são rejeitados', () => {
  for (const value of ['', '0', '-1', '1,234', '1.234,56', '1e3', '10000000', NaN, null]) assert.equal(parseAmountCents(value), null)
})
test('datas impossíveis não são normalizadas silenciosamente', () => {
  assert.equal(isValidDate('2026-11-31'), false)
  assert.equal(isValidDate('2028-02-29'), true)
  assert.equal(isValidDate('2026-02-29'), false)
})
test('rascunho vazio não pode ser salvo', () => {
  const { row, errors } = validateLaunchDraft(newLaunchDraft())
  assert.equal(row, null)
  for (const key of ['description','amount','accountId','category','paymentMethod']) assert.ok(errors[key])
})
test('receita liquidada possui data de liquidação, conta e origem manual', () => {
  const { row } = validateLaunchDraft(draft({ description: '  Venda teste  ' }))
  assert.equal(row.amount, 12345); assert.equal(row.description, 'Venda teste'); assert.equal(row.settledDate, row.date); assert.equal(row.accountLabel, 'Caixa físico'); assert.equal(row.origin, 'Manual · demonstração')
})
test('categoria de receita não é permitida para despesa', () => assert.ok(validateLaunchDraft(draft({ type: 'expense' })).errors.category))
test('conta, tipo, situação e meio de pagamento inválidos são rejeitados', () => {
  for (const [field, value] of [['accountId','unknown'],['type','transfer'],['status','overdue'],['paymentMethod','unknown']]) assert.ok(validateLaunchDraft(draft({ [field]: value })).errors[field])
})
test('datas de lançamento fora do período fictício são rejeitadas', () => {
  for (const date of ['2026-10-31','2026-12-01','2026-11-31']) assert.ok(validateLaunchDraft(draft({ date })).errors.date)
})
test('vencimento não pode ser anterior à data do lançamento', () => assert.ok(validateLaunchDraft(draft({ dueDate: '2026-11-29' })).errors.dueDate))
test('status vencido é derivado da data de referência; em aberto não é liquidado', () => {
  const past = validateLaunchDraft(draft({ date: '2026-11-20', dueDate: '2026-11-25', status: 'pending', paymentMethod: '' })).row
  const future = validateLaunchDraft(draft({ dueDate: '2026-12-05', status: 'pending', paymentMethod: '' })).row
  assert.equal(past.status, 'overdue'); assert.equal(future.status, 'pending'); assert.equal(past.settledDate, null); assert.equal(future.paymentMethod, null)
})
test('descrição e observações respeitam limites', () => {
  const { errors } = validateLaunchDraft(draft({ description: 'a'.repeat(121), notes: 'b'.repeat(501) }))
  assert.ok(errors.description && errors.notes)
})
test('sessão não grava lançamentos inválidos nem notifica assinantes', () => {
  const session = createLaunchSession(); let calls = 0
  session.subscribe(() => calls++)
  const snapshot = session.getSnapshot(); assert.equal(session.add(draft({ amount: '0' })).row, null)
  assert.equal(session.getSnapshot(), snapshot); assert.equal(calls, 0)
})
test('sessão usa IDs únicos, snapshots imutáveis e notifica apenas quando salva', () => {
  const session = createLaunchSession(); let calls = 0
  const unsubscribe = session.subscribe(() => calls++)
  const first = session.add(draft()).row; const snapshot = session.getSnapshot()
  const second = session.add(draft()).row; unsubscribe(); session.add(draft())
  assert.notEqual(first.id, second.id); assert.equal(calls, 2); assert.equal(snapshot.length, 1); assert.ok(Object.isFrozen(snapshot) && Object.isFrozen(first))
  assert.equal(createLaunchSession().getSnapshot().length, 0)
})
for (const period of [7,30]) {
  test(`${period} dias: lançamentos manuais conciliam listagem, financeiro, visão geral e formas de pagamento`, () => {
    const session = createLaunchSession(); const base = getFinancialOverviewDemo(period)
    session.add(draft()); session.add(draft({ type:'expense', category:'Ingredientes', amount:'30,10' }))
    session.add(draft({ type:'expense', category:'Ingredientes', amount:'20', status:'pending' }))
    const extraRows = session.getSnapshot(); const totals = summarizeLaunches(getFinancialLaunchesDemo({ period, extraRows })); const overview = getFinancialOverviewDemo(period,'all',extraRows); const home = getDashboardDemo(period,extraRows)
    assert.equal(totals.received, base.received + 12345); assert.equal(totals.paid, base.paid + 3010); assert.equal(totals.payable, base.payable + 2000)
    for (const key of ['received','paid','result']) { assert.equal(overview[key],totals[key]); assert.equal(home[key], totals[key]) }
    assert.equal(overview.balance, base.balance + 12345 - 3010)
    assert.equal(home.payments.reduce((sum,row)=>sum+row.amount,0), home.received)
    assert.equal(home.payments.find(row=>row.label==='Pix').amount,getDashboardDemo(period).payments.find(row=>row.label==='Pix').amount+12345)
    assert.equal(overview.incomeCategories.reduce((sum,row)=>sum+row.amount,0),overview.received)
    assert.equal(getFinancialOverviewDemo(period,'bank',extraRows).balance,getFinancialOverviewDemo(period,'bank').balance)
  })
}
test('lançamento anterior aos sete dias altera saldo inicial, não o fluxo do recorte', () => {
  const session = createLaunchSession(); session.add(draft({date:'2026-11-05',dueDate:'2026-11-05'})); const extra = session.getSnapshot()
  const week = getFinancialOverviewDemo(7,'all',extra); const base = getFinancialOverviewDemo(7)
  assert.equal(week.received,base.received); assert.equal(week.opening,base.opening+12345); assert.equal(week.balance,base.balance+12345)
  assert.equal(getDashboardDemo(7,extra).received,getDashboardDemo(7).received)
})
