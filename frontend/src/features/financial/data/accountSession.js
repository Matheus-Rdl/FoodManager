/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/accountSession.js
 * @module Financial
 * @layer Domain
 * @description EN: In-memory accounts.
 *              PT: Contas em memória.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { getTransferTotals } from './movements.js'
import { getAccountCatalog, getFinancialLaunchesDemo, summarizeLaunches } from './financialLaunchesDemo.js'

export const accountTypes = Object.freeze({ bank: 'Conta bancária', payment: 'Conta de pagamentos', cash: 'Caixa físico' })
export const accountOpeningDate = '2026-11-01'
export const newAccountDraft = () => ({ label: '', type: 'bank', opening: '0,00' })

function normalizeName(value) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ').trim()
}

// Saldo de abertura não é receita. Contas bancárias e de pagamento podem iniciar negativas.
export function parseOpeningCents(value) {
  if (typeof value !== 'string' || !/^-?\d{1,7}(?:[,.]\d{1,2})?$/.test(value.trim())) return null
  const text = value.trim()
  const [whole, fraction = ''] = text.replace(/^-/, '').split(/[,.]/)
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return cents === 0 ? 0 : text.startsWith('-') ? -cents : cents
}

export function validateAccountDraft(draft, extraAccounts = []) {
  const errors = {}
  const label = typeof draft?.label === 'string' ? draft.label.trim().replace(/\s+/g, ' ') : ''
  const type = draft?.type
  const opening = parseOpeningCents(draft?.opening)
  if (!label || label.length > 80) errors.label = 'Informe um nome de até 80 caracteres.'
  else if (getAccountCatalog(extraAccounts).some((account) => normalizeName(account.label) === normalizeName(label))) errors.label = 'Já existe uma conta com esse nome.'
  if (!Object.hasOwn(accountTypes, type)) errors.type = 'Selecione um tipo de conta válido.'
  if (opening === null) errors.opening = 'Informe um saldo válido, sem separador de milhar, com até duas casas decimais.'
  else if (type === 'cash' && opening < 0) errors.opening = 'O saldo inicial de um caixa físico não pode ser negativo.'
  return Object.keys(errors).length ? { errors, account: null } : { errors, account: { label, type, opening } }
}

export function createAccountSession() {
  let accounts = Object.freeze([])
  let nextId = 1
  const listeners = new Set()
  return {
    reset() {
      accounts = Object.freeze([])
      nextId = 1
      for (const listener of listeners) listener()
    },
    getSnapshot: () => accounts,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    add(draft) {
      const { errors, account } = validateAccountDraft(draft, accounts)
      if (!account) return { errors, account: null }
      const saved = Object.freeze({ ...account, id: `manual-account-${nextId++}` })
      accounts = Object.freeze([...accounts, saved])
      for (const listener of listeners) listener()
      return { errors, account: saved }
    },
  }
}
export const accountSession = createAccountSession()

// Calcula a posição na data fixa da demonstração, sem confundir previsão e caixa.
export function getAccountsView(extraAccounts = [], extraRows = []) {
  const rows = getFinancialLaunchesDemo({ extraAccounts, extraRows })
  const accounts = getAccountCatalog(extraAccounts).map((account) => {
    const totals = summarizeLaunches(rows.filter((row) => row.accountId === account.id))
    const transfers = getTransferTotals(extraRows, account.id)
    return { ...account, ...totals, transferIn: transfers.incoming, transferOut: transfers.outgoing, balance: account.opening + totals.result + transfers.net }
  })
  return { accounts, balance: accounts.reduce((sum, account) => sum + account.balance, 0),
    opening: accounts.reduce((sum, account) => sum + account.opening, 0),
    negativeCount: accounts.filter((account) => account.balance < 0).length }
}
