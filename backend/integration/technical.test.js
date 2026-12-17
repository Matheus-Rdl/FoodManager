/* ERP COMPANY — FOODMANAGER
 * @file integration/technical.test.js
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
import { randomUUID } from 'node:crypto';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { randomBytes } from 'node:crypto';
import { technicalFor, createTechnical } from '../src/core/technical/service.js';
import { open, totp } from '../src/core/technical/mfa.js';
import { mongoAudit } from '../src/core/audit/repository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoTechnical } from '../src/core/technical/repository.js';

test('MongoDB • MFA simultâneo, reinício, isolamento e canal técnico', async () => {
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(), ['alpha', 'beta']);
  const otherUnit = randomUUID();
  const company = 'alpha', unit = randomUUID(), actor = randomUUID();
  const scope = { company, unit }, key = randomBytes(32);
  const env = { FOODMANAGER_TECHNICAL_KEY: key.toString('hex') };
  const password = randomUUID() + '5!';
  let connections = createConnectionManager(registry);
  const service = () => technicalFor(connections, scope, env);
  try {
    const db = await connections.getDatabase(company);
    assert.equal(db.databaseName, 'foodmanager_test_alpha');
    const clock = at => createTechnical({ ...scope, key, now: () => at,
      store: mongoTechnical(connections, company, unit),
      trail: createAudit({ ...scope, store: mongoAudit(connections, company, unit) }) });
    const api = clock(900000);
    const uri = await api.provision(actor, password);
    const doc = await db.collection('technical_identities_v1').findOne(scope);
    assert.ok(!JSON.stringify(doc).includes(new URL(uri).searchParams.get('secret')));
    const secret = open(key, doc._id, doc.sealed);
    const { codes } = await api.activate(actor, password, totp(secret, 900000));
    await connections.close();
    connections = createConnectionManager(registry);
    const fresh = service();
    const parallel = async call => {
      const results = await Promise.allSettled([call(), call()]);
      assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
      assert.equal(results.find(r => r.status === 'rejected').reason.status, 401);
    };
    await parallel(() => clock(930000).verify(actor, password, totp(secret, 930000)));
    await parallel(() => fresh.recover(actor, password, codes[0]));
    for (const other of [{ company: 'beta', unit }, { company, unit: otherUnit }]) {
      await assert.rejects(technicalFor(connections, other, env).recover(actor, password, codes[1]), { status: 401 });
    }
    const current = await connections.getDatabase(company);
    const saved = await current.collection('technical_identities_v1').findOne(scope);
    assert.equal(saved.hashes.length, 9);
    assert.deepEqual(saved.auditPending, []);
    assert.equal(await current.collection('auth_accounts_v1').countDocuments(scope), 0);
    const journal = mongoAudit(connections, company, unit);
    const delayed = createTechnical({ ...scope, key, now: () => 960000,
      store: mongoTechnical(connections, company, unit),
      trail: createAudit({ ...scope, warn() {}, store: {
        ...journal, async deliver() { throw new Error(); },
      } }) });
    await delayed.verify(actor, password, totp(secret, 960000));
    const rows = current.collection('technical_identities_v1');
    assert.equal((await rows.findOne(scope)).auditPending.length, 1);
    await Promise.all([journal.recover(), journal.recover()]);
    assert.deepEqual((await rows.findOne(scope)).auditPending, []);
    const events = await current.collection('security_audit_v1').find(scope).toArray();
    assert.ok(events.every(row => row.channel === 'technical'));
    assert.equal(events.filter(row => row.event === 'mfa.recovered' && row.result === 'success').length, 1);
    const view = await mongoAudit(connections, company, unit).page({ limit: 10, result: null, cursor: null });
    assert.deepEqual(view.rows, []);
  } finally {
    try {
      for (const id of ['alpha', 'beta']) {
        const db = await connections.getDatabase(id);
        if (db.databaseName === 'foodmanager_test_' + id) {
          for (const name of ['technical_identities_v1', 'security_pending_v1', 'security_audit_v1']) {
            await db.collection(name).deleteMany({ company: id, actor, unit: { $in: [unit, otherUnit] } });
          }
        }
      }
    } finally { await connections.close(); }
  }
});
