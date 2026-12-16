/* ERP COMPANY — FOODMANAGER
 * @file tests/obligations.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for payables and receivables.
 *              PT: Testes de contas a pagar e a receber.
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
import { getObligations, filterObligations, summarizeObligations, newSettlementDraft, validateSettlementDraft } from '../src/features/financial/data/obligations.js'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { getFinancialLaunchesDemo, summarizeLaunches } from '../src/features/financial/data/financialLaunchesDemo.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'
import { getAccountsView } from '../src/features/financial/data/accountSession.js'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'
import { newLaunchDraft } from '../src/features/financial/data/launchValidation.js'

const payable = 'open-expense-bank'
const receivable = 'open-income-bank'
const draft = (overrides = {}) => ({ amount: '100,01', date: '2026-11-30', paymentMethod: 'Pix', notes: '', ...overrides })
const find = (session, id = payable) => getObligations(session.getSnapshot()).find(row => row.id === id)

test('obrigações iniciais conciliam com contas a pagar e receber', () => {
  const all = getObligations(); const overview = getFinancialOverviewDemo()
  assert.equal(all.length, 5)
  assert.equal(summarizeObligations(filterObligations(all,{type:'expense'})).remaining, overview.payable)
  assert.equal(summarizeObligations(filterObligations(all,{type:'income'})).remaining, overview.receivable)
  assert.ok(all.every(row => row.remaining === row.amount && row.payments.length === 0))
})
test('rascunho preenche o saldo integral em formato monetário', () => {
  const obligation = getObligations().find(row => row.id === payable)
  assert.equal(newSettlementDraft(obligation).amount, '2850,00')
})
test('não aceita baixa em obrigação inexistente ou lançamento já liquidado', () => {
  for (const id of ['inexistente', '1-income-bank-0']) assert.ok(validateSettlementDraft(id,draft()).errors.obligation)
})
test('valor zero, negativo, malformado ou maior que o saldo é recusado', () => {
  for (const amount of ['0','-1','1,234','2850,01','']) assert.ok(validateSettlementDraft(payable,draft({amount})).errors.amount)
})
test('datas fora do intervalo, impossíveis ou anteriores à obrigação são recusadas', () => {
  for (const date of ['2026-11-27','2026-12-01','2026-11-31','']) assert.ok(validateSettlementDraft(payable,draft({date})).errors.date)
})
test('meio de pagamento válido é obrigatório e observações têm limite', () => {
  assert.ok(validateSettlementDraft(payable,draft({paymentMethod:''})).errors.paymentMethod)
  assert.ok(validateSettlementDraft(payable,draft({notes:'a'.repeat(501)})).errors.notes)
})
test('pagamento parcial preserva valor original e situação vencida', () => {
  const session = createLaunchSession(); const payment = session.settle(payable,draft()).row; const obligation = find(session)
  assert.equal(payment.amount,10001); assert.equal(payment.accountId,'bank'); assert.equal(payment.type,'expense'); assert.equal(payment.obligationId,payable)
  assert.equal(obligation.amount,285000); assert.equal(obligation.paidAmount,10001); assert.equal(obligation.remaining,274999); assert.equal(obligation.status,'overdue')
  assert.equal(obligation.payments[0].id,payment.id)
})
test('recebimento parcial aumenta caixa e reduz contas a receber sem duplicação', () => {
  const session = createLaunchSession(); const base = getFinancialOverviewDemo(); session.settle(receivable,draft()); const extra = session.getSnapshot(); const overview = getFinancialOverviewDemo(30,'all',extra)
  assert.equal(overview.received,base.received+10001); assert.equal(overview.receivable,base.receivable-10001); assert.equal(overview.balance,base.balance+10001); assert.equal(overview.paid,base.paid)
  assert.equal(getDashboardDemo(30,extra).received,overview.received)
})
test('pagamento parcial diminui caixa e contas a pagar e mantém outras contas', () => {
  const session = createLaunchSession(); const base = getFinancialOverviewDemo(); session.settle(payable,draft()); const extra = session.getSnapshot(); const overview = getFinancialOverviewDemo(30,'all',extra)
  assert.equal(overview.paid,base.paid+10001); assert.equal(overview.payable,base.payable-10001); assert.equal(overview.balance,base.balance-10001)
  assert.equal(getDashboardDemo(30,extra).paid,overview.paid); assert.equal(getAccountsView([],extra).balance,overview.balance)
  assert.equal(getFinancialOverviewDemo(30,'card',extra).balance,getFinancialOverviewDemo(30,'card').balance)
})
test('duas baixas parciais e quitação integral conservam histórico e impedem nova baixa', () => {
  const session = createLaunchSession(); const a = session.settle(payable,draft()).row; const b = session.settle(payable,draft({amount:'200,02'})).row; const c = session.settle(payable,draft({amount:'2549,97'})).row
  assert.equal(new Set([a.id,b.id,c.id]).size,3); const obligation = find(session)
  assert.equal(obligation.remaining,0); assert.equal(obligation.paidAmount,285000); assert.equal(obligation.status,'settled'); assert.equal(obligation.payments.length,3)
  assert.ok(session.settle(payable,draft()).errors.obligation)
  const rows = getFinancialLaunchesDemo({extraRows:session.getSnapshot()}); assert.ok(!rows.some(row=>row.id===payable)); assert.equal(rows.filter(row=>row.obligationId===payable).reduce((sum,row)=>sum+row.amount,0),285000)
})
test('valor disponível para nova baixa é revalidado no estado atual', () => {
  const session = createLaunchSession(); session.settle(payable,draft({amount:'2800'})); const old = session.getSnapshot()
  assert.ok(session.settle(payable,draft({amount:'50,01'})).errors.amount); assert.equal(session.getSnapshot(),old)
  assert.ok(session.settle(payable,draft({amount:'50'})).row); assert.equal(find(session).remaining,0)
})
test('baixa inválida não modifica estado nem notifica assinantes', () => {
  const session = createLaunchSession(); let calls=0; const unsub=session.subscribe(()=>calls++); const first=session.getSnapshot()
  session.settle(payable,draft({amount:'0'})); assert.equal(session.getSnapshot(),first); assert.equal(calls,0)
  const row=session.settle(payable,draft()).row; assert.ok(Object.isFrozen(row)&&Object.isFrozen(session.getSnapshot())); assert.equal(calls,1); unsub(); session.settle(payable,draft()); assert.equal(calls,1)
})
test('listagem mostra saldo remanescente da previsão e uma única baixa efetiva', () => {
  const session=createLaunchSession(); session.settle(payable,draft()); const rows=getFinancialLaunchesDemo({extraRows:session.getSnapshot()}); const obligation=rows.find(row=>row.id===payable)
  assert.equal(obligation.amount,274999); assert.equal(obligation.originalAmount,285000); assert.equal(rows.filter(row=>row.obligationId===payable).length,1)
  const totals=summarizeLaunches(rows); const base=getFinancialOverviewDemo(); assert.equal(totals.payable,base.payable-10001); assert.equal(totals.paid,base.paid+10001)
})
test('filtros por tipo, conta, pesquisa e parcial combinam sem perder vencimento', () => {
  const session=createLaunchSession(); session.settle(payable,draft()); const all=getObligations(session.getSnapshot()); const filters={type:'expense',accountId:'bank',query:'OBRIGACAO prevista'}
  assert.equal(filterObligations(all,{...filters,status:'partial'}).length,1); assert.equal(filterObligations(all,{...filters,status:'overdue'}).length,1); assert.equal(filterObligations(all,{...filters,status:'settled'}).length,0)
  const totals=summarizeObligations(filterObligations(all,filters)); assert.equal(totals.original,totals.remaining+totals.settled); assert.equal(totals.overdue,totals.remaining)
})
test('obrigação manual anterior ao recorte pode ser baixada no recorte atual', () => {
  const session=createLaunchSession(); const manual=session.add({...newLaunchDraft(),type:'expense',description:'Compra antiga',category:'Ingredientes',amount:'120',accountId:'cash',date:'2026-11-05',dueDate:'2026-11-15',status:'pending'}).row
  session.settle(manual.id,draft({amount:'30'})); const extra=session.getSnapshot(); const base=getFinancialOverviewDemo(7); const overview=getFinancialOverviewDemo(7,'all',extra)
  assert.equal(overview.paid,base.paid+3000); assert.equal(overview.payable,base.payable+9000); assert.equal(overview.balance,base.balance-3000); assert.equal(overview.opening,base.opening)
  assert.equal(getDashboardDemo(7,extra).paid,overview.paid)
})
test('baixa antes dos sete dias afeta saldo inicial mas não fluxo do recorte', () => {
  const session=createLaunchSession(); const manual=session.add({...newLaunchDraft(),type:'income',description:'Venda antiga',category:'Balcão',amount:'120',accountId:'cash',date:'2026-11-05',dueDate:'2026-11-15',status:'pending'}).row
  session.settle(manual.id,draft({amount:'30',date:'2026-11-15'})); const extra=session.getSnapshot(); const base=getFinancialOverviewDemo(7); const overview=getFinancialOverviewDemo(7,'all',extra)
  assert.equal(overview.received,base.received); assert.equal(overview.opening,base.opening+3000); assert.equal(overview.balance,base.balance+3000); assert.equal(overview.receivable,base.receivable+9000)
})
test('baixa de receita concilia gráfico por categoria, barras e meios de pagamento', () => {
  const session=createLaunchSession(); session.settle(receivable,draft()); const extra=session.getSnapshot(); const overview=getFinancialOverviewDemo(30,'all',extra); const home=getDashboardDemo(30,extra)
  assert.equal(overview.incomeCategories.reduce((sum,row)=>sum+row.amount,0),overview.received); assert.equal(overview.bars.reduce((sum,row)=>sum+row.received,0),overview.received); assert.equal(home.payments.reduce((sum,row)=>sum+row.amount,0),overview.received)
})
