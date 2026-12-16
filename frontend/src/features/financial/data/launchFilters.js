/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/launchFilters.js
 * @module Financial
 * @layer Domain
 * @description EN: Entry filters.
 *              PT: Filtros de lançamentos.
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

import { getLaunchCategories, launchStatusLabels, launchTypeLabels } from './financialLaunchesDemo.js'

export const launchSortOptions = Object.freeze([
  { value: 'date-desc', label: 'Mais recentes' },
  { value: 'date-asc', label: 'Mais antigos' },
  { value: 'amount-desc', label: 'Maior valor' },
  { value: 'amount-asc', label: 'Menor valor' },
  { value: 'due-asc', label: 'Vencimento mais próximo' },
  { value: 'description-asc', label: 'Descrição (A–Z)' },
])

export function newLaunchFilters() {
  return { query: '', status: 'all', category: 'all', subcategoryId: 'all', origin: 'all', sort: 'date-desc' }
}

export function categoriesForFilter(type = 'all', extraCategories = []) {
  return type === 'all' ? [...new Set([...getLaunchCategories('income', extraCategories), ...getLaunchCategories('expense', extraCategories)])] : getLaunchCategories(type, extraCategories)
}

export function normalizeSearch(value) {
  return String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function filterLaunchRows(rows, filters = {}) {
  const { query, status, category, subcategoryId, origin, sort } = { ...newLaunchFilters(), ...filters }
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean)
  const comparators = {
    'date-desc': (a, b) => b.date.localeCompare(a.date),
    'date-asc': (a, b) => a.date.localeCompare(b.date),
    'amount-desc': (a, b) => b.amount - a.amount,
    'amount-asc': (a, b) => a.amount - b.amount,
    'due-asc': (a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'),
    'description-asc': (a, b) => a.description.localeCompare(b.description, 'pt-BR', { sensitivity: 'base' }),
  }
  if (!Object.hasOwn(comparators, sort)) throw new RangeError('Ordenação inválida')
  return rows.filter((row) => {
    if (status !== 'all' && row.status !== status) return false
    if (category !== 'all' && row.category !== category) return false
    if (subcategoryId !== 'all' && row.subcategoryId !== subcategoryId) return false
    if (origin !== 'all' && row.origin !== origin) return false
    if (!terms.length) return true
    const haystack = normalizeSearch([row.description, row.category, row.subcategory, row.accountLabel, row.origin, row.paymentMethod, row.notes, launchTypeLabels[row.type], launchStatusLabels[row.status]].filter(Boolean).join(' '))
    return terms.every((term) => haystack.includes(term))
  }).sort((a, b) => comparators[sort](a, b) || b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
}
