/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/categoryCatalog.js
 * @module Financial
 * @layer Domain
 * @description EN: Category catalog.
 *              PT: Catálogo de categorias.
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

// IDs estáveis; os nomes existentes são preservados nos registros demonstrativos.
const base = [
  ['income-balcao', 'income', 'Balcão', 58, '#A83F28'],
  ['income-delivery', 'income', 'Delivery', 30, '#D98763'],
  ['income-retirada', 'income', 'Retirada', 12, '#A18B75'],
  ['expense-ingredientes', 'expense', 'Ingredientes', 45, '#A83F28'],
  ['expense-pessoal', 'expense', 'Pessoal', 25, '#D98763'],
  ['expense-fixas', 'expense', 'Despesas fixas', 20, '#A18B75'],
  ['expense-outras', 'expense', 'Outras despesas', 10, '#C9B59F'],
]
export const defaultCategories = Object.freeze(base.map(([id, type, label, share, color]) => Object.freeze({ id, type, label, share, color, parentId: null })))
export const categoryTypes = Object.freeze({ income: 'Receitas', expense: 'Despesas' })
export function getCategoryCatalog(extra = []) { return [...defaultCategories, ...extra] }
export function getRootCategories(type = 'all', extra = []) {
  return getCategoryCatalog(extra).filter((entry) => entry.parentId === null && (type === 'all' || entry.type === type))
}
export function getSubcategories(parentId, extra = []) {
  return getCategoryCatalog(extra).filter((entry) => entry.parentId !== null && entry.parentId === parentId)
}
export const normalizeCategoryName = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ').trim()
export const categoryColor = (index) => ['#735A9C', '#247A80', '#A36A21', '#537C48', '#B45072', '#64748B'][index % 6]
