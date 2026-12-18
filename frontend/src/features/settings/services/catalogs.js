/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/services/catalogs.js
 * @module Catalogs
 * @layer Service
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

export const titles = {
  income_category: 'Receitas', expense_category: 'Despesas', product_category: 'Produtos',
  purchase_category: 'Compras', job_function: 'Funções',
}
export const profiles = {
  '': 'Nenhum', attendant: 'Atendimento', reception: 'Recepção', production: 'Produção', courier: 'Entregador',
}
export const suggestions = {
  income_category: ['Vendas', 'Outras receitas'],
  expense_category: ['Pessoal', 'Infraestrutura', 'Ingredientes', 'Embalagens', 'Limpeza'],
  product_category: ['Tradicionais', 'Especiais', 'Doces', 'Bebidas'],
  purchase_category: ['Ingredientes', 'Embalagens', 'Limpeza'],
  job_function: ['Atendente', 'Caixa', 'Recepcionista', 'Garçom', 'Cozinheiro', 'Auxiliar de cozinha',
    'Pasteleiro', 'Motoboy', 'Auxiliar de limpeza', 'Auxiliar administrativo', 'Gerente', 'Gestor', 'Proprietário'],
}

export const normalized = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR').trim().replace(/\s+/gu, ' ')
export const ordered = rows => [...rows].sort((a,b) => a.position - b.position || a.name.localeCompare(b.name, 'pt-BR'))
export function draftFor(type, list, item, name = '', parentId = '') {
  const defaults = { name, active: true, color: list.find(r => r.id === parentId)?.color ?? '#a83f28',
    position: Math.min(9999, 1 + Math.max(0,...list.filter(r => (r.parentId ?? '') === parentId).map(r => r.position))),
    description: '', ...(type === 'job_function' ? { sector:'', profile:'' } : { parentId, expenseId:'' }) }
  return item ? Object.fromEntries(Object.keys(defaults).map(k => [k,item[k]])) : defaults
}
export function visibleRows(rows, query, status, sector) {
  const result = rows.filter(row => (status === 'all' || row.active === (status === 'active')) &&
    (!sector || normalized(row.sector ?? '') === normalized(sector)) &&
    normalized(row.name + ' ' + row.description + ' ' + (row.sector ?? '')).includes(normalized(query)))
  const matches = new Set(result.map(row => row.id))
  return ordered(rows.filter(r => !r.parentId)).flatMap(parent => [
    ...(matches.has(parent.id) ? [parent] : []), ...ordered(result.filter(row => row.parentId === parent.id)),
  ])
}

export async function catalogs(payload, signal = AbortSignal.timeout(12000)) {
  const response = await fetch('/api/v1/catalogs', {
    signal, credentials:'same-origin', cache:'no-store', redirect:'error',
    ...(payload ? { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) } : {}),
  })
  if (!response.ok) throw Object.assign(new Error('catalogs'), {status:response.status})
  return (await response.json()).data
}

export function financialOptions(entries) {
  return ordered(entries.filter(e => e.active && ['income_category','expense_category'].includes(e.type)))
    .map(e => ({id:e.id, label:e.name, type:e.type.split('_')[0], color:e.color, parentId:e.parentId || null}))
}
