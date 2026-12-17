/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/grants.js
 * @module TechnicalOperations
 * @layer Domain
 * @description EN: One-time grants.
 *              PT: Autorizações de uso único.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | One-time grants / Autorizações de uso único
 */

import { createHash, randomBytes, randomUUID, verify } from 'node:crypto';
import { HttpProblem } from '../http/problem.js';
import { source } from './grantRepository.js';

const id = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const digest = v => createHash('sha256').update(v).digest('hex');
const facts = ({ actor, action, target, deviceId, nonce, reason }) =>
  ({ actor, action, target, deviceId, nonce, reason });
const lifetime = 300000;

export function createGrants({ company, unit, technical, store, trail, now = Date.now,
  ownerKey = async () => null }) {
  const scope = { company, unit };
  async function deny(actor) {
    await trail.record('technical.refused', { actor });
    throw new HttpProblem(403);
  }
  async function issue({ actor, password, code }, { action, target, deviceId, reason }, review) {
    const recovery = action === 'recover';
    if (!id(actor) || !id(target) || !['setup', 'reset', 'recover'].includes(action) ||
        (recovery && (!id(deviceId) || !['lost', 'damaged', 'unavailable'].includes(reason) ||
          !Array.isArray(review))) || (!recovery && (deviceId !== undefined || reason !== undefined))) {
      return deny(actor);
    }
    const result = await technical.verify(actor, password, code);
    if (result.actor !== actor || result.company !== company || result.unit !== unit ||
        result.method !== 'totp') return deny(actor);
    const token = randomBytes(32).toString('base64url');
    const issuedAt = now();
    const doc = { ...scope, _id: digest(token), nonce: randomUUID(), actor, action, target,
      deviceId: deviceId ?? null, reason: reason ?? null, issuedAt, expiresAt: issuedAt + lifetime,
      state: 'open' };
    // EN: The owner signs the exact device review, never the bearer token.
    // PT: O proprietário assina a revisão exata dos dispositivos, sem receber o token.
    const challenge = recovery ? JSON.stringify(['FoodManager/recover/v1', company, unit, actor,
      target, deviceId, reason, doc.nonce, doc.expiresAt, review]) : undefined;
    if (recovery) doc.reviewHash = digest(challenge);
    const row = await trail.stage(doc, 'grant.issued', facts(doc), true);
    await store.insert(doc);
    await trail.publish(source, doc, row);
    return { actor, token, expiresAt: doc.expiresAt, challenge };
  }
  async function close({ actor, token }, request) {
    if (!id(actor) || typeof token !== 'string' || !/^[\w-]{43}$/.test(token)) return deny(actor);
    const doc = await store.read(digest(token), actor);
    if (!doc || doc.company !== company || doc.unit !== unit || doc.actor !== actor ||
        now() < doc.issuedAt || !(doc.expiresAt > now()) ||
        doc.expiresAt !== doc.issuedAt + lifetime) return deny(actor);
    if (request) {
      if (doc.action !== request.action || doc.target !== request.target ||
          doc.deviceId !== (request.deviceId ?? null)) return deny(actor);
      if (doc.action === 'recover') {
        const { challenge, signature, review } = request;
        const expected = JSON.stringify(['FoodManager/recover/v1', company, unit, actor,
          doc.target, doc.deviceId, doc.reason, doc.nonce, doc.expiresAt, review]);
        if (challenge !== expected || doc.reviewHash !== digest(expected) ||
            typeof signature !== 'string' || !/^[\w-]{86}$/.test(signature)) return deny(actor);
        const key = await ownerKey({ ...scope, owner: doc.target });
        if (key?.type !== 'public' || key.asymmetricKeyType !== 'ed25519' ||
            !verify(null, Buffer.from(expected), key, Buffer.from(signature, 'base64url'))) return deny(actor);
      }
    }
    const state = request ? 'used' : 'revoked';
    const row = await trail.stage({}, 'grant.' + state, facts(doc), true);
    if (now() >= doc.expiresAt || !await store.close(doc, state, row)) return deny(actor);
    await trail.publish(source, doc, row);
    return { ...scope, actor, role: 'technicalAdmin', mfa: true, expiresAt: doc.expiresAt,
      target: doc.target, nonce: doc.nonce, reason: doc.reason };
  }
  return { issue, consume: close, revoke: async principal => { await close(principal); } };
}
