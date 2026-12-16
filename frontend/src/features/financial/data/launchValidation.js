/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/launchValidation.js
 * @module Financial
 * @layer Domain
 * @description EN: Entry validation.
 *              PT: Validação de lançamentos.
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

import { getRootCategories, getSubcategories } from './categoryCatalog.js'
import { demoAccounts, snapshotDate } from './financialLaunchesDemo.js'
import { demoPaymentMethods } from '../../home/data/dashboardDemo.js'

export const demoStartDate = '2026-11-01'
export const maxAmountCents = 999999999
export const paymentMethods = demoPaymentMethods

export function parseAmountCents(value) {
  if (typeof value !== 'string') return null
  const text = value.trim()
  // Aceita 1234,56 ou 1234.56, sem separador de milhar.
  if (!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(text)) return null
  const [whole, fraction = ''] = text.split(/[,.]/)
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'))
  return Number.isSafeInteger(cents) && cents > 0 && cents <= maxAmountCents ? cents : null
}

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function newLaunchDraft() {
  return { type: 'income', description: '', amount: '', date: snapshotDate, dueDate: snapshotDate, category: '', subcategoryId: '', accountId: '', paymentMethod: '', status: 'settled', notes: '' }
}

export function validateLaunchDraft(draft, availableAccounts = demoAccounts, extraCategories = []) {
  const errors = {}
  const description = typeof draft.description === 'string' ? draft.description.trim() : ''
  const notes = typeof draft.notes === 'string' ? draft.notes.trim() : ''
  const amount = parseAmountCents(draft.amount)
  const account = availableAccounts.find(({ id }) => id === draft.accountId)
  const validType = ['income', 'expense'].includes(draft.type)
  if (!validType) errors.type = 'Selecione receita ou despesa.'
  if (!description || description.length > 120) errors.description = 'Informe uma descrição de até 120 caracteres.'
  if (amount === null) errors.amount = 'Informe um valor positivo, sem separador de milhar, com até 2 casas decimais.'
  if (!isValidDate(draft.date) || draft.date < demoStartDate || draft.date > snapshotDate) errors.date = 'Informe uma data de novembro de 2026 (período fictício).'
  if (!isValidDate(draft.dueDate) || draft.dueDate < draft.date) errors.dueDate = 'Informe um vencimento válido, igual ou posterior ao lançamento.'
  const category = validType && getRootCategories(draft.type, extraCategories).find(({ label }) => label === draft.category)
  if (!category) errors.category = 'Selecione uma categoria válida para o tipo.'
  const subcategory = category && getSubcategories(category.id, extraCategories).find(({ id }) => id === draft.subcategoryId)
  if (draft.subcategoryId && !subcategory) errors.subcategoryId = 'Selecione uma subcategoria pertencente à categoria.'
  if (!account) errors.accountId = 'Selecione uma conta ou caixa.'
  if (!['settled', 'pending'].includes(draft.status)) errors.status = 'Selecione uma situação válida.'
  if ((draft.status === 'settled' || draft.paymentMethod) && !paymentMethods.includes(draft.paymentMethod)) errors.paymentMethod = 'Selecione uma forma de pagamento válida.'
  if (notes.length > 500) errors.notes = 'Use até 500 caracteres.'
  if (Object.keys(errors).length) return { errors, row: null }
  return { errors, row: {
    type: draft.type, description, amount, date: draft.date, dueDate: draft.dueDate,
    settledDate: draft.status === 'settled' ? draft.date : null,
    status: draft.status === 'settled' ? 'settled' : draft.dueDate < snapshotDate ? 'overdue' : 'pending',
    category: category.label, categoryId: category.id, categoryColor: category.color, subcategoryId: subcategory?.id || null, subcategory: subcategory?.label || null, accountId: account.id, accountLabel: account.label,
    paymentMethod: draft.paymentMethod || null, notes, origin: 'Manual · demonstração',
  } }
}
