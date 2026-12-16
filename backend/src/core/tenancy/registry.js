/* ERP COMPANY — FOODMANAGER
 * @file src/core/tenancy/registry.js
 * @module Tenancy
 * @layer Infrastructure
 * @description EN: Validate a server-side development registry.
 *              PT: Valida registro empresarial local no servidor.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | INIT | Local registry / Registro local
 */

const ID = /^[a-z][a-z0-9_]{0,31}$/;
const invalid = () => new Error('Invalid FoodManager test company registry.');
const validText = value => typeof value === 'string' && value.length > 0 && value.length <= 1024;

/* EN: Only approved synthetic databases on a dedicated local instance.
 * PT: Somente bancos sintéticos aprovados em instância local exclusiva.
 */
export function readCompanyRegistry(raw = '[]') {
  let data;
  try { data = JSON.parse(raw); } catch { throw invalid(); }
  if (!Array.isArray(data) || data.length > 8) throw invalid();
  const ids = new Set(), users = new Set(), passwords = new Set();
  const records = new Map();
  for (const record of data) {
    if (!record || typeof record !== 'object' || Array.isArray(record) ||
        Object.keys(record).sort().join(',') !== 'id,password,username') throw invalid();
    const { id, username, password } = record;
    if (typeof id !== 'string' || !ID.test(id) || !validText(username) ||
        !ID.test(username) || !validText(password) ||
        ids.has(id) || users.has(username) || passwords.has(password)) throw invalid();
    ids.add(id); users.add(username); passwords.add(password);
    records.set(id, Object.freeze({ id, database: `foodmanager_test_${id}`, username, password }));
  }
  return Object.freeze({
    ids: Object.freeze([...ids]),
    lookup(id) { return records.get(id); }
  });
}
