/* ERP COMPANY — FOODMANAGER
 * @file integration/auth.test.js
 * @module Authentication
 * @layer Test
 * @description EN: Multi-company MongoDB checks.
 *              PT: Verificação multiempresa com MongoDB.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | TEST | Multi-company MongoDB checks / Verificação multiempresa com MongoDB
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { hashPassword } from '../src/auth/password.js';
import { createAuth } from '../src/auth/service.js';
import { mongoAccounts } from '../src/auth/repository.js';
import { createApp } from '../src/app.js';

test('MongoDB real • login HTTP, isolamento, persistência, concorrência e revogação', async t => {
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(), ['alpha', 'beta']);
  const connections = createConnectionManager(registry);
  const username = 'probe_' + randomUUID();
  const input = { username, password: randomUUID() };
  const bad = { username, password: randomUUID() };
  const ids = [];
  let time = Date.now();
  const service = company => createAuth({
    accounts: mongoAccounts(connections, company), company, unit: 'loja', now: () => time, write() {},
  });
  try {
    for (const company of registry.ids) {
      const db = await connections.getDatabase(company);
      const info = await db.command({ connectionStatus: 1 });
      assert.deepEqual(info.authInfo.authenticatedUserRoles, [{ role: 'readWrite', db: db.databaseName }]);
      const col = db.collection('auth_accounts_v1');
      const actor = randomUUID();
      await col.insertOne({ _id: username, actor, company, revision: randomUUID(), units: ['loja'],
        active: true, member: true, passwordHash: await hashPassword(input.password), failures: [], sessions: [] });
      ids.push({ col, actor });
    }
    const alpha = service('alpha'), beta = service('beta');
    const server = createApp({ auth: alpha, connections, writeLog() {} }).listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => server.close());
    const origin = 'http://127.0.0.1:' + server.address().port;
    const response = await fetch(origin + '/api/v1/auth/login', {
      method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(input),
    });
    assert.equal(response.status, 200);
    const token = response.headers.get('set-cookie').split(';')[0].split('=')[1];
    assert.ok(token && !(await response.text()).includes(token));
    assert.equal((await service('alpha').session(token)).company, 'alpha');
    await assert.rejects(beta.session(token), { status: 401 });
    const record = await mongoAccounts(connections, 'alpha').byName(username);
    assert.ok(!JSON.stringify(record).includes(token));
    assert.ok(!JSON.stringify(record).includes(input.password));

    // EN: Independent workers contend for one revision. PT: Servidores disputam a mesma revisão.
    await Promise.all(Array.from({ length: 6 }, () =>
      assert.rejects(service('alpha').login(bad), { status: 401 })));
    const locked = await mongoAccounts(connections, 'alpha').byName(username);
    assert.equal(locked.lockedUntil, time + 900000);
    await assert.rejects(alpha.login(input), { status: 401 });
    const other = await beta.login(input);
    await assert.rejects(alpha.session(other.token), { status: 401 });
    time += 900000;
    const second = await alpha.login(input);
    await alpha.session(token, 'logout');
    await assert.rejects(alpha.session(token), { status: 401 });
    await alpha.session(second.token);
    await alpha.revoke(username, 'inactive');
    await assert.rejects(alpha.session(second.token), { status: 401 });
    await beta.session(other.token);
  } finally {
    // EN: Only this run's synthetic records. PT: Somente os registros fictícios desta execução.
    try {
      await Promise.all(ids.map(({ col, actor }) => col.deleteOne({ _id: username, actor })));
    } finally { await connections.close(); }
  }
});
