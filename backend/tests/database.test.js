/* ERP COMPANY — FOODMANAGER
 * @file tests/database.test.js
 * @module Database/Tenancy
 * @layer Test
 * @description EN: Registry and lifecycle unit tests with injected clients.
 *              PT: Testes unitários de registro e ciclo com clientes injetados.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | TEST | Unit tests / Testes unitários
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';

const records = [
  { id: 'alpha', username: 'unit_alpha', password: 'test-fixture-alpha' },
  { id: 'beta', username: 'unit_beta', password: 'test-fixture-beta' }
];
const registry = () => readCompanyRegistry(JSON.stringify(records));
function factory({ rejectFirst = false, pingFailure = false, closeFailure = false } = {}) {
  const calls = [];
  return { calls, build(uri, options) {
    const item = { uri, options, opened: 0, closed: 0, pings: 0 };
    calls.push(item);
    return {
      async connect() { item.opened++; if (rejectFirst && calls.length === 1) throw Error('private detail'); },
      db(name) { return { databaseName: name, async command() {
        item.pings++; if (pingFailure && item.pings > 1) throw Error('private detail');
      } }; },
      async close() { item.closed++; if (closeFailure) throw Error('private detail'); }
    };
  } };
}
test('registry maps company identifiers to dedicated databases', () => {
  const r = registry();
  assert.deepEqual(r.ids, ['alpha','beta']);
  assert.equal(r.lookup('alpha').database, 'foodmanager_test_alpha');
  assert.equal(r.lookup('constructor'), undefined);
  assert.ok(Object.isFrozen(r.lookup('alpha')));
});
for (const raw of ['invalid','{}','[null]',JSON.stringify([{...records[0],id:'../admin'}]),JSON.stringify([{...records[0],database:'other'}]),JSON.stringify([records[0], records[0]]),JSON.stringify([records[0],{...records[1],username:records[0].username}]),JSON.stringify([records[0],{...records[1],password:records[0].password}]),JSON.stringify([{...records[0],password:''}])]) {
  test('invalid registry is rejected without details ' + raw.length, () => {
    assert.throws(() => readCompanyRegistry(raw), {message:'Invalid FoodManager test company registry.'});
  });
}
test('empty registry fails readiness', async () => {
  const mgr = createConnectionManager(readCompanyRegistry(), () => { throw Error('unexpected'); });
  assert.equal(await mgr.readiness(), false);
  await mgr.close();
});
test('unknown company cannot create connection', async () => {
  const f = factory(), mgr = createConnectionManager(registry(), f.build);
  await assert.rejects(mgr.getDatabase('unknown'), {message:'Company database unavailable.'});
  assert.equal(f.calls.length, 0);
  await mgr.close();
});
test('concurrent requests share only the same company pool; distinct credentials per company', async () => {
  const f = factory(), mgr = createConnectionManager(registry(), f.build);
  const [a,b,a2] = await Promise.all([mgr.getDatabase('alpha'),mgr.getDatabase('beta'),mgr.getDatabase('alpha')]);
  assert.equal(a,a2);
  assert.notEqual(a,b);
  assert.equal(f.calls.length,2);
  assert.equal(f.calls[0].options.authSource,'foodmanager_test_alpha');
  assert.equal(f.calls[1].options.authSource,'foodmanager_test_beta');
  assert.notEqual(f.calls[0].options.auth.username,f.calls[1].options.auth.username);
  assert.equal(f.calls[0].uri,'mongodb://127.0.0.1:27018');
  assert.equal(f.calls[0].options.directConnection,true);
  assert.equal(await mgr.readiness(),true);
  await mgr.close();
  await mgr.close();
  assert.deepEqual(f.calls.map(x=>x.closed),[1,1]);
  assert.equal(await mgr.readiness(),false);
  await assert.rejects(mgr.getDatabase('alpha'));
});
test('failed connection closes client, masks errors and permits retry', async () => {
  const f = factory({rejectFirst:true}), mgr = createConnectionManager(registry(),f.build);
  await assert.rejects(mgr.getDatabase('alpha'), {message:'Company database unavailable.'});
  assert.equal(f.calls[0].closed,1);
  assert.equal((await mgr.getDatabase('alpha')).databaseName,'foodmanager_test_alpha');
  await mgr.close();
});
test('failed ping marks readiness unavailable', async () => {
  const f = factory({pingFailure:true}), mgr = createConnectionManager(registry(),f.build);
  assert.equal(await mgr.readiness(),false);
  await mgr.close();
});
test('close failure is reported generically after attempting all clients', async () => {
  const f = factory({closeFailure:true}), mgr = createConnectionManager(registry(),f.build);
  await mgr.readiness();
  await assert.rejects(mgr.close(), {message:'Company database unavailable.'});
  assert.deepEqual(f.calls.map(x=>x.closed),[1,1]);
});
test('close while connecting rejects pending delivery and closes eventual client', async () => {
  const f = factory(), mgr = createConnectionManager(registry(),f.build);
  const pending = mgr.getDatabase('alpha');
  const closing = mgr.close();
  await assert.rejects(pending);
  await closing;
  assert.equal(f.calls[0].closed,1);
});
