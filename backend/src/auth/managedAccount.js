/* ERP COMPANY — FOODMANAGER
 * @file src/auth/managedAccount.js
 * @module Authentication
 * @layer Domain
 * @description EN: Managed account authorization / PT: Autorização de contas gerenciadas
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-19
 * @lastModified 2026-12-19
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.18.0-rc.2
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Shared account policy / Política compartilhada de contas
 */
import { permission } from './permissions.js';

export const validJobGrants = actions => Array.isArray(actions) &&
  new Set(actions).size === actions.length && actions.every(key => typeof key === 'string' && permission(key)?.delegate);

// EN: Never reinterpret privileged or legacy accounts as managed accounts.
// PT: Nunca reinterpretar contas privilegiadas ou legadas como gerenciadas.
export function managedBinding(account, { company, unit }) {
  if (account?.managedAccount !== true || account.company !== company || account.member !== true ||
      typeof account.active !== 'boolean' || !Array.isArray(account.units) ||
      account.units.length !== 1 || account.units[0] !== unit ||
      !Array.isArray(account.access) || account.access.length !== 1) return null;
  const binding = account.access[0];
  if (binding?.unit !== unit || !Array.isArray(binding.roles) || binding.roles.length !== 0 ||
      !Array.isArray(binding.custom) || binding.custom.length !== 0 ||
      !Array.isArray(binding.denials) || !binding.denials.every(key => typeof key === 'string' && key.trim()) ||
      !validJobGrants(binding.grants)) return null;
  return binding;
}

// EN: Stored grants are validated structurally; current rights determine authority.
// PT: Concessões armazenadas são validadas estruturalmente; direitos atuais determinam a autoridade.
export function canManageProfessionalAccount(account, ctx, id, actions) {
  return ctx.manageJobs === true && ctx.actor !== id && account?.actor === id &&
    !!managedBinding(account, ctx) && validJobGrants(actions) && actions.every(key => ctx.allow(key));
}

// EN: Serialize account creation and primary-job edits in the local server process.
// PT: Serializar criação de conta e edição da função principal no processo local.
// EN: This does not replace distributed coordination for a future multi-process deployment.
// PT: Não substitui coordenação distribuída em uma futura implantação com vários processos.
const pending = new Map();
export async function withPersonAccess(company, id, operation) {
  const key = JSON.stringify([company, id]);
  const previous = pending.get(key);
  let release;
  const turn = new Promise(resolve => { release = resolve; });
  pending.set(key, turn);
  try {
    await previous;
    return await operation();
  } finally {
    release();
    if (pending.get(key) === turn) pending.delete(key);
  }
}
