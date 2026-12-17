/* ERP COMPANY — FOODMANAGER
 * @file integration/grants.test.js
 * @module TechnicalOperations
 * @layer Test
 * @description EN: MongoDB grant tests.
 *              PT: Testes de autorização no MongoDB.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | TEST | MongoDB grant tests / Testes de autorização no MongoDB
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { randomBytes } from 'node:crypto';
import { createTechnical } from '../src/core/technical/service.js';
import { open, totp } from '../src/core/technical/mfa.js';
import { mongoAudit } from '../src/core/audit/repository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoTechnical } from '../src/core/technical/repository.js';
import { generateKeyPairSync, sign } from 'node:crypto';
import { operationsFor } from '../src/core/technical/operations.js';
import { createDevices } from '../src/auth/devices.js';
import { mongoDevices } from '../src/auth/deviceRepository.js';
import { matches } from '../src/auth/password.js';

test('MongoDB • emissão técnica, disputa, recuperação assinada e senha provisória', async () => {
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(), ['alpha', 'beta']);
  const connections = createConnectionManager(registry);
  const company = 'alpha', unit = randomUUID(), name = randomUUID(), owner = randomUUID();
  const scope = { company, unit };
  const db = await connections.getDatabase(company);
  assert.equal(db.databaseName, 'foodmanager_test_alpha');
  const key = randomBytes(32);
  const env = { FOODMANAGER_TECHNICAL_KEY: key.toString('hex') };
  const keys = generateKeyPairSync('ed25519');
  const resolve = async ctx => ctx.owner === owner && ctx.unit === unit ? keys.publicKey : null;
  const api = operationsFor(connections, scope, env, resolve);
  const trail = createAudit({ ...scope, store: mongoAudit(connections, company, unit) });
  const devices = createDevices({ ...scope, trail, store: mongoDevices(connections, company, unit) });
  const account = { _id: name, actor: owner, company, revision: randomUUID(), units: [unit],
    access: [{ unit, roles: ['owner'], grants: [], custom: [], denials: [] }],
    active: true, member: true, sessions: [], failures: [] };
  const accounts = db.collection('auth_accounts_v1');
  async function issue(input) {
    const actor = randomUUID(), password = randomUUID() + '6!';
    const clock = createTechnical({ ...scope, key, now: () => 900000, trail,
      store: mongoTechnical(connections, company, unit) });
    await clock.provision(actor, password);
    const doc = await db.collection('technical_identities_v1').findOne({ ...scope, actor });
    const secret = open(key, doc._id, doc.sealed);
    await clock.activate(actor, password, totp(secret, 900000));
    const at = Date.now();
    try { return await api.issue({ actor, password, code: totp(secret, at) }, input); }
    catch (e) {
      if (e.status !== 401 || Math.floor(at / 30000) === Math.floor(Date.now() / 30000)) throw e;
      return api.issue({ actor, password, code: totp(secret, Date.now()) }, input);
    }
  }
  try {
    assert.equal(operationsFor(connections, scope, {}), null);
    await accounts.insertOne(account);
    const setup = { name, action: 'setup' };
    const first = await issue(setup);
    const results = await Promise.allSettled([api.execute(first, setup),
      operationsFor(connections, scope, env).execute(first, setup)]);
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
    assert.equal(results.find(r => r.status === 'rejected').reason.status, 403);
    const original = await devices.enroll(account, results.find(r => r.value).value.code);
    const pending = await devices.enroll(account);
    const recovery = { name, action: 'recover', deviceId: pending.data.id, reason: 'lost' };
    const grant = await issue(recovery);
    const proof = { ...recovery, challenge: grant.challenge,
      signature: sign(null, Buffer.from(grant.challenge), keys.privateKey).toString('base64url') };
    await assert.rejects(operationsFor(connections, scope, env).execute(grant, proof), { status: 403 });
    await assert.rejects(devices.check(pending.token), { status: 401 });
    const result = await api.execute(grant, proof);
    assert.equal(result.reviewRequired, true);
    assert.ok(await devices.check(pending.token));
    assert.ok(await devices.check(original.token));
    await assert.rejects(api.execute(grant, proof), { status: 403 });
    const reset = { name, action: 'reset' };
    const revoked = await issue(reset);
    await api.revoke(revoked);
    await assert.rejects(api.execute(revoked, reset), { status: 403 });
    const passwordGrant = await issue(reset);
    const out = await api.execute(passwordGrant, reset);
    assert.ok(await matches(out.password, (await accounts.findOne({ _id: name })).temporary.hash));
    await assert.rejects(api.execute(passwordGrant, reset), { status: 403 });
    const grants = await db.collection('technical_grants_v1').find(scope).toArray();
    assert.equal(grants.filter(d => d.state === 'used').length, 3);
    assert.equal(grants.filter(d => d.state === 'revoked').length, 1);
    const logs = await db.collection('security_audit_v1').find(scope).toArray();
    assert.equal(logs.filter(r => r.event === 'device.recovered' && r.result === 'success').length, 1);
    for (const value of [first.token, grant.token, proof.signature, out.password]) {
      assert.ok(!JSON.stringify([grants, logs]).includes(value));
    }
  } finally {
    try {
      await accounts.deleteOne({ _id: name, actor: owner, company });
      for (const collection of ['auth_devices_v1', 'technical_identities_v1', 'technical_grants_v1',
        'security_pending_v1', 'security_audit_v1']) await db.collection(collection).deleteMany(scope);
    } finally { await connections.close(); }
  }
});
