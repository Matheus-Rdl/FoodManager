/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/financialLaunchesDemo.js
 * @module Financial
 * @layer Domain
 * @description EN: Sample entries.
 *              PT: Lançamentos demonstrativos.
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

import { getRootCategories, categoryColor } from './categoryCatalog.js'
import { paginateRows } from '../../../utils/pagination.js'
import { getDashboardDemoDays } from '../../home/data/dashboardDemo.js'

// Cenário estável e fictício, sem persistência. Todos os valores são centavos.
export const snapshotDate = '2026-11-30'
const accounts = [
  { id: 'bank', type: 'bank', label: 'Conta bancária', incomeShare: 55, expenseShare: 60, opening: 500000, payable: 285000, receivable: 120000 },
  { id: 'card', type: 'payment', label: 'Conta de pagamentos', incomeShare: 35, expenseShare: 25, opening: 300000, payable: 95000, receivable: 236000 },
  { id: 'cash', type: 'cash', label: 'Caixa físico', incomeShare: 10, expenseShare: 15, opening: 150000, payable: 48000, receivable: 0 },
]
export const demoAccounts = Object.freeze(accounts.map(({ id, label }) => Object.freeze({ id, label })))
const categories = { income: getRootCategories('income'), expense: getRootCategories('expense') }

function allocate(total, entries, key) {
  let remaining = total
  return entries.map((entry, index) => {
    const amount = index === entries.length - 1 ? remaining : Math.floor(total * entry[key] / 100)
    remaining -= amount
    return amount
  })
}
const dateFor = (day) => `2026-11-${String(day).padStart(2, '0')}`
const allRows = getDashboardDemoDays(30).flatMap(({ day, received, paid }) =>
  ['income', 'expense'].flatMap((type) => {
    const totals = allocate(type === 'income' ? received : paid, accounts, `${type}Share`)
    return accounts.flatMap((account, index) => {
      const amounts = allocate(totals[index], categories[type], 'share')
      return categories[type].map(({ label, id: categoryId }, categoryIndex) => ({
        id: `${day}-${type}-${account.id}-${categoryIndex}`, date: dateFor(day), dueDate: dateFor(day), settledDate: dateFor(day),
        type, accountId: account.id, accountLabel: account.label, category: label, categoryId, subcategoryId: null, subcategory: null,
        description: `${type === 'income' ? 'Recebimentos' : 'Pagamentos'} · ${label}`,
        origin: 'Resumo diário fictício', amount: amounts[categoryIndex], status: 'settled',
      }))
    })
  }),
)

for (const account of accounts) {
  for (const [type, amount] of [['income', account.receivable], ['expense', account.payable]]) {
    if (!amount) continue
    const category = type === 'income' ? 'Balcão' : 'Despesas fixas'
    allRows.push({
      id: `open-${type}-${account.id}`, date: '2026-11-28', dueDate: account.id === 'bank' ? '2026-11-29' : '2026-12-05', settledDate: null,
      type, accountId: account.id, accountLabel: account.label, category, categoryId: categories[type].find(({ label }) => label === category).id, subcategoryId: null, subcategory: null,
      description: type === 'income' ? 'Recebimento previsto' : 'Obrigação prevista', origin: 'Previsão fictícia', amount,
      status: account.id === 'bank' ? 'overdue' : 'pending',
    })
  }
}

export const launchStatusLabels = Object.freeze({ settled: 'Liquidado', pending: 'Em aberto', overdue: 'Vencido' })
export const launchTypeLabels = Object.freeze({ income: 'Receita', expense: 'Despesa' })

export function getLaunchCategories(type, extra = []) {
  if (!Object.hasOwn(categories, type)) return []
  return getRootCategories(type, extra).map(({ label }) => label)
}

// Registros originais e baixas vinculadas, sem reduzir o valor original da obrigação.
export function getRawFinancialLaunchesDemo(extraRows = []) {
  return [...extraRows, ...allRows].map((row) => ({ ...row }))
}

function projectOutstandingRows(extraRows) {
  const raw = getRawFinancialLaunchesDemo(extraRows)
  const settled = new Map()
  for (const row of raw) {
    if (row.obligationId && row.status === 'settled' && row.date <= snapshotDate) {
      settled.set(row.obligationId, (settled.get(row.obligationId) || 0) + row.amount)
    }
  }
  return raw.flatMap((row) => {
    if (!['pending', 'overdue'].includes(row.status) || !settled.has(row.id)) return [row]
    const paidAmount = settled.get(row.id)
    const remaining = row.amount - paidAmount
    // A listagem apresenta apenas o saldo pendente e as baixas efetivas.
    // A obrigação integral continua disponível em Contas a pagar/receber.
    return remaining > 0 ? [{ ...row, originalAmount: row.amount, paidAmount, amount: remaining }] : []
  })
}

export function getFinancialLaunchesDemo({ period = 30, accountId = 'all', type = 'all', extraRows = [], extraAccounts = [] } = {}) {
  const days = getDashboardDemoDays(period)
  if (accountId !== 'all' && !getOpeningBalances(extraAccounts).some(({ id }) => id === accountId)) throw new RangeError('Conta demonstrativa inválida')
  if (type !== 'all' && !Object.hasOwn(launchTypeLabels, type)) throw new RangeError('Tipo demonstrativo inválido')
  const start = dateFor(days[0].day)
  return projectOutstandingRows(extraRows).filter((row) => row.type !== 'transfer' && row.date >= start && row.date <= snapshotDate &&
    (accountId === 'all' || row.accountId === accountId) && (type === 'all' || row.type === type))
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    .map((row) => ({ ...row }))
}

export function summarizeLaunches(rows) {
  let received = 0, paid = 0, payable = 0, receivable = 0
  for (const row of rows) {
    if (row.status === 'settled') {
      if (row.type === 'income') received += row.amount
      else if (row.type === 'expense') paid += row.amount
    } else if (row.status === 'pending' || row.status === 'overdue') {
      if (row.type === 'income') receivable += row.amount
      else if (row.type === 'expense') payable += row.amount
    }
  }
  return { received, paid, payable, receivable, result: received - paid, count: rows.length }
}

export function getOpeningBalances(extraAccounts = []) {
  return [...accounts, ...extraAccounts].map(({ id, label, opening }) => ({ id, label, opening }))
}

export function getAccountCatalog(extraAccounts = []) {
  return [...accounts, ...extraAccounts].map(({ id, label, type, opening }) => ({ id, label, type, opening }))
}

export function getCategoryBreakdown(rows, type) {
  if (!Object.hasOwn(categories, type)) throw new RangeError('Tipo demonstrativo inválido')
  const totals = new Map(categories[type].map(({ label, color }) => [label, { label, color, amount: 0 }]))
  for (const row of rows) {
    if (row.type !== type || row.status !== 'settled') continue
    if (!totals.has(row.category)) totals.set(row.category, { label: row.category, color: row.categoryColor || categoryColor(totals.size), amount: 0 })
    totals.get(row.category).amount += row.amount
  }
  return [...totals.values()]
}

export function paginateLaunches(rows, page = 1, pageSize = 10) {
  return paginateRows(rows, page, pageSize)
}
