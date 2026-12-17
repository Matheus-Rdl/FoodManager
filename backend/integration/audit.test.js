/* ERP COMPANY — FOODMANAGER
 * @file integration/audit.test.js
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
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { createDevices } from '../src/auth/devices.js';
import { mongoDevices } from '../src/auth/deviceRepository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';

test('MongoDB • recuperação concorrente, isolamento, paginação e revogação com auditoria indisponível', async () => {
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(), ['alpha', 'beta']);
  let connections = createConnectionManager(registry);
  const company = 'alpha', unit = randomUUID(), actor = randomUUID();
  const scope = { company, unit };
  const account = { actor, company, member: true, active: true, units: [unit],
    access: [{ unit, roles: ['manager'], custom: [], grants: [], denials: [] }] };
  const setup = () => mongoAudit(connections, company, unit);
  const fixed = { ...scope, now: () => 123456 };
  const unavailable = async () => { throw new Error(); };
  const filter = { limit: 1, result: null, cursor: null };
  try {
    const db = await connections.getDatabase(company);
    assert.equal(db.databaseName, 'foodmanager_test_alpha');
    const store = mongoDevices(connections, company, unit);
    const trail = createAudit({ ...fixed, store: setup() });
    const devices = createDevices({ ...scope, store, trail });
    const { token, data: { id } } = await devices.enroll(account);
    await devices.manage(account, 'approve', { id, name: 'PC', purpose: 'PDV', confirm: true, expiresAt: null });
    const offline = createAudit({ ...fixed, warn() {}, store: { ...setup(), append: unavailable, deliver: unavailable } });
    const emergency = createDevices({ ...scope, store, trail: offline });
    const note = randomUUID();
    await emergency.manage(account, 'revoke', { id, reason: note, confirm: true });
    await assert.rejects(emergency.check(token), { status: 401 });
    const queued = (await store.find({ id })).auditPending;
    assert.equal(queued.length, 1);
    assert.equal(queued[0].event, 'device.revoke');
    assert.ok(!JSON.stringify(queued).includes(note));
    // EN: Simulate a crash after insert but before acknowledgement.
    // PT: Simular interrupção após inserir e antes de confirmar a entrega.
    await setup().append(queued[0]);
    await connections.close();
    connections = createConnectionManager(registry);
    const repo = setup();
    await Promise.all([repo.recover(), setup().recover()]);
    const persisted = await connections.getDatabase(company);
    const rows = await persisted.collection('security_audit_v1').find(scope).toArray();
    assert.equal(rows.filter(r => r.event === 'device.revoke').length, 1);
    assert.equal(rows.filter(r => r.event === 'device.refused').length, 1);
    assert.equal((await mongoDevices(connections, company, unit).find({ id })).auditPending.length, 0);
    assert.equal(await persisted.collection('security_pending_v1').countDocuments(scope), 0);
    const ids = new Set();
    do {
      const page = await repo.page(filter);
      assert.equal(page.rows.length, 1);
      const row = page.rows[0];
      assert.ok(!ids.has(row._id) && row.result !== 'attempt');
      ids.add(row._id);
      filter.cursor = page.next;
    } while (filter.cursor);
    assert.equal(ids.size, 4);
    assert.equal((await repo.page({ ...filter, result: 'denied' })).rows[0].event, 'device.refused');
    assert.equal((await mongoAudit(connections, 'beta', unit).page(filter)).rows.length, 0);
    assert.equal((await mongoAudit(connections, company, randomUUID()).page(filter)).rows.length, 0);
    await assert.rejects(repo.append({ ...queued[0], unit: 'other' }), TypeError);
  } finally {
    try {
      const db = await connections.getDatabase(company);
      if (db.databaseName === 'foodmanager_test_alpha') {
        for (const name of ['auth_devices_v1', 'security_pending_v1', 'security_audit_v1']) {
          await db.collection(name).deleteMany(scope);
        }
      }
    } finally { await connections.close(); }
  }
});
