/* ERP COMPANY — FOODMANAGER
 * @file tests/financial-evolution.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for financial trends.
 *              PT: Testes de evolução financeira.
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
import { getFinancialEvolution, compareAmounts, compareCategories } from '../src/features/financial/data/financialEvolution.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { createAccountSession } from '../src/features/financial/data/accountSession.js'

const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)
const run = (period, accountId = 'all', extraRows = [], extraAccounts = []) => getFinancialEvolution({ period, accountId, extraRows, extraAccounts })
const draft = { type: 'income', description: 'Venda de teste', amount: '100,25', date: '2026-11-30', dueDate: '2026-11-30', category: 'Balcão', accountId: 'bank', paymentMethod: 'Pix', status: 'settled', notes: '' }

test('7 dias usa períodos consecutivos e sem sobreposição', () => {
  const { current, previous } = run(7)
  assert.deepEqual([previous.start, previous.end, current.start, current.end], ['2026-11-17','2026-11-23','2026-11-24','2026-11-30'])
  assert.equal(current.bars.length, 7); assert.equal(previous.bars.length, 7)
})
test('15 dias divide todo o mês em duas metades', () => {
  const { current, previous } = run(15)
  assert.deepEqual([previous.start, previous.end, current.start, current.end], ['2026-11-01','2026-11-15','2026-11-16','2026-11-30'])
  for (const key of ['received','paid','result']) assert.equal(current[key]+previous[key], run(30).current[key])
})
test('mês completo não fabrica período anterior', () => {
  const view = run(30)
  assert.equal(view.previous, null); assert.equal(view.current.bars.length, 5)
  assert.deepEqual(view.comparison.received, {difference:null, rate:null})
  assert.ok(view.incomeComparison.every((row) => row.previousAmount === null && row.rate === null))
})
for (const period of [7,30]) test(`${period} dias concilia visão geral por conta`, () => {
  for (const account of ['all','bank','card','cash']) {
    const { current } = run(period, account); const overview = getFinancialOverviewDemo(period, account)
    for (const key of ['received','paid','result']) assert.equal(current[key], overview[key])
  }
})
test('todos os gráficos e origens conciliam valores em centavos', () => {
  for (const period of [7,15,30]) for (const account of ['all','bank','cash','card']) {
    const view = run(period, account)
    for (const part of [view.current, view.previous].filter(Boolean)) {
      assert.equal(sum(part.bars,'received'),part.received); assert.equal(sum(part.bars,'paid'),part.paid)
      assert.equal(sum(part.incomeCategories,'amount'),part.received); assert.equal(sum(part.expenseCategories,'amount'),part.paid)
      assert.equal(sum(part.origins,'received'),part.received); assert.equal(sum(part.origins,'paid'),part.paid)
      assert.equal(part.received-part.paid,part.result); assert.ok(Number.isSafeInteger(part.result))
    }
  }
})
test('variação percentual e diferença usam a base anterior positiva', () => {
  assert.deepEqual(compareAmounts(12500,10000),{difference:2500,rate:0.25})
  assert.deepEqual(compareAmounts(0,10000),{difference:-10000,rate:-1})
  assert.deepEqual(compareAmounts(-5000,10000),{difference:-15000,rate:-1.5})
})
test('comparação com zero, prejuízo anterior ou falta de dados não produz percentual', () => {
  assert.deepEqual(compareAmounts(200,0),{difference:200,rate:null})
  assert.deepEqual(compareAmounts(200,-100),{difference:300,rate:null})
  assert.deepEqual(compareAmounts(200,null),{difference:null,rate:null})
})
test('categorias novas e ausentes permanecem no comparativo', () => {
  const rows=compareCategories([{label:'Nova',amount:200}],[{label:'Antiga',amount:100}])
  assert.deepEqual(rows,[{label:'Nova',amount:200,previousAmount:0,difference:200,rate:null},{label:'Antiga',amount:0,previousAmount:100,difference:-100,rate:-1}])
})
test('comparativos de categorias conciliam os totais dos dois períodos', () => {
  const view = run(15)
  for (const [rows,key] of [[view.incomeComparison,'received'],[view.expenseComparison,'paid']]) {
    assert.equal(sum(rows,'amount'),view.current[key]); assert.equal(sum(rows,'previousAmount'),view.previous[key]); assert.equal(sum(rows,'difference'),view.comparison[key].difference)
  }
})
test('indicadores de caixa usam recebimentos como denominador', () => {
  const {current,previous}=run(15)
  for (const part of [current,previous]) {assert.equal(part.cashMargin,part.result/part.received); assert.equal(part.expenseRatio,part.paid/part.received)}
})
test('conta nova com saldo inicial não cria receita e não divide por zero', () => {
  const accounts=createAccountSession(); const {account}=accounts.add({label:'Caixa novo',type:'cash',opening:'1000'})
  const {current,previous}=run(15,account.id,[],accounts.getSnapshot())
  for (const part of [current,previous]) {assert.equal(part.received,0);assert.equal(part.paid,0);assert.equal(part.cashMargin,null);assert.equal(part.expenseRatio,null);assert.equal(part.origins.length,0)}
})
test('lançamentos manuais atualizam somente o intervalo e conta corretos', () => {
  const session=createLaunchSession(); assert.ok(session.add(draft).row); assert.ok(session.add({...draft,date:'2026-11-15',dueDate:'2026-11-15'}).row)
  const before=run(15,'bank'); const after=run(15,'bank',session.getSnapshot())
  assert.equal(after.current.received-before.current.received,10025);assert.equal(after.previous.received-before.previous.received,10025)
  assert.deepEqual(run(15,'cash',session.getSnapshot()),run(15,'cash'))
  assert.ok(after.current.origins.some(({label,received})=>label.startsWith('Manual')&&received===10025))
})
test('obrigação pendente não altera evolução; baixa parcial conta uma única vez', () => {
  const session=createLaunchSession(); const pending=session.add({...draft,status:'pending'}).row; assert.ok(pending)
  const before=run(15); assert.deepEqual(run(15,'all',session.getSnapshot()),before)
  assert.ok(session.settle(pending.id,{amount:'25,10',date:'2026-11-30',paymentMethod:'Pix',notes:''}).row)
  assert.equal(run(15,'all',session.getSnapshot()).current.received-before.current.received,2510)
})
test('transferências e estornos não alteram nenhum indicador de evolução', () => {
  const session=createLaunchSession(); const transfer=session.transfer({sourceId:'bank',destinationId:'cash',amount:'500',notes:''}).row;assert.ok(transfer)
  for (const account of ['bank','cash','all']) assert.deepEqual(run(15,account,session.getSnapshot()),run(15,account))
  assert.ok(session.reverseTransfer(transfer.id).row)
  assert.deepEqual(run(15,'all',session.getSnapshot()),run(15))
})
test('filtros inválidos não recaem silenciosamente na seleção padrão', () => {
  assert.throws(()=>run(90),RangeError);assert.throws(()=>run(15,'missing'),RangeError)
})
test('consultas não modificam snapshots nem resultados anteriores', () => {
  const session=createLaunchSession();assert.ok(session.add(draft).row); const rows=session.getSnapshot();const baseline=JSON.stringify(rows)
  const view=run(15,'all',rows);view.current.bars[0].received=0
  assert.equal(JSON.stringify(rows),baseline);assert.notEqual(run(15,'all',rows).current.bars[0].received,0)
})
