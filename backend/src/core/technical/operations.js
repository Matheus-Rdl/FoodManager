/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/operations.js
 * @module TechnicalOperations
 * @layer Application
 * @description EN: Internal privileged operations.
 *              PT: Operações privilegiadas internas.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Internal privileged operations / Operações privilegiadas internas
 */

import { randomUUID } from 'node:crypto';
import { createAuth } from '../../auth/service.js';
import { mongoAccounts } from '../../auth/repository.js';
import { createDevices } from '../../auth/devices.js';
import { mongoDevices } from '../../auth/deviceRepository.js';
import { evaluate } from '../../auth/authorization.js';
import { createAudit } from '../audit/service.js';
import { mongoAudit } from '../audit/repository.js';
import { HttpProblem } from '../http/problem.js';
import { technicalFor } from './service.js';
import { createGrants } from './grants.js';
import { mongoGrants } from './grantRepository.js';

// EN: Only trusted composition supplies the owner's key resolver. No HTTP binding.
// PT: Apenas a composição confiável fornece o resolvedor de chave do titular. Sem rota HTTP.
export function operationsFor(connections, { company, unit }, env = process.env, ownerKey) {
  const scope = { company, unit };
  const technical = technicalFor(connections, scope, env);
  if (!technical) return null;
  const trail = createAudit({ ...scope, store: mongoAudit(connections, company, unit) });
  const store = mongoDevices(connections, company, unit);
  const accounts = mongoAccounts(connections, company);
  const grants = createGrants({ ...scope, technical, trail, ownerKey,
    store: mongoGrants(connections, company, unit) });
  const devices = createDevices({ ...scope, trail, store,
    async authorizeSetup(principal, { owner }) {
      return { ...await grants.consume(principal, { action: 'setup', target: owner }), owner };
    } });
  const auth = createAuth({ ...scope, trail, accounts, devices,
    async authorizeReset(principal, { name, target }) {
      return { ...await grants.consume(principal, { action: 'reset', target }), name };
    } });

  async function refuse() {
    await trail.record('technical.refused');
    throw new HttpProblem(403);
  }
  async function account(name, owner) {
    if (typeof name !== 'string' || !name.trim() || name.length > 128) return refuse();
    const a = await accounts.byName(name);
    if (!a?.active || !a.member || a.company !== company || !a.units?.includes(unit) ||
        typeof a.actor !== 'string' || !/^[\w-]{1,80}$/.test(a.actor)) return refuse();
    if (owner && (!['approve', 'name', 'purpose', 'bind'].every(action =>
      evaluate(a, company, unit, 'device.' + action, scope) === 'allow') ||
      !a.access.find(b => b.unit === unit).roles.includes('owner'))) return refuse();
    return a;
  }
  async function inspect(target, deviceId) {
    const list = await store.list();
    const device = list.find(d => d.id === deviceId && d.requestedBy === target &&
      d.state === 'pending' && d.hash && d.revision);
    if (!device) return refuse();
    const review = list.filter(d => d.id).map(d => [d.id, d.state, d.revision, d.expiresAt])
      .sort(([a], [b]) => a.localeCompare(b));
    return { device, review };
  }
  async function issue(credentials, { action, name, deviceId, reason }) {
    const { actor: target } = await account(name, action !== 'reset');
    const review = action === 'recover' ? (await inspect(target, deviceId)).review : undefined;
    return grants.issue(credentials, { action, target, deviceId, reason }, review);
  }
  async function execute(principal, { action, name, deviceId, challenge, signature }) {
    const { actor: target } = await account(name, action !== 'reset');
    if (action === 'setup') return devices.issue(target, principal);
    if (action === 'reset') return auth.issueTemporary(name, principal);
    if (action !== 'recover') return refuse();
    const { review, device } = await inspect(target, deviceId);
    const proof = await grants.consume(principal, { action, target, deviceId, review, challenge, signature });
    const row = await trail.stage(device, 'device.recovered', { actor: proof.actor, target,
      deviceId, reason: proof.reason, nonce: proof.nonce, before: 'pending', after: 'authorized',
      roles: ['technicalAdmin'] }, true);
    // EN: Recheck ownership and the signed inventory before the conditional write.
    // PT: Revalidar titularidade e inventário assinado antes da escrita condicional.
    if ((await account(name, true)).actor !== target ||
        JSON.stringify((await inspect(target, deviceId)).review) !== JSON.stringify(review) ||
        Date.now() >= proof.expiresAt) return refuse();
    Object.assign(device, { name: 'Estação recuperada', purpose: 'Administração',
      generation: randomUUID(), state: 'authorized', expiresAt: null });
    device.history.push({ event: 'recover', actor: proof.actor, at: Date.now(), state: device.state,
      reason: proof.reason, name: device.name, purpose: device.purpose, expiresAt: null });
    if (!await store.save(device, device.revision)) throw new HttpProblem(409);
    await trail.publish('auth_devices_v1', device, row);
    return { id: deviceId, state: device.state, reviewRequired: true };
  }
  return { issue, execute, revoke: grants.revoke };
}
