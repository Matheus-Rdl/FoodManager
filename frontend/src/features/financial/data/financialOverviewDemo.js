/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/financialOverviewDemo.js
 * @module Financial
 * @layer Domain
 * @description EN: Sample financial overview.
 *              PT: Visão geral financeira demonstrativa.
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

import { getTransferTotals } from './movements.js'
import { getDashboardDemo, getDashboardDemoDays } from '../../home/data/dashboardDemo.js'
import { demoAccounts, getFinancialLaunchesDemo, getOpeningBalances, getCategoryBreakdown, summarizeLaunches } from './financialLaunchesDemo.js'

export { demoAccounts }

// A mesma base fictícia alimenta a listagem e os indicadores financeiros.
export function getFinancialOverviewDemo(period = 30, accountId = 'all', extraRows = [], extraAccounts = []) {
  const selected = getDashboardDemo(period)
  const days = getDashboardDemoDays(period)
  const rows = getFinancialLaunchesDemo({ period, accountId, extraRows, extraAccounts })
  const full = getFinancialLaunchesDemo({ period: 30, accountId, extraRows, extraAccounts })
  const { received, paid, result } = summarizeLaunches(rows)
  const { payable, receivable } = summarizeLaunches(full)
  const firstDate = `2026-11-${String(days[0].day).padStart(2, '0')}`
  const prior = full.filter((row) => row.date < firstDate)
  const accounts = getOpeningBalances(extraAccounts).filter(({ id }) => accountId === 'all' || id === accountId).map(({ id, label, opening }) => {
    const previous = summarizeLaunches(prior.filter((row) => row.accountId === id))
    const current = summarizeLaunches(rows.filter((row) => row.accountId === id))
    const initial = opening + previous.result + getTransferTotals(extraRows, id, '2026-11-01', firstDate === '2026-11-01' ? '2026-10-31' : '2026-11-23').net
    return { id, label, opening: initial, balance: initial + current.result + getTransferTotals(extraRows, id, firstDate).net }
  })
  const transfers = getTransferTotals(extraRows, accountId, firstDate)
  const opening = accounts.reduce((sum, row) => sum + row.opening, 0)
  const bars = selected.bars.map((bar, index) => {
    const groupSize = period === 7 ? 1 : 6
    const group = days.slice(index * groupSize, (index + 1) * groupSize)
    const dateFor = (day) => `2026-11-${String(day).padStart(2, '0')}`
    const subset = rows.filter((row) => row.date >= dateFor(group[0].day) && row.date <= dateFor(group.at(-1).day))
    const totals = summarizeLaunches(subset)
    return { label: bar.label, received: totals.received, paid: totals.paid }
  })
  return {
    period, accountId, rangeLabel: selected.rangeLabel, snapshotLabel: '30/11/2026',
    received, paid, result, opening, balance: opening + result + transfers.net, transferIn: transfers.incoming, transferOut: transfers.outgoing, payable, receivable, bars,
    accounts: accounts.map(({ id, label, balance }) => ({ id, label, balance })),
    incomeCategories: getCategoryBreakdown(rows, 'income'), expenseCategories: getCategoryBreakdown(rows, 'expense'),
  }
}
