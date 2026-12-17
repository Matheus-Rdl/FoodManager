/* ERP COMPANY — FOODMANAGER
 * @file integration/devices.test.js
 * @module Authentication
 * @layer Test
 * @description EN: Device lifecycle tests.
 *              PT: Testes do ciclo de dispositivos.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | TEST | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | TEST | Device authorization / Autorização de dispositivos
 */

import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { hashPassword } from '../src/auth/password.js';
import { createAuth } from '../src/auth/service.js';
import { mongoAccounts } from '../src/auth/repository.js';
import { createDevices } from '../src/auth/devices.js';
import { mongoDevices } from '../src/auth/deviceRepository.js';
import { createApp } from '../src/app.js';

test('MongoDB e HTTP • primeiro acesso, isolamento, dois navegadores e revogação concorrente', async t => {
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(), ['alpha','beta']);
  const connections = createConnectionManager(registry);
  const company = 'alpha', unit = randomUUID(), actor = randomUUID();
  const db = await connections.getDatabase(company);
  assert.equal(db.databaseName, 'foodmanager_test_alpha');
  const records = db.collection('auth_accounts_v1');
  const browsers = db.collection('auth_devices_v1');
  const input = { username: randomUUID(), password: randomUUID() };
  const scope = { company, unit };
  const store = mongoDevices(connections, company, unit);
  let time = Date.now();
  const trail = createAudit({ ...scope, store: mongoAudit(connections, company, unit) });
  const devices = createDevices({ ...scope, trail, store, now: () => time, authorizeSetup: (_, ctx) => ({ ...ctx, actor: 'probe',
    mfa: true, role: 'technicalAdmin', expiresAt: Date.now() + 60000 }) });
  const accounts = mongoAccounts(connections, company);
  const auth = createAuth({ ...scope, trail, devices, accounts, write() {} });
  const server = createApp({ auth, writeLog() {} }).listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    try {
      await records.deleteOne({ _id: input.username, actor });
      await browsers.deleteMany(scope);
      await db.collection('security_audit_v1').deleteMany(scope);
    } finally { await connections.close(); }
  });
  await new Promise(resolve => server.once('listening', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const request = async (path, body, cookie = '', status = 200) => {
    const res = await fetch(origin + '/api/v1/auth/' + path, { method: body ? 'POST' : 'GET',
      headers: { origin, cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal(res.status, status, path);
    const header = res.headers.get('set-cookie') ?? '';
    return { cookie: header.split(';')[0], header, data: (await res.json()).data };
  };
  await records.insertOne({ _id: input.username, actor, company, revision: randomUUID(), units: [unit],
    access: [{ unit, roles: ['owner'], grants: [], custom: [], denials: [] }], active: true, member: true,
    temporary: { hash: await hashPassword(input.password), expiresAt: Date.now() + 3600000 },
    failures: [], sessions: [] });
  const { code } = await devices.issue(actor);
  await request('login', input, '', 401);
  const pc = await request('devices/activate', { ...input, code });
  assert.match(pc.header, /HttpOnly.*SameSite=Strict/);
  assert.match(pc.header, /Max-Age=/);
  const grant = await request('login', input, pc.cookie);
  assert.equal(grant.data.mustChangePassword, true);
  input.password = randomUUID();
  const change = { newPassword: input.password, confirmation: input.password };
  await request('password/first', change, grant.cookie, 401);
  const login = await request('password/first', change, pc.cookie + '; ' + grant.cookie);
  const admin = pc.cookie + '; ' + login.cookie;
  const tablet = await request('devices/request', input);
  const id = tablet.data.id;
  await request('login', input, tablet.cookie, 401);
  const approval = { id, confirm: true, name: 'Tablet', purpose: 'PDV', expiresAt: null };
  await request('devices/approve', { ...approval, company: 'beta' }, admin, 422);
  await request('devices/approve', approval, admin);
  const other = await request('login', input, tablet.cookie);
  const client = tablet.cookie + '; ' + other.cookie;
  await request('session', undefined, client);
  await request('session', undefined, pc.cookie + '; ' + other.cookie, 401);
  await request('session', undefined, client + '; ' + tablet.cookie, 401);
  for (const [c,u] of [['beta',unit], ['alpha',randomUUID()]]) {
    assert.equal(await mongoDevices(connections, c, u).find({ id }), null);
  }
  const list = (await request('devices', undefined, admin)).data;
  assert.equal(list.length, 2);
  assert.ok(list.every(d => d.lastAccess && !d.hash && !d.generation));
  const browserSecret = tablet.cookie.split('=')[1];
  const stored = JSON.stringify(await browsers.find(scope).toArray());
  for (const value of [code, browserSecret]) assert.ok(!stored.includes(value));
  // EN: Pause a login at account write. PT: Interromper o login antes de salvar a conta.
  const race = createAuth({ ...scope, trail, devices, write() {}, accounts: { ...accounts,
    async save(doc, revision) {
      await request('devices/revoke', { id, reason: 'Teste', confirm: true }, admin);
      return accounts.save(doc, revision);
    } } });
  await assert.rejects(race.login(input, browserSecret), { status: 401 });
  await request('session', undefined, client, 401);
  await request('login', input, tablet.cookie, 401);
  await request('session', undefined, admin);
  assert.equal((await accounts.byName(input.username)).sessions.length, 1);
  const temporary = await request('devices/request', input, tablet.cookie);
  await request('devices/approve', { ...approval, id: temporary.data.id, expiresAt: time + 3600000 }, admin);
  const visit = await request('login', input, temporary.cookie);
  time += 3600000;
  await request('session', undefined, temporary.cookie + '; ' + visit.cookie, 401);
  await request('session', undefined, admin);
  assert.equal((await accounts.byName(input.username)).sessions.length, 1);
  assert.equal((await browsers.findOne({ ...scope, id: temporary.data.id })).state, 'expired');
  const filters = { cursor: null, limit: 100, result: null };
  await request('audit', filters, client, 401);
  await request('audit', { ...filters, company: 'beta' }, admin, 422);
  const page = (await request('audit', filters, admin)).data;
  assert.ok(page.rows.some(row => row.event === 'device.revoke' && row.deviceId === id));
  assert.ok(page.rows.some(row => row.event === 'login.accepted' && row.deviceId === id));
  assert.ok(!page.rows.some(row => row.event === 'device.issue' || row.result === 'attempt'));
  const saved = JSON.stringify(await db.collection('security_audit_v1').find(scope).toArray());
  for (const value of [input.password, code, browserSecret, login.cookie.split('=')[1]]) {
    assert.ok(!saved.includes(value));
  }
  const events = (await request('devices/history', { id }, admin)).data;
  assert.deepEqual(events.map(e => e.event), ['request','approve','revoke']);
  const failure = async () => { throw new Error(); };
  const degraded = createAudit({ ...scope, warn() {}, store: { deliver: failure } });
  const emergency = createAuth({ ...scope, trail: degraded, accounts, devices, write() {} });
  const sessionToken = login.cookie.split('=')[1];
  const deviceToken = pc.cookie.split('=')[1];
  await emergency.session(sessionToken, 'logout', deviceToken);
  await request('session', undefined, admin, 401);
  assert.equal((await accounts.byName(input.username)).auditPending[0].event, 'logout');
  await trail.recover();
  assert.equal((await accounts.byName(input.username)).auditPending.length, 0);
  assert.equal(await db.collection('security_audit_v1').countDocuments({ ...scope, event: 'logout', actor }), 1);
});
