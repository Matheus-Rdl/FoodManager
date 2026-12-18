/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/model.js
 * @module Catalogs
 * @layer Domain
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.17.0-rc.3
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';

export const types = ['income_category', 'expense_category', 'product_category', 'purchase_category', 'job_function'];
const check = condition => { if (!condition) throw new HttpProblem(422); };
const text = (v, limit) => {
  check(typeof v === 'string' && v.length <= limit && !/\p{Cc}/u.test(v));
  return v.trim().replace(/\s+/gu, ' ');
};
export const normalize = s => s.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/gu,' ').toLocaleLowerCase('pt-BR');

export function catalogRights({ categories, allow }) {
  const rights = [];
  if (categories) {
    rights.push(...types.slice(0, 2));
    if (['catalog.product.create','catalog.product.edit','catalog.product.disable'].every(allow)) rights.push(types[2]);
    if (['catalog.purchase.create','catalog.purchase.edit'].every(allow)) rights.push(types[3]);
  }
  if (allow('settings.read') && allow('catalog.functions')) rights.push(types[4]);
  return rights;
}

// EN: Only editable fields cross the API. PT: Dados históricos ficam sob controle do servidor.
export function prepare(entries, { id, type, value }) {
  check(types.includes(type) && value && typeof value === 'object' && !Array.isArray(value));
  const previous = entries.find(e => e.id === id);
  check(id === null || previous?.type === type);
  const job = type === 'job_function';
  const fields = ['name','description','color','position','active', ...(job ? ['sector'] : ['parentId','expenseId'])];
  check(Object.keys(value).length === fields.length && fields.every(k => Object.hasOwn(value,k)));
  const name = text(value.name,80);
  const description = text(value.description,300);
  check(normalize(name) && normalize(name) !== 'all' && typeof value.active === 'boolean');
  check(typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color));
  check(Number.isInteger(value.position) && value.position >= 1 && value.position <= 9999);
  check(previous || value.active);
  if (!job) {
    check(typeof value.parentId === 'string' && typeof value.expenseId === 'string');
    if (previous) check(previous.parentId === value.parentId);
    if (value.parentId) {
      const parent = entries.find(e => e.id === value.parentId);
      check(parent?.type === type && !parent.parentId && (!value.active || parent.active));
    }
    if (value.expenseId) {
      const expense = entries.find(e => e.id === value.expenseId);
      check(type === 'purchase_category' && expense?.type === 'expense_category' && (!value.active || expense.active));
    }
  }
  if (entries.some(e => e.id !== id && e.type === type && e.parentId === value.parentId &&
      normalize(e.name) === normalize(name))) throw new HttpProblem(409);
  if (previous && !value.active && entries.some(e => e.active && (e.parentId === id || e.expenseId === id))) {
    throw new HttpProblem(409);
  }
  if (job && !value.active && (previous?.primaryCount || previous?.extraCount)) throw new HttpProblem(409);
  const record = { ...value, name, description, type, id: id ?? randomUUID() };
  if (job) {
    record.sector = text(value.sector,80);
    // EN: Preserve stored suggestions for rollback. PT: Manter o legado sem usá-lo para conceder acesso.
    record.profile = previous?.profile ?? '';
  }
  const action = !previous ? 'created' : previous.active === record.active ? 'edited' : record.active ? 'enabled' : 'disabled';
  return { record, action };
}
