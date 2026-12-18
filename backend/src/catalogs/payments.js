/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/payments.js
 * @module Catalogs
 * @layer Domain
 * @description EN: Payment methods and terminals / PT: Meios de pagamento e maquininhas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.14.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 */

import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
import { normalize } from './model.js';

const methods = ['cash', 'pix', 'credit', 'debit'];
const channels = ['dineIn', 'takeaway', 'delivery'];
const requireValid = ok => { if (!ok) throw new HttpProblem(422); };
const conflict = condition => { if (condition) throw new HttpProblem(409); };
function clean(value, max, required = true) {
  requireValid(typeof value === 'string' && value.length <= max && !/\p{Cc}/u.test(value));
  const result = value.trim().replace(/\s+/gu, ' ');
  requireValid(!required || normalize(result).length > 0);
  return result;
}
function selection(values, allowed) {
  requireValid(Array.isArray(values) && values.length && values.every(v => allowed.includes(v)) &&
    new Set(values).size === values.length);
  return [...values];
}

// EN: Only explicit settings are persisted. PT: Um tipo financeiro por unidade, sem trocar a identidade.
export function paymentChange(kind, entries, { id, value }, allow) {
  const terminal = kind === 'terminals';
  const previous = entries.find(e => e.id === id);
  const fields = terminal ? ['code','operator','model','serial','notes','accepted','uses'] : ['method','position','channels'];
  const keys = [...fields,'name','active'];
  requireValid(keys.length === Object.keys(value).length && keys.every(k => Object.hasOwn(value,k)));
  requireValid(id === null || previous);
  requireValid(typeof value.active === 'boolean' && (previous || value.active));
  const toggle = previous && previous.active !== value.active;
  const action = !previous ? 'created' : !toggle ? 'edited' : value.active ? 'enabled' : 'disabled';
  const permission = terminal ? (previous ? 'terminal.edit' : 'terminal.create') : 'payment.configure';
  if (!allow(permission) || (action === 'disabled' && !allow(terminal ? 'terminal.disable' : 'payment.disable'))) {
    throw new HttpProblem(403);
  }
  const record = { id:id ?? randomUUID(), name:clean(value.name,80), active:value.active };
  if (terminal) {
    const code = clean(value.code,32).toUpperCase();
    requireValid(/^[A-Z0-9][A-Z0-9._-]{0,31}$/.test(code));
    // EN: Reserve all retired codes. PT: Preservar códigos anteriores, inclusive de itens inativos.
    const codes = [...new Set([...(previous?.codes ?? []),code])];
    conflict(entries.some(e => e.id !== id && e.codes.includes(code)));
    Object.assign(record, { code, codes, operator:clean(value.operator,80), model:clean(value.model,80,false),
      serial:clean(value.serial,80,false), notes:clean(value.notes,300,false),
      accepted:selection(value.accepted,['credit','debit']), uses:selection(value.uses,['counter','delivery']) });
  } else {
    requireValid(methods.includes(value.method) && (!previous || value.method === previous.method));
    requireValid(Number.isInteger(value.position) && value.position >= 1 && value.position <= 9999);
    conflict(entries.some(e => e.id !== id && (e.method === value.method || normalize(e.name) === normalize(record.name))));
    Object.assign(record,{ method:value.method, position:value.position, channels:selection(value.channels,channels) });
  }
  return { record, action };
}
