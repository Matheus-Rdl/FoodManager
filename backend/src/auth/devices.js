/* ERP COMPANY — FOODMANAGER
 * @file src/auth/devices.js
 * @module Authentication
 * @layer Domain
 * @description EN: Device policies.
 *              PT: Políticas de dispositivos.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Single-use grants / Autorizações de uso único
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 */

import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
import { evaluate } from './authorization.js';

const digest = value => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const valid = v => typeof v === 'string' && /^[\w-]{43}$/.test(v);
const fail = status => { throw new HttpProblem(status); };
const day = 86400000;
const summary = d => ({ id: d.id, name: d.name, purpose: d.purpose, state: d.state,
  requestedBy: d.requestedBy, expiresAt: d.expiresAt, unit: d.unit });
const expired = (d, time) => d.expiresAt !== null && !(d.expiresAt > time);

export function createDevices({ trail, store, company, unit, now = Date.now, authorizeSetup = () => false }) {
  if (!trail) throw new TypeError('Audit required');
  const scope = { company, unit };
  const initial = 'initial:' + JSON.stringify([company, unit]);
  function permit(account, ...actions) {
    for (const action of actions) {
      if (evaluate(account, company, unit, 'device.' + action, scope) !== 'allow') fail(403);
    }
  }
  async function save(d, event, actor, reason, previousGeneration, roles, validUntil = Infinity) {
    const before = d.history.at(-1)?.state;
    const row = await trail.stage(d, 'device.' + event, {
      actor, roles, target: d.requestedBy ?? d.owner, deviceId: d.id, before, after: d.state, historyIndex: d.history.length,
    }, ['issue', 'activate', 'approve', 'resume'].includes(event));
    d.history.push({ event, actor, at: now(), reason, state: d.state, expiresAt: d.expiresAt,
      name: d.name, purpose: d.purpose });
    if (now() >= validUntil) fail(403);
    if (!await store.save(d, d.revision)) fail(409);
    try {
      if (previousGeneration) await store.invalidate(previousGeneration);
    } finally { await trail.publish('auth_devices_v1', d, row); }
    return summary(d);
  }
  // EN: Expiry is enforced on read even without a background job.
  // PT: A leitura aplica o prazo mesmo sem tarefa em segundo plano.
  async function refresh(d) {
    if (d && ['authorized', 'suspended'].includes(d.state) && expired(d, now())) {
      const previous = d.generation;
      d.state = 'expired';
      delete d.generation;
      delete d.hash;
      await save(d, 'expire', 'system', undefined, previous);
    }
    return d;
  }
  async function check(token, binding, touch = false, browser) {
    if (!valid(token)) fail(401);
    const d = await refresh(await store.find({ hash: digest(token) }));
    if (d?.state !== 'authorized' || !d.generation || expired(d, now()) ||
        (binding && binding.generation !== d.generation)) fail(401);
    if (browser) browser.id = d.id;
    if (touch) await store.touch(d, now());
    return d.generation;
  }
  // EN: No public issuance. Bind approval to the specific owner and tenant.
  // PT: Emissão interna com aprovação vinculada ao proprietário e à empresa.
  async function issue(owner, principal) {
    const proof = await authorizeSetup(principal, { ...scope, owner });
    if (!owner || proof?.role !== 'technicalAdmin' || proof.mfa !== true || !proof.actor ||
        proof.owner !== owner || proof.company !== company || proof.unit !== unit ||
        !Number.isFinite(proof.expiresAt) || proof.expiresAt <= now()) fail(403);
    const old = await store.find({ _id: initial });
    if (old && old.state !== 'setup') fail(409);
    const code = secret();
    const d = old ?? { ...scope, _id: initial, history: [], state: 'setup' };
    d.codeHash = digest(code);
    d.owner = owner;
    d.expiresAt = now() + 1800000;
    await save(d, 'issue', proof.actor, undefined, undefined, ['technicalAdmin'], proof.expiresAt);
    return { code, expiresAt: d.expiresAt };
  }
  async function enroll(account, code, current) {
    permit(account, 'request');
    if (valid(current)) {
      const existing = await refresh(await store.find({ hash: digest(current) }));
      if (existing && ['authorized', 'pending', 'suspended'].includes(existing.state)) fail(409);
    }
    const token = secret();
    const id = randomUUID();
    let d = { ...scope, _id: id, history: [], state: 'pending' };
    if (code !== undefined) {
      permit(account, 'approve', 'name', 'bind', 'purpose');
      d = await store.find({ _id: initial });
      if (!valid(code) || d?.state !== 'setup' || d.owner !== account.actor ||
          !account.access.some(b => b.unit === unit && b.roles.includes('owner')) ||
          d.codeHash !== digest(code) || !(d.expiresAt > now())) fail(403);
      delete d.codeHash;
      d.state = 'authorized';
      d.generation = randomUUID();
      d.name = 'Estação inicial';
      d.purpose = 'Administração';
    }
    Object.assign(d, { id, hash: digest(token), requestedBy: account.actor, expiresAt: null });
    const roles = account.access.find(binding => binding.unit === unit).roles;
    return { token, data: await save(d, code === undefined ? 'request' : 'activate', account.actor,
      undefined, undefined, roles) };
  }
  async function manage(account, action, input) {
    if (action === 'list') {
      permit(account, 'list');
      const last = evaluate(account, company, unit, 'device.last', scope) === 'allow';
      const result = [];
      for (const d of await store.list()) {
        if (d.state !== 'setup') result.push({ ...summary(await refresh(d)), lastAccess: last ? d.lastAccess : undefined });
      }
      return result;
    }
    permit(account, action === 'resume' ? 'approve' : action);
    const d = await refresh(await store.find({ id: input.id }));
    if (!d) fail(404);
    if (action === 'history') return d.history;
    const previous = d.generation;
    switch (action) {
      case 'approve':
        permit(account, 'name', 'bind', 'purpose');
        if (d.state !== 'pending' || input.confirm !== true) fail(409);
        if (input.expiresAt !== null) {
          permit(account, 'temporary');
          const delta = input.expiresAt - now();
          if (!Number.isSafeInteger(input.expiresAt) || delta <= 0 || delta > 30 * day) fail(422);
        }
        d.name = input.name.trim();
        d.purpose = input.purpose.trim();
        d.expiresAt = input.expiresAt;
        d.state = 'authorized';
        break;
      case 'resume':
        if (d.state !== 'suspended') fail(409);
        d.state = 'authorized';
        break;
      case 'suspend':
        if (d.state !== 'authorized' || !input.reason?.trim()) fail(409);
        d.state = 'suspended';
        break;
      case 'revoke':
        if (!['authorized', 'pending', 'suspended'].includes(d.state) ||
            input.confirm !== true || !input.reason?.trim()) fail(409);
        d.state = 'revoked';
        delete d.hash;
        break;
      default: fail(403);
    }
    d.generation = randomUUID();
    const roles = account.access.find(binding => binding.unit === unit).roles;
    return save(d, action, account.actor, input.reason?.trim(), previous, roles);
  }
  const guarded = (operation, event) => async (...args) => {
    try { return await operation(...args); }
    catch (error) {
      if (error instanceof HttpProblem && [401, 403, 404].includes(error.status)) {
        const account = [manage, enroll].includes(operation) ? args[0] : null;
        const actor = account?.company === company && account.units?.includes(unit) ? account.actor : undefined;
        await trail.record(event, { actor });
        error.recorded = true;
      }
      throw error;
    }
  };
  return { check: guarded(check, 'device.refused'), enroll: guarded(enroll, 'device.refused'),
    manage: guarded(manage, 'device.refused'), issue: guarded(issue, 'technical.refused') };
}
