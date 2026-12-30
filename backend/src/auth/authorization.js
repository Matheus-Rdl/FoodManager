/* ERP COMPANY — FOODMANAGER
 * @file src/auth/authorization.js
 * @module Authentication
 * @layer Domain
 * @description EN: Scoped decisions.
 *              PT: Decisões por escopo.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.17.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.17.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-23 | 0.17.0 | Matheus Rodrigues | FEAT | Cash job rights and request veto / Direitos de Caixa por função e veto de solicitação
 * @history 2026-12-22 | 0.16.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-21 | 0.15.1 | Matheus Rodrigues | FIX | Product read authorization / Autorização de consulta de produtos
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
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
  if (rule.delegate && (!rule.jobOnly || account.managedAccount === true) && (grants.includes(action) || custom.some(group => group.includes(action)))) return 'allow';
  return rule.request?.some(has) ? 'request' : 'deny';
}

// EN: A request never overrides an opening veto or grants execution.
// PT: Solicitar nunca contorna veto de abertura nem concede execução.
export function cashRequestAllowed(account, company, unit) {
  const resource={company,unit};
  if(evaluate(account,company,unit,'cash.request',resource)!=='allow' ||
     evaluate(account,company,unit,'cash.open',resource)==='allow') return false;
  const binding=account.access.find(entry=>entry.unit===unit);
  return !binding.denials.includes('cash.open');
}

// EN: A composite screen requires all the data it displays. No client-supplied scope.
// PT: Uma tela composta exige todos os dados que exibe. Escopo definido pelo servidor.
export const categoriesAllowed = allow => ['category.income', 'category.expense', 'category.child',
  'category.rename', 'category.disable', 'category.enable'].every(allow);

export function allowedPages(account, company, unit) {
  const pages = ['overview'];
  const allow = action => evaluate(account, company, unit, action, { company, unit }) === 'allow';
  const all = (...actions) => actions.every(allow);
  if (allow('staff.create') || allow('staff.read')) pages.push('people');
  if (['order.dineIn', 'order.takeaway', 'order.delivery'].some(allow)) pages.push('sales');
  const binding = account?.access?.find?.(entry => entry?.unit === unit);
  if (allow('order.current') || (allow('screen.kitchen') && !binding.denials.includes('order.current'))) {
    pages.push('orders');
  }
  if (allow('delivery.region.read')) pages.push('delivery-admin');
  if (allow('screen.ownDeliveries')) pages.push('deliveries');
  // EN: Tab capabilities never grant administrative APIs. PT: Capacidades das abas não concedem APIs administrativas.
  const admin=allow('product.read'), menu=all('menu.read','menu.availability.read');
  if (admin || menu) pages.push('products');
  if (admin) pages.push('products-admin');
  if (admin && allow('product.extra.read')) pages.push('products-extras');
  if (menu) pages.push('products-menu');
  if (allow('screen.stock')) pages.push('stock');
  if (allow('settings.read') || categoriesAllowed(allow)) pages.push('settings');
  // EN: Avoid reconstructing totals through another tab. PT: Evitar reconstrução de totais por outra aba.
  if (all('finance.overview', 'finance.gross', 'finance.received', 'finance.paid',
    'finance.result', 'finance.payables', 'finance.receivables')) {
    if (allow('report.finance')) pages.push('reports');
    if (all('finance.monthly', 'finance.yearly')) pages.push('evolution');
    if (all('finance.income', 'finance.expense')) pages.push('launches');
    if (allow('screen.accounts')) pages.push('accounts');
    if (allow('screen.movements')) pages.push('movements');
    pages.push('payables', 'receivables');
    if (pages.includes('evolution') && pages.includes('accounts') && pages.includes('movements')) {
      pages.push('financial-overview');
      if (pages.includes('launches') && allow('sales.byPayment')) pages.push('dashboard');
    }
  }
  return pages;
}
