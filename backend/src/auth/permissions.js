/* ERP COMPANY — FOODMANAGER
 * @file src/auth/permissions.js
 * @module Authentication
 * @layer Domain
 * @description EN: Permission catalog.
 *              PT: Catálogo de permissões.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.23.4
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.23.4 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.23.3 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-27 | 0.23.2 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-27 | 0.23.1 | Matheus Rodrigues | FEAT | Independent operational order rights / Direitos operacionais independentes de pedidos
 * @history 2026-12-23 | 0.23.0 | Matheus Rodrigues | FEAT | Independent job rights 77 78 81 / Direitos independentes 77 78 81 por função
 * @history 2026-12-22 | 0.22.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.21.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 */

// EN: Explicit defaults, no inheritance from another account. IDs refer to the product matrix.
// PT: Padrões explícitos, sem herdar direitos de outra conta. IDs da matriz do produto.
const management = ['owner', 'manager'];
const leadership = [...management, 'supervisor'];
const reception = [...leadership, 'reception'];
const counter = [...reception, 'attendant'];
const catalog = new Map([
  ['payment.configure', { id: 485, roles: management }],
  ['payment.disable', { id: 486, roles: management }],
  ['terminal.create', { id: 241, roles: management }],
  ['terminal.edit', { id: 242, roles: management }],
  ['terminal.disable', { id: 243, roles: management }],
  ['catalog.functions', { id: 1, roles: management }],
  ['catalog.product.create', { id: 129, roles: management }],
  ['catalog.product.edit', { id: 130, roles: management }],
  ['catalog.product.disable', { id: 131, roles: management }],
  ['catalog.purchase.create', { id: 167, roles: management }],
  ['catalog.purchase.edit', { id: 168, roles: management }],
  ['settings.read', { roles: management }],
  ['settings.name', { id: 473, roles: management }],
  ['settings.legal', { id: 474, roles: ['owner'] }],
  ['settings.logo', { id: 476, roles: management }],
  ['settings.address', { id: 477, roles: management }],
  ['settings.contact', { id: 478, roles: management }],
  ['settings.hours', { id: 479, roles: management }],
  ['settings.days', { id: 480, roles: management }],
  ['settings.history', { id: 484, roles: management }],
  ['settings.service', { roles: management }],
  ['settings.limits', { id: 487, roles: management }],
  ['settings.alerts', { id: 488, roles: management }],
  ['settings.region', { roles: management }],
  ['order.current', { id: 48, roles: counter, delegate: true, jobOnly: true }],
  // EN: Individual order values are separate from aggregate cash rights. PT: Valores individuais do pedido não são totais do Caixa.
  ['order.financial', { roles: reception, delegate: true, jobOnly: true }],
  ['payment.view', { roles: reception, delegate: true, jobOnly: true }],
  ['payment.receive', { id: 51, roles: reception, delegate: true, jobOnly: true }],
  ['payment.mixed', { id: 52, roles: reception, delegate: true, jobOnly: true }],
  ['payment.pix', { id: 53, roles: reception, delegate: true, jobOnly: true }],
  ['payment.correct', { id: 54, roles: reception, delegate: true, jobOnly: true }],
  ['payment.refund', { id: 55, roles: management }],
  ['order.edit', { id: 45, roles: reception, delegate: true, jobOnly: true }],
  ['order.editExceptional', { roles: management }],
  ['order.discount', { id: 64, roles: management }],
  ['order.discountFixed', { id: 65, roles: management }],
  ['order.courtesy', { id: 66, roles: management }],
  ['order.cancelAwaiting', { id: 60, roles: reception, delegate: true, jobOnly: true }],
  ['order.cancelPreparing', { id: 61, roles: leadership, delegate: true, jobOnly: true }],
  ['order.cancelReady', { id: 62, roles: management }],
  ['order.cancelPaid', { id: 63, roles: management }],
  ['order.reprint', { id: 70, roles: reception, delegate: true, jobOnly: true }],
  ['order.printRecover', { id: 71, roles: reception, delegate: true, jobOnly: true }],
  ['order.ready', { id: 72, roles: reception, delegate: true, jobOnly: true }],
  ['order.complete', { id: 73, roles: reception, delegate: true, jobOnly: true }],
  ['product.create', { id: 127, roles: management }],
  // EN: Administrative reading is not the operational menu (152). PT: Leitura administrativa distinta do cardápio (152).
  ['product.read', { roles: management }],
  ['product.edit', { id: 128, roles: management }],
  ['product.filling', { id: 132, roles: management }],
  ['product.classify', { id: 133, roles: management }],
  ['product.disable', { id: 135, roles: management }],
  ['product.enable', { id: 136, roles: management }],
  ['product.initialPrice', { id: 139, roles: management }],
  ['product.price', { id: 140, roles: management }],
  ['menu.read', { id: 152, roles: counter, delegate: true }],
  ['menu.availability.read', { id: 148, roles: counter, delegate: true }],
  ['product.availability.disable', { id: 146, roles: reception, delegate: true }],
  ['product.availability.enable', { id: 147, roles: reception, delegate: true }],
  ['product.extra.availability.disable', { roles: management }],
  ['product.extra.availability.enable', { roles: management }],
  // EN: Independent nondelegable extra rights. PT: Direitos independentes de acréscimos, sem delegação.
  ['product.extra.read', { roles: management }],
  ['product.extra.create', { roles: management }],
  ['product.extra.initialPrice', { roles: management }],
  ['product.extra.price', { roles: management }],
  ['product.extra.edit', { roles: management }],
  ['product.extra.disable', { roles: management }],
  ['product.extra.enable', { roles: management }],
  ['report.finance', { id: 436, roles: management }],
  ['finance.overview', { id: 296, roles: management }],
  ['finance.received', { id: 298, roles: management }],
  ['finance.paid', { id: 299, roles: management }],
  ['finance.result', { id: 300, roles: management }],
  ['finance.payables', { id: 301, roles: management }],
  ['finance.receivables', { id: 302, roles: management }],
  ['finance.income', { id: 309, roles: management }],
  ['finance.expense', { id: 310, roles: management }],
  ['finance.monthly', { id: 423, roles: management }],
  ['finance.yearly', { id: 424, roles: management }],
  ['category.income', { id: 325, roles: management }],
  ['category.expense', { id: 326, roles: management }],
  ['category.child', { id: 327, roles: management }],
  ['category.rename', { id: 328, roles: management }],
  ['category.disable', { id: 330, roles: management }],
  ['category.enable', { id: 331, roles: management }],
  // EN: Display only, never grant operations. PT: Somente navegação, sem conceder operações.
  ['screen.kitchen', { roles: ['production'] }],
  ['screen.ownDeliveries', { roles: ['courier'] }],
  ['screen.stock', { roles: management }],
  ['screen.accounts', { roles: management }],
  ['screen.movements', { roles: management }],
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
  ['staff.link', { id: 17, roles: leadership }],
  ['staff.multiple', { id: 3, roles: management }],
  ['staff.read', { id: 37, roles: leadership }],
  ['staff.edit', { id: 18, roles: leadership }],
  ['staff.private', { roles: management }],
  ['staff.fields', { roles: management }],
  ['staff.create', { id: 15, roles: leadership, delegate: true }],
  ['access.edit', { id: 5, roles: management }],
  ['manager.disable', { id: 31, roles: ['owner'] }],
  ['order.dineIn', { id: 41, roles: counter, delegate: true }],
  ['order.takeaway', { id: 42, roles: counter, delegate: true }],
  ['order.delivery', { id: 43, roles: reception, delegate: true }],
  ['discount.request', { id: 68, roles: [], request: ['attendant', 'reception'] }],
  ['cash.open', { id: 77, roles: leadership, request: ['reception'], delegate: true, jobOnly: true }],
  // EN: Separate request authority; managers can configure this right, but cannot request when they can open.
  // PT: Solicitação independente; gestores podem configurar o direito, mas não solicitam quando podem abrir.
  ['cash.request', { id: 78, roles: reception, delegate: true, jobOnly: true }],
  ['cash.read', { id: 81, roles: reception, delegate: true, jobOnly: true }],
  ['sales.total', { id: 82, roles: leadership, delegate: true, blind: true }],
  ['sales.byPayment', { id: 83, roles: leadership, blind: true }],
  ['cash.expected', { id: 93, roles: management }],
  ['delivery.region.create', { id: 196, roles: management }],
  ['delivery.region.edit', { id: 197, roles: management }],
  ['delivery.region.status', { id: 198, roles: management }],
  ['delivery.region.initialFee', { id: 199, roles: management }],
  ['delivery.region.fee', { id: 200, roles: management }],
  ['delivery.region.read', { id: 201, roles: reception, delegate: true, jobOnly: true }],
  ['delivery.minimum', { id: 207, roles: management }],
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
