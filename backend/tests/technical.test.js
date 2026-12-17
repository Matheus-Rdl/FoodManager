/* ERP COMPANY — FOODMANAGER
 * @file tests/technical.test.js
 * @module TechnicalIdentity
 * @layer Test
 * @description EN: Technical identity tests.
 *              PT: Testes da identidade técnica.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | TEST | Technical identity and MFA / Identidade técnica e MFA
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { technicalKey } from '../src/config/environment.js';
import { createAudit } from '../src/core/audit/service.js';
import { enrollment, open, seal, totp, valid } from '../src/core/technical/mfa.js';
import { createTechnical, technicalFor } from '../src/core/technical/service.js';
import { fingerprint, recoverySet } from '../src/core/technical/recovery.js';

const scope = { company: 'alpha', unit: 'hq' };
const actor = randomUUID(), password = randomUUID() + '!8';
const denied = { status: 401 };
function fixture() {
  const key = randomBytes(32);
  let at = 900000, doc, offline = false;
  const log = [];
  const now = () => at;
  const trail = createAudit({ ...scope, now, warn() {}, store: {
    async append(row) { if (offline) throw new Error(); log.push(row); },
    async deliver(source, id, row) { log.push(row); },
  } });
  const store = {
    async read(id) { return id === doc?._id ? structuredClone(doc) : null; },
    async save(next) {
      if (next.revision !== (doc?.revision ?? 0)) return false;
      doc = structuredClone(next);
      doc.revision++;
      return true;
    },
  };
  const api = createTechnical({ ...scope, key, now, store, trail });
  return { ...api, log, doc: () => doc, tick: (ms = 30000) => { at += ms; },
    fail: () => { offline = true; }, code: () => totp(open(key, doc._id, doc.sealed), at) };
}
async function active() {
  const f = fixture();
  await f.provision(actor, password);
  const { codes } = await f.activate(actor, password, f.code());
  f.tick();
  return { ...f, codes };
}

test('TOTP • RFC 6238, seis dígitos, intervalo e importação Base32', () => {
  const secret = Buffer.from('12345678901234567890');
  assert.equal(totp(secret, 59000), '287082');
  assert.equal(totp(secret, 1111111109000), '081804');
  assert.equal(valid(secret, 60000, '287082'), false);
  assert.equal(valid(secret, 59000, 287082), false);
  assert.equal(new URL(enrollment(secret, actor)).searchParams.get('secret'), 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
});

test('MFA • chave externa obrigatória e configuração desabilitada por padrão', () => {
  assert.equal(technicalFor(null, scope, {}), null);
  for (const value of ['bad', '', '0'.repeat(64)]) {
    assert.throws(() => technicalKey({ FOODMANAGER_TECHNICAL_KEY: value }));
  }
});

test('MFA • adulteração, escopo trocado e chave incorreta', () => {
  const key = randomBytes(32), secret = randomBytes(20);
  const box = seal(key, actor, secret);
  assert.deepEqual(open(key, actor, box), secret);
  assert.throws(() => open(randomBytes(32), actor, box));
  assert.throws(() => open(key, actor + 'x', box));
  assert.throws(() => open(key, actor, box.slice(0, -1) + (box.endsWith('A') ? 'B' : 'A')));
});

test('Recuperação • dez códigos independentes com hash', () => {
  const codes = recoverySet();
  assert.equal(new Set(codes.map(fingerprint)).size, 10);
  assert.equal(fingerprint(null), null);
  assert.equal(fingerprint({}), null);
});

test('MFA • provisionamento pendente expira e não concede acesso', async () => {
  const f = fixture();
  await assert.rejects(f.provision(actor, ''), { status: 422 });
  await f.provision(actor, password);
  await assert.rejects(f.verify(actor, password, f.code()), denied);
  f.tick(600000);
  await assert.rejects(f.activate(actor, password, f.code()), denied);
  await f.provision(actor, password);
  assert.equal(f.doc().state, 'pending');
});

test('MFA • senha, código inválido, expiração, repetição e ausência de sessão comercial', async () => {
  const f = await active();
  await assert.rejects(f.provision(actor, password), denied);
  await assert.rejects(f.verify(actor, password + 'x', f.code()), denied);
  await assert.rejects(f.verify(actor, password, 'short'), denied);
  const expired = f.code();
  do { f.tick(); } while (expired === f.code());
  await assert.rejects(f.verify(actor, password, expired), denied);
  assert.deepEqual(await f.verify(actor, password, f.code()), { actor, ...scope, method: 'totp' });
  await assert.rejects(f.verify(actor, password, f.code()), denied);
});

test('MFA • bloqueio após cinco falhas e liberação após quinze minutos', async () => {
  const f = await active();
  for (let i = 0; i < 5; i++) await assert.rejects(f.verify(actor, password, ''), denied);
  await assert.rejects(f.recover(actor, password, f.codes[0]), denied);
  f.tick(900000);
  await f.verify(actor, password, f.code());
});

test('Recuperação • senha obrigatória, consumo único e renovação somente por TOTP', async () => {
  const f = await active();
  await assert.rejects(f.recover(actor, '', f.codes[0]), denied);
  await f.recover(actor, password, f.codes[0]);
  await assert.rejects(f.recover(actor, password, f.codes[0]), denied);
  await assert.rejects(f.renew(actor, password, f.codes[1]), denied);
  const { codes } = await f.renew(actor, password, f.code());
  await assert.rejects(f.recover(actor, password, f.codes[1]), denied);
  await f.recover(actor, password, codes[0]);
  assert.equal(f.doc().hashes.length, 9);
  assert.ok(f.log.every(row => row.channel === 'technical'));
  const data = JSON.stringify([f.doc(), f.log]);
  for (const value of [password, ...codes, ...f.codes]) assert.ok(!data.includes(value));
  assert.ok(!JSON.stringify(f.log).includes(f.doc().sealed));
});

test('MFA • ausência de auditoria impede uso sem consumir o código', async () => {
  const f = await active();
  f.fail();
  await assert.rejects(f.recover(actor, password, f.codes[0]), { status: 503 });
  assert.equal(f.doc().hashes.length, 10);
});
