/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/service.js
 * @module TechnicalIdentity
 * @layer Application
 * @description EN: Internal identity lifecycle.
 *              PT: Ciclo da identidade interna.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
 */

import { randomBytes } from 'node:crypto';
import { hashPassword, acceptable, matches } from '../../auth/password.js';
import { technicalKey } from '../../config/environment.js';
import { createAudit } from '../audit/service.js';
import { mongoAudit } from '../audit/repository.js';
import { HttpProblem } from '../http/problem.js';
import { enrollment, seal, open, valid, step } from './mfa.js';
import { fingerprint, recoverySet } from './recovery.js';
import { mongoTechnical, source } from './repository.js';

const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(value);
const windowMs = 15 * 60 * 1000;

// EN: Internal composition only, no commercial session. PT: Uso interno, sem sessão comercial.
export function technicalFor(connections, { company, unit }, env = process.env) {
  const key = technicalKey(env);
  if (!key) return null;
  return createTechnical({ company, unit, key, store: mongoTechnical(connections, company, unit),
    trail: createAudit({ company, unit, store: mongoAudit(connections, company, unit) }) });
}

export function createTechnical({ company, unit, key, store, trail, now = Date.now }) {
  if (!identifier(company) || !identifier(unit) || !Buffer.isBuffer(key) || key.length !== 32) {
    throw new TypeError();
  }
  const identity = actor => {
    if (!identifier(actor)) throw new HttpProblem(401);
    return JSON.stringify([company, unit, actor]);
  };
  async function deny(actor) {
    await trail.record('mfa.denied', { actor });
    throw new HttpProblem(401);
  }
  async function commit(doc, event, deadline = Infinity) {
    const row = await trail.stage({}, event, { actor: doc.actor }, true);
    if (now() >= deadline || !await store.save(doc, row)) return false;
    await trail.publish(source, doc, row);
    return true;
  }

  // EN: Trusted bootstrap only. PT: Provisionamento restrito ao responsável técnico.
  async function provision(actor, password) {
    const _id = identity(actor);
    if (!acceptable(password)) throw new HttpProblem(422);
    const old = await store.read(_id);
    if (old && (old.state !== 'pending' || old.expires > now())) return deny(actor);
    const secret = randomBytes(20);
    const doc = { _id, company, unit, actor, revision: old?.revision ?? 0,
      passwordHash: await hashPassword(password), sealed: seal(key, _id, secret),
      state: 'pending', expires: now() + 600000, lastStep: -1, hashes: [], failures: 0, blockedUntil: 0 };
    if (!await commit(doc, 'mfa.setup')) return deny(actor);
    return enrollment(secret, actor);
  }

  async function authenticate(action, actor, password, code) {
    const id = identity(actor);
    const initial = await store.read(id);
    if (initial?.blockedUntil > now()) return deny(actor);
    const passwordOK = acceptable(password) && await matches(password, initial?.passwordHash);
    if (!initial) return deny(actor);
    // EN: Retry stale revisions, rechecking both factors. PT: Reavaliar fatores após concorrência.
    for (let attempt = 0; attempt < 8; attempt++) {
      const doc = attempt ? await store.read(id) : initial;
      const at = now();
      if (!doc || doc.passwordHash !== initial.passwordHash || doc.blockedUntil > at ||
          doc.state !== (action === 'activate' ? 'pending' : 'active') ||
          (doc.state === 'pending' && at >= doc.expires)) return deny(actor);
      const recovery = action === 'recover';
      const index = recovery ? doc.hashes.indexOf(fingerprint(code)) : -1;
      let ok = false;
      if (passwordOK) {
        try {
          const secret = open(key, id, doc.sealed);
          ok = recovery ? index >= 0 : step(at) > doc.lastStep && valid(secret, at, code);
        } catch {
          await trail.record('mfa.denied', { actor });
          throw new HttpProblem(503);
        }
      }
      if (!ok) {
        if (++doc.failures >= 5) {
          doc.blockedUntil = at + windowMs;
          doc.failures = 0;
        }
        if (await commit(doc, 'mfa.denied')) throw new HttpProblem(401);
        continue;
      }
      doc.failures = doc.blockedUntil = 0;
      if (recovery) doc.hashes.splice(index, 1);
      else doc.lastStep = step(at);
      const deadline = Math.min(doc.expires ?? Infinity, recovery ? Infinity : (step(at) + 1) * 30000);
      doc.state = 'active';
      doc.expires = null;
      const result = { actor, company, unit, method: recovery ? 'recovery' : 'totp' };
      if (action === 'activate' || action === 'renew') {
        result.codes = recoverySet();
        doc.hashes = result.codes.map(fingerprint);
      }
      const event = { activate: 'mfa.active', verify: 'mfa.verified',
        recover: 'mfa.recovered', renew: 'mfa.renewed' }[action];
      if (await commit(doc, event, deadline)) return result;
      if (now() >= deadline) return deny(actor);
    }
    return deny(actor);
  }
  return { provision, activate: authenticate.bind(null, 'activate'), verify: authenticate.bind(null, 'verify'),
    recover: authenticate.bind(null, 'recover'), renew: authenticate.bind(null, 'renew') };
}
