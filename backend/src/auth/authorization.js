/* ERP COMPANY — FOODMANAGER
 * @file src/auth/authorization.js
 * @module Authentication
 * @layer Domain
 * @description EN: Scoped decisions.
 *              PT: Decisões por escopo.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.7.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
 */

import { permission } from './permissions.js';

const identifier = value => typeof value === 'string' && Boolean(value.trim());
const list = value => Array.isArray(value) && value.every(identifier);
function validBinding(binding) {
  return binding && identifier(binding.unit) && list(binding.roles) &&
    list(binding.grants) && list(binding.denials) && Array.isArray(binding.custom) &&
    binding.custom.every(list);
}

// EN: Only trusted server state may supply resource facts. A request never grants execution.
// PT: Fatos do recurso vêm apenas do servidor. Solicitar nunca libera a execução.
export function evaluate(account, company, unit, action, resource) {
  const rule = permission(action);
  if (!rule || !identifier(company) || !identifier(unit) || !identifier(account?.actor) ||
      account.company !== company || account.active !== true || account.member !== true ||
      !list(account.units) || !account.units.includes(unit) ||
      resource?.company !== company || resource.unit !== unit ||
      !Array.isArray(account.access) || !account.access.every(validBinding)) return 'deny';
  const matches = account.access.filter(item => item.unit === unit);
  if (matches.length !== 1) return 'deny';
  const { roles, grants, denials, custom } = matches[0];
  const has = role => roles.includes(role);
  const privileged = has('owner') || has('manager');
  if (denials.includes(action)) return 'deny';
  if (rule.blind && has('reception') && !privileged &&
      resource.blind !== false && resource.firstCount !== true) return 'deny';
  if (action === 'access.edit' && (!identifier(resource.actor) ||
      resource.actor === account.actor || resource.kind !== 'ordinary' ||
      !permission(resource.grant)?.delegate)) return 'deny';
  // EN: D1 requires a serialized roster change. No administrative write is enabled here.
  // PT: D1 exige alteração serializada dos responsáveis. Não há escrita administrativa aqui.
  if (action === 'manager.disable' && (resource.kind !== 'manager' ||
      !identifier(resource.actor) || resource.actor === account.actor ||
      resource.passwordConfirmed !== true || resource.auditReady !== true ||
      resource.activeOwnerWithAccess !== true)) return 'deny';
  if (action === 'delivery.fee') {
    if (!Number.isSafeInteger(resource.cents) || resource.cents < 0 ||
        !identifier(resource.reason) || !rule.roles.some(has)) return 'deny';
    if (resource.cents === 0) return evaluate(account, company, unit, 'delivery.free', resource);
  }
  if (rule.active === true || rule.roles.some(has)) return 'allow';
  if (rule.delegate && (grants.includes(action) || custom.some(group => group.includes(action)))) return 'allow';
  return rule.request?.some(has) ? 'request' : 'deny';
}
