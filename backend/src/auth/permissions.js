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
 * @version 0.6.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
 */

// EN: Explicit defaults, no inheritance from another account. IDs refer to the product matrix.
// PT: Padrões explícitos, sem herdar direitos de outra conta. IDs da matriz do produto.
const management = ['owner', 'manager'];
const leadership = [...management, 'supervisor'];
const reception = [...leadership, 'reception'];
const counter = [...reception, 'attendant'];
const catalog = new Map([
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
