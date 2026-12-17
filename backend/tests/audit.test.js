/* ERP COMPANY — FOODMANAGER
 * @file tests/audit.test.js
 * @module Audit
 * @layer Test
 * @description EN: Audit tests.
 *              PT: Testes de auditoria.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | TEST | Persistent audit / Auditoria persistente
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { entry } from '../src/core/audit/sanitizer.js';
import { createAudit } from '../src/core/audit/service.js';
import { createAuth } from '../src/auth/service.js';
import { createDevices } from '../src/auth/devices.js';
import { createHash } from 'node:crypto';

const scope = { company: 'alpha', unit: 'loja' };
const token = randomUUID();
const hash = createHash('sha256').update(token).digest('hex');
const now = () => 100;
const actor = randomUUID();
const input = { limit: 5, result: null, cursor: null };
const browser = { check: async () => 'fixture' };
const unavailable = async () => { throw new Error('private'); };
function fixture(store = {}) {
  const warnings = [];
  const trail = createAudit({ ...scope, store, now, warn: v => warnings.push(v) });
  let doc = { _id: 'probe', actor, company: 'alpha', units: ['loja'], member: true, active: true,
    revision: randomUUID(), sessions: [{ hash, started: 10, last: 20, unit: 'loja' }],
    access: [{ unit: 'loja', roles: ['manager'], denials: [], grants: [], custom: [] }] };
  const accounts = { byGrant: async () => null, byToken: async () => structuredClone(doc), byName: async () => structuredClone(doc),
    save: async next => { doc = structuredClone(next); return true; } };
  const auth = createAuth({ ...scope, now, accounts, trail, devices: browser, write() {},
    authorizeReset: (_, ctx) => ({ ...ctx, actor: 'operator', role: 'technicalAdmin', mfa: true, expiresAt: 101 }) });
  return { trail, auth, warnings, doc: () => doc };
}

test('projeção por lista permitida descarta segredos e conteúdo livre', () => {
  const secret = randomUUID();
  const row = entry('alpha', 'loja', 100, 'device.approve', { actor, password: secret,
    token: secret, cookies: secret, credentials: { secret }, code: secret, key: secret, reason: secret,
    company: 'beta', event: secret, deviceId: {}, after: 'authorized', before: secret });
  assert.equal(row.actor, actor);
  assert.equal(row.company, 'alpha');
  assert.equal(row.after, 'authorized');
  assert.ok(!JSON.stringify(row).includes(secret));
  assert.throws(() => entry('alpha', 'loja', 1, secret), TypeError);
});

test('falha no registro prévio impede emissão privilegiada de senha e código', async () => {
  const f = fixture({ append: unavailable });
  const before = structuredClone(f.doc());
  await assert.rejects(f.auth.issueTemporary('probe'), { status: 503 });
  assert.deepEqual(f.doc(), before);
  let writes = 0;
  const devices = createDevices({ ...scope, now, trail: f.trail,
    store: { find: async () => null, save: async () => { writes++; return true; } },
    authorizeSetup: (_, ctx) => ({ ...ctx, actor: 'tech', role: 'technicalAdmin', mfa: true, expiresAt: 101 }) });
  await assert.rejects(devices.issue(actor), { status: 503 });
  assert.equal(writes, 0);
  assert.deepEqual(f.warnings, ['audit.unavailable', 'audit.unavailable']);
});

test('logout continua permitido se a coleção de auditoria falhar', async () => {
  const f = fixture({ deliver: unavailable });
  await f.auth.session(token, 'logout');
  assert.equal(f.doc().sessions.length, 0);
  assert.equal(f.doc().auditPending[0].event, 'logout');
  assert.deepEqual(f.warnings, ['audit.unavailable']);
});

test('gestor precisa de ambos os direitos e o servidor relê o vínculo antes de responder', async () => {
  let reads = 0;
  const f = fixture({ append: async () => {}, page: async () => {
    reads++;
    f.doc().access[0].denials.push('audit.attempts');
    return { rows: [] };
  } });
  await assert.rejects(f.auth.auditPage(token, null, input), { status: 403 });
  await assert.rejects(f.auth.auditPage(token, null, input), { status: 403 });
  f.doc().access[0].denials = [];
  f.doc().access[0].roles = ['attendant'];
  f.doc().access[0].grants = ['audit.business', 'audit.attempts'];
  await assert.rejects(f.auth.auditPage(token, null, input), { status: 403 });
  assert.equal(reads, 1);
});

test('consulta falha fechada sem registro e rejeita cursor, filtro ou tamanho inválidos', async () => {
  const f = fixture({ append: unavailable, page: async () => ({ rows: [] }) });
  await assert.rejects(f.auth.auditPage(token, null, input), { status: 503 });
  for (const change of [{ limit: 0 }, { limit: 101 }, { limit: 1.5 }, { result: 'technical' },
    { cursor: { id: { $gt: '' }, at: 1 } }]) {
    await assert.rejects(f.trail.page({ ...input, ...change }), { status: 422 });
  }
});

test('tentativa técnica e resultado persistido usam IDs distintos e correlacionados', async () => {
  const rows = [];
  const f = fixture({ append: async r => rows.push(r), deliver: async (_, key, r) => rows.push(r) });
  const result = await f.auth.issueTemporary('probe');
  assert.deepEqual(rows.map(r => r.result), ['attempt', 'success']);
  assert.equal(rows[1].attempt, rows[0]._id);
  assert.notEqual(rows[1]._id, rows[0]._id);
  assert.ok(rows.every(r => r.channel === 'technical' && r.target === actor && r.actor === 'operator'));
  assert.ok(!JSON.stringify(rows).includes(result.password));
});
