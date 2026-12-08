import { getDashboardDemoDays } from '../../home/data/dashboardDemo.js'

// Cenário estável e fictício, sem persistência. Todos os valores são centavos.
export const snapshotDate = '2026-11-30'
const accounts = [
  { id: 'bank', label: 'Conta bancária', incomeShare: 55, expenseShare: 60, opening: 500000, payable: 285000, receivable: 120000 },
  { id: 'card', label: 'Conta de pagamentos', incomeShare: 35, expenseShare: 25, opening: 300000, payable: 95000, receivable: 236000 },
  { id: 'cash', label: 'Caixa físico', incomeShare: 10, expenseShare: 15, opening: 150000, payable: 48000, receivable: 0 },
]
export const demoAccounts = Object.freeze(accounts.map(({ id, label }) => Object.freeze({ id, label })))
const categories = {
  income: [
    { label: 'Balcão', share: 58, color: '#A83F28' },
    { label: 'Delivery', share: 30, color: '#D98763' },
    { label: 'Retirada', share: 12, color: '#A18B75' },
  ],
  expense: [
    { label: 'Ingredientes', share: 45, color: '#A83F28' },
    { label: 'Pessoal', share: 25, color: '#D98763' },
    { label: 'Despesas fixas', share: 20, color: '#A18B75' },
    { label: 'Outras despesas', share: 10, color: '#C9B59F' },
  ],
}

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
      return categories[type].map(({ label }, categoryIndex) => ({
        id: `${day}-${type}-${account.id}-${categoryIndex}`, date: dateFor(day), dueDate: dateFor(day), settledDate: dateFor(day),
        type, accountId: account.id, accountLabel: account.label, category: label,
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
      type, accountId: account.id, accountLabel: account.label, category,
      description: type === 'income' ? 'Recebimento previsto' : 'Obrigação prevista', origin: 'Previsão fictícia', amount,
      status: account.id === 'bank' ? 'overdue' : 'pending',
    })
  }
}

export const launchStatusLabels = Object.freeze({ settled: 'Liquidado', pending: 'Em aberto', overdue: 'Vencido' })
export const launchTypeLabels = Object.freeze({ income: 'Receita', expense: 'Despesa' })

export function getLaunchCategories(type) {
  if (!Object.hasOwn(categories, type)) return []
  return categories[type].map(({ label }) => label)
}

export function getFinancialLaunchesDemo({ period = 30, accountId = 'all', type = 'all', extraRows = [] } = {}) {
  const days = getDashboardDemoDays(period)
  if (accountId !== 'all' && !accounts.some(({ id }) => id === accountId)) throw new RangeError('Conta demonstrativa inválida')
  if (type !== 'all' && !Object.hasOwn(launchTypeLabels, type)) throw new RangeError('Tipo demonstrativo inválido')
  const start = dateFor(days[0].day)
  return [...extraRows, ...allRows].filter((row) => row.date >= start && row.date <= snapshotDate &&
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

export function getOpeningBalances() {
  return accounts.map(({ id, label, opening }) => ({ id, label, opening }))
}

export function getCategoryBreakdown(rows, type) {
  if (!Object.hasOwn(categories, type)) throw new RangeError('Tipo demonstrativo inválido')
  return categories[type].map(({ label, color }) => ({ label, color, amount: rows.filter((row) => row.type === type && row.status === 'settled' && row.category === label).reduce((sum, row) => sum + row.amount, 0) }))
}

export function paginateLaunches(rows, page = 1, pageSize = 10) {
  if (!Number.isSafeInteger(page) || !Number.isSafeInteger(pageSize) || pageSize <= 0) throw new RangeError('Paginação inválida')
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize))
  const currentPage = Math.min(Math.max(1, page), pageCount)
  const offset = (currentPage - 1) * pageSize
  return { rows: rows.slice(offset, offset + pageSize), page: currentPage, pageCount, first: rows.length ? offset + 1 : 0, last: Math.min(offset + pageSize, rows.length) }
}
