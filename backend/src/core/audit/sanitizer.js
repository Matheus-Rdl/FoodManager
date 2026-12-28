/* ERP COMPANY — FOODMANAGER
 * @file src/core/audit/sanitizer.js
 * @module Audit
 * @layer Domain
 * @description EN: Safe event projection.
 *              PT: Projeção segura de eventos.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.24.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.24.2 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-27 | 0.24.1 | Matheus Rodrigues | FEAT | Sanitized order events / Eventos de pedidos sanitizados
 * @history 2026-12-23 | 0.24.0 | Matheus Rodrigues | FEAT | Sanitized shift restoration marker / Marcador sanitizado de restauração por expediente
 * @history 2026-12-23 | 0.23.0 | Matheus Rodrigues | FEAT | Sanitized cash events / Eventos sanitizados do Caixa
 * @history 2026-12-22 | 0.22.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.21.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.20.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
 * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | FEAT | Extra audit allowlist / Lista permitida da auditoria de acréscimos
 */

import { randomUUID } from 'node:crypto';

// EN: Project known fields only. Never serialize the source object or free text.
// PT: Projetar apenas campos conhecidos. Não serializar a origem nem textos livres.
const technical = new Set(['grant.issued', 'grant.used', 'grant.revoked', 'device.recovered',
  'password.issued', 'password.issueDenied', 'password.issueRefused',
  'device.issue', 'device.activate', 'technical.refused', 'audit.read',
  'mfa.setup', 'mfa.active', 'mfa.verified', 'mfa.recovered', 'mfa.renewed', 'mfa.denied']);
const refused = new Set(['login.refused', 'login.expired', 'login.locked', 'login.blocked',
  'session.refused', 'session.expired', 'password.refused', 'access.denied', 'device.refused',
  'technical.refused', 'mfa.denied', 'password.issueDenied', 'password.issueRefused',
  'account.manageDenied']);
const events = new Set([...technical, ...refused, 'login.accepted', 'logout', 'password.firstRequired',
  'password.firstCompleted', 'password.changed', 'password.cancelled', 'revoke.inactive',
  'revoke.membership', 'revoke.all', 'device.request', 'device.approve', 'device.resume',
  'device.suspend', 'device.revoke', 'device.expire', 'settings.saved',
  'person.historyRead', 'person.historyExport', 'person.linked', 'person.lifecycleChanged', 'person.created', 'person.edited', 'person.field', 'person.read', 'catalog.created', 'catalog.edited', 'catalog.disabled', 'catalog.enabled',
  'cash.opened', 'cash.requested', 'menu.shiftRestored', 'order.confirmed', 'order.stateChanged', 'order.financialChanged',
  'product.availabilityChanged', 'product.extra.availabilityChanged',
  'product.priceChanged', 'product.extra.priceChanged', 'product.extra.created', 'product.extra.edited', 'product.extra.disabled', 'product.extra.enabled',
  'product.created', 'product.edited', 'product.disabled', 'product.enabled',
  'product.filling.created', 'product.filling.edited', 'product.filling.disabled', 'product.filling.enabled',
  'account.created', 'account.suspended', 'account.reactivated', 'account.passwordReset',
  'account.sessionsRevoked', 'account.terminated', 'account.permissionsChanged']);
const knownRoles = new Set(['owner', 'manager', 'supervisor', 'reception', 'attendant', 'production', 'courier', 'technicalAdmin']);
const states = new Set(['setup', 'pending', 'authorized', 'suspended', 'expired', 'revoked']);
const accountStates = new Set(['active', 'suspended', 'terminated']);
const accountActions = new Set(['suspend', 'reactivate', 'resetPassword', 'revokeSessions', 'terminate', 'syncPermissions']);
const id = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
export function entry(company, unit, at, event, facts = {}) {
  if (!events.has(event) || !id(company) || !id(unit) || !Number.isSafeInteger(at)) throw new TypeError();
  const row = { _id: randomUUID(), company, unit, at, event,
    channel: technical.has(event) ? 'technical' : 'business',
    result: refused.has(event) ? 'denied' : 'success' };
  for (const key of ['actor', 'target', 'deviceId', 'attempt']) {
    if (id(facts[key])) row[key] = facts[key];
  }
  if (Array.isArray(facts.roles)) row.roles = [...new Set(facts.roles.filter(role => knownRoles.has(role)))];
  for (const key of ['before', 'after']) {
    if (states.has(facts[key])) row[key] = facts[key];
  }
  if (Number.isSafeInteger(facts.historyIndex) && facts.historyIndex >= 0) row.historyIndex = facts.historyIndex;
  if (event.startsWith('grant.') || event === 'device.recovered') {
    if (id(facts.nonce)) row.nonce = facts.nonce;
    if (['setup', 'reset', 'recover'].includes(facts.action)) row.action = facts.action;
    if (['lost', 'damaged', 'unavailable'].includes(facts.reason)) row.reason = facts.reason;
  }
  // EN: Allow only known account actions and states. Never project credentials or session identifiers.
  // PT: Permitir somente ações e estados conhecidos da conta. Nunca projetar credenciais ou identificadores de sessões.
  if (event.startsWith('account.')) {
    if (accountActions.has(facts.action)) row.action = facts.action;
    for (const key of ['before', 'after']) {
      delete row[key];
      if (accountStates.has(facts[key])) row[key] = facts[key];
    }
  }
  return row;
}