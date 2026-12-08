import { getDashboardDemo } from '../../home/data/dashboardDemo.js'

// Cenário sintético compartilhado com a Visão Geral; valores em centavos.
// Não é um extrato, não há persistência, nem integração com contas reais.
const accounts = Object.freeze([
  Object.freeze({ id: 'bank', label: 'Conta bancária', incomeShare: 55, expenseShare: 60, opening: 500000, payable: 285000, receivable: 120000 }),
  Object.freeze({ id: 'card', label: 'Conta de pagamentos', incomeShare: 35, expenseShare: 25, opening: 300000, payable: 95000, receivable: 236000 }),
  Object.freeze({ id: 'cash', label: 'Caixa físico', incomeShare: 10, expenseShare: 15, opening: 150000, payable: 48000, receivable: 0 }),
])

export const demoAccounts = Object.freeze(accounts.map(({ id, label }) => Object.freeze({ id, label })))

const incomeCategories = [
  { label: 'Balcão', share: 58, color: '#A83F28' },
  { label: 'Delivery', share: 30, color: '#D98763' },
  { label: 'Retirada', share: 12, color: '#A18B75' },
]
const expenseCategories = [
  { label: 'Ingredientes', share: 45, color: '#A83F28' },
  { label: 'Pessoal', share: 25, color: '#D98763' },
  { label: 'Despesas fixas', share: 20, color: '#A18B75' },
  { label: 'Outras despesas', share: 10, color: '#C9B59F' },
]

function allocate(total, entries, key) {
  let remaining = total
  return entries.map((entry, index) => {
    const amount = index === entries.length - 1 ? remaining : Math.floor(total * entry[key] / 100)
    remaining -= amount
    return amount
  })
}

function accountAmounts(received, paid) {
  const incomes = allocate(received, accounts, 'incomeShare')
  const expenses = allocate(paid, accounts, 'expenseShare')
  return accounts.map((account, index) => ({ ...account, received: incomes[index], paid: expenses[index] }))
}

function sum(rows, key) {
  return rows.reduce((total, row) => total + row[key], 0)
}

function breakdown(rows, key, categories) {
  const amounts = categories.map(() => 0)
  for (const row of rows) {
    allocate(row[key], categories, 'share').forEach((amount, index) => { amounts[index] += amount })
  }
  return categories.map(({ label, color }, index) => ({ label, color, amount: amounts[index] }))
}

export function getFinancialOverviewDemo(period = 30, accountId = 'all') {
  if (accountId !== 'all' && !accounts.some(({ id }) => id === accountId)) throw new RangeError('Conta demonstrativa inválida')
  const selected = getDashboardDemo(period)
  const full = getDashboardDemo(30)
  const previous = accountAmounts(full.received - selected.received, full.paid - selected.paid)
  const include = (row) => accountId === 'all' || row.id === accountId
  const rows = accountAmounts(selected.received, selected.paid).map((row, index) => {
    const opening = row.opening + previous[index].received - previous[index].paid
    return { ...row, opening, balance: opening + row.received - row.paid }
  }).filter(include)
  const received = sum(rows, 'received')
  const paid = sum(rows, 'paid')
  const bars = selected.bars.map((bar) => {
    const subset = accountAmounts(bar.received, bar.paid).filter(include)
    return { label: bar.label, received: sum(subset, 'received'), paid: sum(subset, 'paid') }
  })
  return {
    period, accountId, rangeLabel: selected.rangeLabel, snapshotLabel: '30/11/2026',
    received, paid, result: received - paid, opening: sum(rows, 'opening'), balance: sum(rows, 'balance'),
    payable: sum(rows, 'payable'), receivable: sum(rows, 'receivable'),
    bars, accounts: rows.map(({ id, label, balance }) => ({ id, label, balance })),
    incomeCategories: breakdown(rows, 'received', incomeCategories),
    expenseCategories: breakdown(rows, 'paid', expenseCategories),
  }
}
