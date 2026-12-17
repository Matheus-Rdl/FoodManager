/* ERP COMPANY — FOODMANAGER
 * @file tests/grants.test.js
 * @module TechnicalOperations
 * @layer Test
 * @description EN: Grant policy tests.
 *              PT: Testes de autorização.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | TEST | Grant policy tests / Testes de autorização
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { createGrants } from '../src/core/technical/grants.js';
import { createAudit } from '../src/core/audit/service.js';

const scope = { company: 'alpha', unit: 'one' };
const user = { actor: 'operator' };
const reset = { action: 'reset', target: 'owner' };
const recovery = { ...reset, action: 'recover', deviceId: 'pc', reason: 'lost' };
const denied = { status: 403 };
function fixture() {
  let time = 1000, doc, down = false;
  const rows = [];
  const now = () => time;
  const trail = createAudit({ ...scope, now, warn() {}, store: {
    async append(row) { if (down) throw Error(); rows.push(row); },
    async deliver(source, key, row) { rows.push(row); },
  } });
  const store = {
    async insert(d) { doc = structuredClone(d); },
    async read(id, actor) {
      if (doc?._id === id && doc.actor === actor && doc.state === 'open') return structuredClone(doc);
    },
    async close(d, state) {
      if (doc.state !== 'open' || d._id !== doc._id) return false;
      doc.state = state;
      return true;
    },
  };
  const technical = { verify: async actor => ({ ...scope, actor, method: 'totp' }) };
  const api = options => createGrants({ ...scope, technical, store, trail, now, ...options });
  return { ...api(), api, rows, read: () => doc, advance: ms => { time += ms; }, fail: () => { down = true; } };
}

test('Privilégios • prazo de cinco minutos e limite exato', async () => {
  const f = fixture();
  const p = await f.issue(user, reset);
  assert.equal(p.expiresAt, 301000);
  f.advance(300000);
  await assert.rejects(f.consume(p, reset), denied);
});
test('Privilégios • operador, token, empresa, unidade, ação e alvo', async () => {
  const f = fixture();
  const p = await f.issue(user, reset);
  for (const change of [{ actor: 'other' }, { token: 'a'.repeat(43) }]) {
    await assert.rejects(f.consume({ ...p, ...change }, reset), denied);
  }
  for (const change of [{ company: 'beta' }, { unit: 'two' }]) {
    await assert.rejects(f.api(change).consume(p, reset), denied);
  }
  for (const change of [{ target: 'someone' }, { action: 'setup' }]) {
    await assert.rejects(f.consume(p, { ...reset, ...change }), denied);
  }
  await f.consume(p, reset);
  await assert.rejects(f.consume(p, reset), denied);
  assert.ok(!JSON.stringify([f.rows, f.read()]).includes(p.token));
});
test('Privilégios • revogação definitiva e concorrência', async () => {
  const f = fixture();
  const p = await f.issue(user, reset);
  await f.revoke(p);
  await assert.rejects(f.consume(p, reset), denied);
  const q = await f.issue(user, reset);
  const results = await Promise.allSettled([f.revoke(q), f.consume(q, reset)]);
  assert.equal(results.filter(x => x.status === 'fulfilled').length, 1);
});
test('Privilégios • falha de auditoria impede emissão e consumo', async () => {
  const f = fixture();
  const p = await f.issue(user, reset);
  f.fail();
  await assert.rejects(f.consume(p, reset), { status: 503 });
  await assert.rejects(f.issue(user, reset), { status: 503 });
  assert.equal(f.read().state, 'open');
});
test('Privilégios • recusa identidade sem TOTP, ação desconhecida e justificativa livre', async () => {
  const f = fixture();
  await assert.rejects(f.api({ technical: { verify: async () =>
    ({ ...scope, ...user, method: 'recovery' }) } }).issue(user, reset), denied);
  await assert.rejects(f.issue(user, { ...reset, action: 'admin' }), denied);
  await assert.rejects(f.issue(user, { ...recovery, reason: 'texto' }, []), denied);
  assert.equal(f.read(), undefined);
});
test('Recuperação • assinatura independente, revisão e navegador vinculados', async () => {
  const f = fixture();
  const keys = generateKeyPairSync('ed25519');
  const review = [['pc', 'pending', 'rev', null]];
  const p = await f.issue(user, recovery, review);
  const signature = sign(null, Buffer.from(p.challenge), keys.privateKey).toString('base64url');
  const request = { ...recovery, challenge: p.challenge, signature, review };
  await assert.rejects(f.consume(p, request), denied);
  const service = f.api({ ownerKey: async () => keys.publicKey });
  for (const change of [{ review: [] }, { deviceId: 'tablet' }, { signature: 'x'.repeat(86) },
    { challenge: 'alterado' }]) await assert.rejects(service.consume(p, { ...request, ...change }), denied);
  await service.consume(p, request);
  assert.ok(f.rows.every(r => r.channel === 'technical'));
  assert.ok(!JSON.stringify(f.rows).includes(signature));
});
