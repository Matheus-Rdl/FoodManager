/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/obligations.js
 * @module Financial
 * @layer Domain
 * @description EN: Payables and receivables.
 *              PT: Contas a pagar e a receber.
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

import { getRawFinancialLaunchesDemo, snapshotDate } from './financialLaunchesDemo.js'
import { isValidDate, parseAmountCents, paymentMethods } from './launchValidation.js'
import { normalizeSearch } from './launchFilters.js'

export const obligationStatusLabels = Object.freeze({ pending: 'Em aberto', overdue: 'Vencido', settled: 'Quitado' })

// Obrigações são previsões; somente suas baixas movimentam caixa.
export function getObligations(extraRows = []) {
  const raw = getRawFinancialLaunchesDemo(extraRows)
  const history = new Map()
  for (const row of raw) {
    if (!row.obligationId || row.status !== 'settled' || row.date > snapshotDate) continue
    const payments = history.get(row.obligationId) || []
    payments.push(row)
    history.set(row.obligationId, payments)
  }
  return raw.filter((row) => ['pending', 'overdue'].includes(row.status) && row.date <= snapshotDate).map((row) => {
    const payments = (history.get(row.id) || []).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
    const paidAmount = payments.reduce((total, payment) => total + payment.amount, 0)
    const remaining = row.amount - paidAmount
    return { ...row, payments, paidAmount, remaining, status: remaining === 0 ? 'settled' : row.dueDate < snapshotDate ? 'overdue' : 'pending' }
  }).sort((a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id))
}

export function filterObligations(rows, { type, accountId = 'all', status = 'all', query = '' } = {}) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean)
  return rows.filter((row) => {
    if (type && row.type !== type) return false
    if (accountId !== 'all' && row.accountId !== accountId) return false
    if (status === 'partial' ? !(row.paidAmount > 0 && row.remaining > 0) : status !== 'all' && row.status !== status) return false
    const text = normalizeSearch([row.description, row.category, row.subcategory, row.accountLabel, row.notes].join(' '))
    return terms.every((term) => text.includes(term))
  })
}

export function summarizeObligations(rows) {
  return rows.reduce((total, row) => ({
    original: total.original + row.amount,
    settled: total.settled + row.paidAmount,
    remaining: total.remaining + row.remaining,
    overdue: total.overdue + (row.status === 'overdue' ? row.remaining : 0),
  }), { original: 0, settled: 0, remaining: 0, overdue: 0 })
}

export function newSettlementDraft(obligation) {
  return { amount: (obligation.remaining / 100).toFixed(2).replace('.', ','), date: snapshotDate, paymentMethod: '', notes: '' }
}

export function validateSettlementDraft(obligationId, draft, extraRows = []) {
  const obligation = getObligations(extraRows).find((row) => row.id === obligationId)
  const errors = {}
  if (!obligation || obligation.remaining <= 0) return { errors: { obligation: 'Obrigação inexistente ou já quitada.' }, row: null }
  const amount = parseAmountCents(draft?.amount)
  const notes = typeof draft?.notes === 'string' ? draft.notes.trim() : ''
  if (amount === null || amount > obligation.remaining) errors.amount = 'Informe um valor positivo que não ultrapasse o saldo em aberto.'
  if (!isValidDate(draft?.date) || draft.date < obligation.date || draft.date > snapshotDate) errors.date = 'Informe uma data entre a origem da obrigação e 30/11/2026.'
  if (!paymentMethods.includes(draft?.paymentMethod)) errors.paymentMethod = 'Selecione uma forma de pagamento válida.'
  if (notes.length > 500) errors.notes = 'Use até 500 caracteres.'
  if (Object.keys(errors).length) return { errors, row: null }
  return { errors, row: {
    obligationId, type: obligation.type, description: `Baixa · ${obligation.description}`,
    amount, date: draft.date, settledDate: draft.date, dueDate: obligation.dueDate, status: 'settled',
    accountId: obligation.accountId, accountLabel: obligation.accountLabel,
    category: obligation.category, categoryId: obligation.categoryId, categoryColor: obligation.categoryColor,
    subcategory: obligation.subcategory, subcategoryId: obligation.subcategoryId,
    paymentMethod: draft.paymentMethod, notes, origin: 'Baixa de obrigação · demonstração',
  } }
}
