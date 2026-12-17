/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/categorySession.js
 * @module Financial
 * @layer Domain
 * @description EN: In-memory categories.
 *              PT: Categorias em memória.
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

import { categoryTypes, categoryColor, getCategoryCatalog, normalizeCategoryName } from './categoryCatalog.js'

export const newCategoryDraft = (type = 'expense', parentId = '') => ({ label: '', type, parentId })
export function validateCategoryDraft(draft, extra = []) {
  const errors = {}
  const label = typeof draft?.label === 'string' ? draft.label.trim().replace(/\s+/g, ' ') : ''
  const type = draft?.type
  const parentId = draft?.parentId === '' || draft?.parentId == null ? null : draft.parentId
  const catalog = getCategoryCatalog(extra)
  const parent = catalog.find((entry) => entry.id === parentId && entry.parentId === null)
  if (!Object.hasOwn(categoryTypes, type)) errors.type = 'Selecione um tipo válido.'
  if (parentId !== null && (!parent || parent.type !== type)) errors.parentId = 'Selecione uma categoria principal do mesmo tipo.'
  if (!label || label.length > 80) errors.label = 'Informe um nome de até 80 caracteres.'
  else if (parentId === null && normalizeCategoryName(label) === 'all') errors.label = 'Nome reservado pelo sistema.'
  else if (catalog.some((entry) => entry.parentId === parentId && normalizeCategoryName(entry.label) === normalizeCategoryName(label))) errors.label = 'Já existe uma classificação com esse nome neste nível.'
  return Object.keys(errors).length ? { errors, category: null } : { errors, category: { label, type, parentId, color: parent?.color || categoryColor(extra.filter((entry) => entry.parentId === null).length) } }
}
export function createCategorySession() {
  let entries = Object.freeze([])
  let nextId = 1
  const listeners = new Set()
  return {
    reset() {
      entries = Object.freeze([])
      nextId = 1
      for (const listener of listeners) listener()
    },
    getSnapshot: () => entries,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    add(draft) {
      const { errors, category } = validateCategoryDraft(draft, entries)
      if (!category) return { errors, category: null }
      const saved = Object.freeze({ ...category, id: `manual-category-${nextId++}` })
      entries = Object.freeze([...entries, saved])
      for (const listener of listeners) listener()
      return { errors, category: saved }
    },
  }
}
export const categorySession = createCategorySession()
