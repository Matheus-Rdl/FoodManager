/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/movements.js
 * @module Financial
 * @layer Domain
 * @description EN: Account movements.
 *              PT: Movimentações de contas.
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

import { getAccountCatalog, getFinancialLaunchesDemo, snapshotDate, summarizeLaunches } from './financialLaunchesDemo.js'
import { parseAmountCents } from './launchValidation.js'
import { normalizeSearch } from './launchFilters.js'

// Uma transferência é um evento único e atômico em memória; as duas pontas são projeções.
export function getTransferTotals(extraRows = [], accountId = 'all', start = '2026-11-01', end = snapshotDate) {
  let incoming = 0, outgoing = 0
  for (const row of extraRows) {
    if (row.type !== 'transfer' || row.date < start || row.date > end) continue
    if (accountId === 'all' || row.destinationId === accountId) incoming += row.amount
    if (accountId === 'all' || row.sourceId === accountId) outgoing += row.amount
  }
  return { incoming, outgoing, net: incoming - outgoing }
}

export function newTransferDraft() {
  return { sourceId: '', destinationId: '', amount: '', notes: '' }
}

export function validateTransferDraft(draft, extraAccounts = [], extraRows = []) {
  const accounts = getAccountCatalog(extraAccounts)
  const source = accounts.find((account) => account.id === draft?.sourceId)
  const destination = accounts.find((account) => account.id === draft?.destinationId)
  const amount = parseAmountCents(draft?.amount)
  const notes = typeof draft?.notes === 'string' ? draft.notes.trim() : ''
  const errors = {}
  if (!source) errors.sourceId = 'Selecione uma conta de origem válida.'
  if (!destination) errors.destinationId = 'Selecione uma conta de destino válida.'
  else if (source?.id === destination.id) errors.destinationId = 'A conta de destino deve ser diferente da origem.'
  if (amount === null) errors.amount = 'Informe um valor positivo, com até duas casas decimais e sem separador de milhar.'
  else if (source) {
    const rows = getFinancialLaunchesDemo({ accountId: source.id, extraRows, extraAccounts })
    const balance = source.opening + summarizeLaunches(rows).result + getTransferTotals(extraRows, source.id).net
    if (amount > balance) errors.amount = 'Saldo insuficiente na conta de origem.'
  }
  if (notes.length > 500) errors.notes = 'Use até 500 caracteres.'
  if (Object.keys(errors).length) return { errors, row: null }
  return { errors, row: { type: 'transfer', status: 'settled', date: snapshotDate, settledDate: snapshotDate, amount,
    sourceId: source.id, sourceLabel: source.label, destinationId: destination.id, destinationLabel: destination.label,
    description: 'Transferência entre contas', notes, origin: 'Transferência · demonstração' } }
}

export function validateTransferReversal(id, extraAccounts = [], extraRows = []) {
  const original = extraRows.find((row) => row.id === id && row.type === 'transfer' && !row.reversalOf)
  if (!original || extraRows.some((row) => row.reversalOf === id)) return { errors: { transfer: 'Transferência inexistente, já estornada ou não reversível.' }, row: null }
  const result = validateTransferDraft({ sourceId: original.destinationId, destinationId: original.sourceId,
    amount: (original.amount / 100).toFixed(2), notes: `Estorno de ${id}` }, extraAccounts, extraRows)
  if (!result.row) return result
  return { errors: {}, row: { ...result.row, description: 'Estorno de transferência', reversalOf: id } }
}

export function getMovementRows({ period = 30, accountId = 'all', extraAccounts = [], extraRows = [] } = {}) {
  const launches = getFinancialLaunchesDemo({ period, accountId, extraRows, extraAccounts }).filter((row) => row.status === 'settled')
    .map((row) => ({ ...row, direction: row.type === 'income' ? 'in' : 'out', movementType: row.type, reference: row.obligationId || row.id }))
  const start = period === 7 ? '2026-11-24' : '2026-11-01'
  const reversed = new Set(extraRows.filter((row) => row.type === 'transfer' && row.reversalOf).map((row) => row.reversalOf))
  const transfers = extraRows.filter((row) => row.type === 'transfer' && row.date >= start && row.date <= snapshotDate).flatMap((row) => [
    { ...row, id: `${row.id}-out`, reference: row.id, accountId: row.sourceId, accountLabel: row.sourceLabel, counterpart: row.destinationLabel, direction: 'out', movementType: 'transfer', reversed: reversed.has(row.id) },
    { ...row, id: `${row.id}-in`, reference: row.id, accountId: row.destinationId, accountLabel: row.destinationLabel, counterpart: row.sourceLabel, direction: 'in', movementType: 'transfer', reversed: reversed.has(row.id) },
  ]).filter((row) => accountId === 'all' || row.accountId === accountId)
  return [...launches, ...transfers].sort((a, b) => b.date.localeCompare(a.date) || Number(b.movementType === 'transfer') - Number(a.movementType === 'transfer') || (a.movementType === 'transfer' && b.movementType === 'transfer' ? b.reference.localeCompare(a.reference, 'pt-BR', { numeric: true }) : a.reference.localeCompare(b.reference, 'pt-BR', { numeric: true })) || a.id.localeCompare(b.id))
}

export function filterMovements(rows, { type = 'all', query = '' } = {}) {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean)
  return rows.filter((row) => (type === 'all' || row.movementType === type) && terms.every((term) => normalizeSearch([row.description, row.accountLabel, row.counterpart, row.reference, row.category, row.notes].join(' ')).includes(term)))
}

export function summarizeMovements(rows) {
  return rows.reduce((total, row) => {
    if (row.direction === 'in') total.incoming += row.amount
    else total.outgoing += row.amount
    total.net = total.incoming - total.outgoing
    return total
  }, { incoming: 0, outgoing: 0, net: 0 })
}
