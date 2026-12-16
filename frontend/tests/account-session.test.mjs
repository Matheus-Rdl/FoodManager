/* ERP COMPANY — FOODMANAGER
 * @file tests/account-session.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for in-memory accounts.
 *              PT: Testes de contas em memória.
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
import { createAccountSession, getAccountsView, newAccountDraft, parseOpeningCents, validateAccountDraft } from '../src/features/financial/data/accountSession.js'
import { getAccountCatalog, getFinancialLaunchesDemo } from '../src/features/financial/data/financialLaunchesDemo.js'
import { getFinancialOverviewDemo } from '../src/features/financial/data/financialOverviewDemo.js'
import { createLaunchSession } from '../src/features/financial/data/launchSession.js'
import { newLaunchDraft } from '../src/features/financial/data/launchValidation.js'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'

const draft = (patch = {}) => ({ ...newAccountDraft(), label: 'Banco teste', opening: '1200,35', ...patch })
const launch = (accountId, patch = {}) => ({ ...newLaunchDraft(), accountId, description: 'Lançamento teste', amount: '100,25', category: 'Balcão', paymentMethod: 'Pix', ...patch })

test('saldo inicial aceita zero, centavos e sinal negativo sem imprecisão', () => {
  for (const [value,cents] of [['0',0],['-0,00',0],['1200,35',120035],['-12.3',-1230],['0,01',1],['9999999,99',999999999]]) assert.equal(parseOpeningCents(value), cents)
})
test('saldo inicial inválido não é convertido silenciosamente', () => {
  for (const value of ['', '1.234,56','1e3','1,234','10000000',null,12]) assert.equal(parseOpeningCents(value), null)
})
test('tipo inválido e nome vazio ou longo são rejeitados', () => {
  assert.ok(validateAccountDraft(newAccountDraft()).errors.label)
  assert.ok(validateAccountDraft(draft({label:'a'.repeat(81)})).errors.label)
  assert.ok(validateAccountDraft(draft({type:'unknown'})).errors.type)
})
test('nome duplicado é rejeitado inclusive com acento e espaços', () => {
  assert.ok(validateAccountDraft(draft({label:'  CONTA   BANCARIA  '})).errors.label)
  const session = createAccountSession(); session.add(draft({label:'Banco São João'}))
  assert.ok(session.add(draft({label:'banco sao joao'})).errors.label)
})
test('saldo inicial negativo é permitido para banco e pagamentos, não para caixa físico', () => {
  for (const type of ['bank','payment']) assert.equal(validateAccountDraft(draft({type,opening:'-10'})).account.opening,-1000)
  assert.ok(validateAccountDraft(draft({type:'cash',opening:'-10'})).errors.opening)
})
test('sessão rejeita inválidos e notifica somente ao cadastrar; snapshots imutáveis', () => {
  const s=createAccountSession(); let calls=0; const unsubscribe=s.subscribe(()=>calls++)
  const before=s.getSnapshot(); assert.equal(s.add(newAccountDraft()).account,null); assert.equal(s.getSnapshot(),before)
  const first=s.add(draft()).account; const snapshot=s.getSnapshot(); const second=s.add(draft({label:'Outro'})).account
  unsubscribe(); s.add(draft({label:'Terceiro'})); assert.equal(calls,2); assert.notEqual(first.id,second.id); assert.equal(snapshot.length,1)
  assert.ok(Object.isFrozen(first)&&Object.isFrozen(snapshot)); assert.equal(createAccountSession().getSnapshot().length,0)
})
test('cadastro mantém contas originais e disponibiliza a nova por ID', () => {
  const s=createAccountSession(); const a=s.add(draft()).account; const catalog=getAccountCatalog(s.getSnapshot())
  assert.equal(catalog.length,4); assert.deepEqual(catalog.find(x=>x.id===a.id),a); assert.equal(getAccountCatalog().length,3)
  assert.deepEqual(getFinancialLaunchesDemo({accountId:a.id,extraAccounts:s.getSnapshot()}),[])
  assert.throws(()=>getFinancialLaunchesDemo({accountId:a.id}),RangeError)
})
test('saldo inicial altera posição consolidada sem gerar receita, despesa ou lançamento', () => {
  const s=createAccountSession(); const a=s.add(draft()).account; const extra=s.getSnapshot(); const base=getFinancialOverviewDemo()
  for (const period of [7,30]) {
    const original=getFinancialOverviewDemo(period); const view=getFinancialOverviewDemo(period,'all',[],extra)
    for (const key of ['received','paid','result','payable','receivable']) assert.equal(view[key],original[key])
    assert.equal(view.opening,original.opening+a.opening); assert.equal(view.balance,base.balance+a.opening)
    const account=getFinancialOverviewDemo(period,a.id,[],extra); assert.equal(account.balance,a.opening); assert.equal(account.received,0)
  }
  assert.equal(getFinancialLaunchesDemo({extraAccounts:extra}).length,getFinancialLaunchesDemo().length)
})
test('nova conta aceita lançamentos somente quando registrada na sessão correspondente', () => {
  const s=createAccountSession(); const l=createLaunchSession(s.getSnapshot)
  assert.ok(l.add(launch('manual-account-1')).errors.accountId)
  const a=s.add(draft()).account; const row=l.add(launch(a.id)).row
  assert.equal(row.accountLabel,a.label); assert.equal(row.amount,10025)
  assert.ok(createLaunchSession().add(launch(a.id)).errors.accountId)
})
test('receitas e despesas liquidadas alteram saldo da conta e consolidado; previsões não alteram caixa', () => {
  const s=createAccountSession(); const l=createLaunchSession(s.getSnapshot); const a=s.add(draft()).account
  l.add(launch(a.id)); l.add(launch(a.id,{type:'expense',category:'Ingredientes',amount:'20,10'})); l.add(launch(a.id,{type:'expense',category:'Ingredientes',amount:'300',status:'pending'}))
  const extra=s.getSnapshot(), rows=l.getSnapshot(), view=getAccountsView(extra,rows), individual=view.accounts.find(x=>x.id===a.id)
  assert.equal(individual.balance,a.opening+10025-2010); assert.equal(individual.payable,30000)
  assert.equal(view.balance,getFinancialOverviewDemo(30,'all',rows,extra).balance)
  assert.equal(individual.balance,getFinancialOverviewDemo(7,a.id,rows,extra).balance)
  assert.equal(getDashboardDemo(30,rows).result,getFinancialOverviewDemo(30,'all',rows,extra).result)
})
test('saldo negativo é identificado sem excluir a conta do consolidado', () => {
  const s=createAccountSession(); const a=s.add(draft({opening:'-100'})).account; const view=getAccountsView(s.getSnapshot())
  assert.equal(view.negativeCount,1); assert.equal(view.accounts.find(x=>x.id===a.id).balance,-10000)
  assert.equal(view.balance,getAccountsView().balance-10000)
})
test('soma dos saldos e valores em aberto de todas as contas concilia com a visão geral', () => {
  const view=getAccountsView(); const overview=getFinancialOverviewDemo()
  for (const key of ['balance','opening','received','paid','payable','receivable']) assert.equal(view.accounts.reduce((sum,a)=>sum+a[key],0),overview[key])
})
