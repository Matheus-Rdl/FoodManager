/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/financialEvolution.js
 * @module Financial
 * @layer Domain
 * @description EN: Financial trends.
 *              PT: Evolução financeira.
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

import { getFinancialLaunchesDemo, summarizeLaunches, getCategoryBreakdown } from './financialLaunchesDemo.js'

export const evolutionPeriods = Object.freeze([7, 15, 30])
const dateFor = (day) => `2026-11-${String(day).padStart(2, '0')}`
const shortDate = (day) => `${String(day).padStart(2, '0')}/11`
const rangeLabel = (start, end) => `${shortDate(start)} a ${shortDate(end)}/2026`

// Comparação somente com uma base positiva. Zero ou resultado anterior negativo
// não permite uma taxa de crescimento interpretável; a diferença em reais permanece.
export function compareAmounts(current, previous) {
  if (previous === null) return { difference: null, rate: null }
  return { difference: current - previous, rate: previous > 0 ? (current - previous) / previous : null }
}

function summarizePeriod(rows, start, end, groupSize) {
  const selected = rows.filter((row) => row.date >= dateFor(start) && row.date <= dateFor(end))
  const { received, paid, result } = summarizeLaunches(selected)
  const bars = []
  for (let first = start; first <= end; first += groupSize) {
    const last = Math.min(end, first + groupSize - 1)
    const subset = selected.filter((row) => row.date >= dateFor(first) && row.date <= dateFor(last))
    const totals = summarizeLaunches(subset)
    bars.push({ label: first === last ? shortDate(first) : `${first}–${last}/11`, received: totals.received, paid: totals.paid })
  }
  const origins = new Map()
  for (const row of selected) {
    const label = row.origin || 'Não informada'
    const entry = origins.get(label) || { label, received: 0, paid: 0 }
    entry[row.type === 'income' ? 'received' : 'paid'] += row.amount
    origins.set(label, entry)
  }
  return {
    start: dateFor(start), end: dateFor(end), rangeLabel: rangeLabel(start, end), received, paid, result,
    cashMargin: received > 0 ? result / received : null,
    expenseRatio: received > 0 ? paid / received : null,
    bars, incomeCategories: getCategoryBreakdown(selected, 'income'), expenseCategories: getCategoryBreakdown(selected, 'expense'),
    origins: [...origins.values()].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
  }
}

export function compareCategories(current, previous = null) {
  const labels = new Set([...current, ...(previous || [])].map(({ label }) => label))
  const now = new Map(current.map(({ label, amount }) => [label, amount]))
  const before = new Map((previous || []).map(({ label, amount }) => [label, amount]))
  return [...labels].map((label) => {
    const amount = now.get(label) || 0
    const previousAmount = previous === null ? null : before.get(label) || 0
    return { label, amount, previousAmount, ...compareAmounts(amount, previousAmount) }
  }).filter(({ amount, previousAmount }) => amount > 0 || previousAmount > 0)
    .sort((a, b) => b.amount - a.amount || (b.previousAmount || 0) - (a.previousAmount || 0) || a.label.localeCompare(b.label, 'pt-BR'))
}

// A base disponível cobre novembro/2026. Não gera outubro artificialmente.
// Somente lançamentos liquidados, incluindo baixas vinculadas; não inclui saldo
// inicial, obrigações pendentes, transferências nem estornos de transferências.
export function getFinancialEvolution({ period = 30, accountId = 'all', extraRows = [], extraAccounts = [] } = {}) {
  if (!evolutionPeriods.includes(period)) throw new RangeError('Período de evolução inválido')
  const rows = getFinancialLaunchesDemo({ period: 30, accountId, extraRows, extraAccounts }).filter(({ status }) => status === 'settled')
  const start = 31 - period
  const groupSize = period === 7 ? 1 : period === 15 ? 3 : 6
  const current = summarizePeriod(rows, start, 30, groupSize)
  const previous = period === 30 ? null : summarizePeriod(rows, start - period, start - 1, groupSize)
  const comparison = Object.fromEntries(['received', 'paid', 'result'].map((key) => [key, compareAmounts(current[key], previous ? previous[key] : null)]))
  return { current, previous, comparison,
    incomeComparison: compareCategories(current.incomeCategories, previous?.incomeCategories ?? null),
    expenseComparison: compareCategories(current.expenseCategories, previous?.expenseCategories ?? null),
  }
}
