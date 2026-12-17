/* ERP COMPANY — FOODMANAGER
 * @file src/auth/permissions.js
 * @module Authentication
 * @layer Domain
 * @description EN: Permission catalog.
 *              PT: Catálogo de permissões.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
 */

// EN: Explicit defaults, no inheritance from another account. IDs refer to the product matrix.
// PT: Padrões explícitos, sem herdar direitos de outra conta. IDs da matriz do produto.
const management = ['owner', 'manager'];
const leadership = [...management, 'supervisor'];
const reception = [...leadership, 'reception'];
const counter = [...reception, 'attendant'];
const catalog = new Map([
  ['audit.business', { id: 587, roles: management }],
  ['audit.attempts', { id: 535, roles: management }],
  ['device.request', { id: 498, roles: [], active: true }],
  ['device.approve', { id: 499, roles: management }],
  ['device.name', { id: 500, roles: management }],
  ['device.bind', { id: 501, roles: management }],
  ['device.purpose', { id: 502, roles: management }],
  ['device.list', { id: 503, roles: management }],
  ['device.last', { id: 504, roles: management }],
  ['device.suspend', { id: 505, roles: management }],
  ['device.revoke', { id: 506, roles: management }],
  ['device.temporary', { id: 509, roles: management }],
  ['device.history', { id: 511, roles: management }],
  ['staff.create', { id: 15, roles: leadership, delegate: true }],
  ['access.edit', { id: 5, roles: management }],
  ['manager.disable', { id: 31, roles: ['owner'] }],
  ['order.dineIn', { id: 41, roles: counter, delegate: true }],
  ['order.takeaway', { id: 42, roles: counter, delegate: true }],
  ['order.delivery', { id: 43, roles: reception, delegate: true }],
  ['discount.request', { id: 68, roles: [], request: ['attendant', 'reception'] }],
  ['cash.open', { id: 77, roles: leadership, request: ['reception'] }],
  ['sales.total', { id: 82, roles: leadership, delegate: true, blind: true }],
  ['sales.byPayment', { id: 83, roles: leadership, blind: true }],
  ['cash.expected', { id: 93, roles: management }],
  ['delivery.fee', { id: 202, roles: reception }],
  ['delivery.free', { id: 203, roles: management, request: ['supervisor', 'reception'] }],
  ['finance.gross', { id: 297, roles: management, blind: true }],
  ['partner.compensation', { id: 411, roles: ['owner'] }],
]);
for (const rule of catalog.values()) {
  Object.freeze(rule.roles);
  Object.freeze(rule.request);
  Object.freeze(rule);
}
export const permission = action => catalog.get(action);
