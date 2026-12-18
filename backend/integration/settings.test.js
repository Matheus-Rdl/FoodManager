/* ERP COMPANY — FOODMANAGER
 * @file integration/settings.test.js
 * @module Settings
 * @layer Tests
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.12.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { settingsRepository } from '../src/settings/repository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';

test('28.2 • sessão, conflitos, veto de categoria e permissões diretas', async t => {
  const {origin, accounts, code, close} = await startLab();
  t.after(close);
  const cookies = new Map();
  async function request(path, options = {}) {
    const cookie = [...cookies].map(([k,v]) => k+'='+v).join('; ');
    const response = await fetch(origin+path,{...options,headers:{...options.headers,origin,cookie}});
    for (const raw of response.headers.getSetCookie()) {
      const [k,v] = raw.split(';')[0].split('=');
      if (v) cookies.set(k,v); else cookies.delete(k);
    }
    return response;
  }
  const auth = createAuthApi(request);
  const enter = ({username,password},pin) => auth.login(username,password,pin);
  const read = () => request('/api/v1/settings');
  const post = (data, path = '') => request('/api/v1/settings'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await read()).status,401);
  await enter(accounts[0],code);
  await enter(accounts[0]);
  const {groups} = (await (await read()).json()).data;
  const payload = {group:'contact',revision:0,value:{...groups.contact.value,email:'test@example.com'}};
  assert.equal((await post({...payload,unit:'other'})).status,422);
  const responses = await Promise.all([post(payload),post(payload)]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  const saved = (await (await read()).json()).data.groups.contact;
  assert.equal(saved.revision,1);
  assert.equal(saved.value.email,payload.value.email);
  assert.ok(saved.changed.actor);
  assert.equal((await post({...payload, revision:1, value:{...payload.value, email:'new@example.com'}})).status,200);
  const prior = await post({group:'contact', revision:1},'/history');
  assert.equal((await prior.json()).data.value.email,'test@example.com');
  assert.equal((await post({zip:'invalid'},'/cep')).status,422);
  await auth.logout();
  assert.equal((await post(payload)).status,401);
  await enter(accounts.at(-1));
  const restricted = (await (await read()).json()).data;
  assert.equal(restricted.categories,false);
  assert.equal(restricted.groups.business.edit,false);
  assert.equal((await post({ group:'business',revision:0,value:{...groups.business.value,legal:'Exemplo'} })).status,403);
  await auth.logout();
  await enter(accounts[5]);
  assert.equal((await read()).status,403);
  assert.equal((await post(payload)).status,403);
  assert.equal((await post({group:'contact', revision:1},'/history')).status,403);
  assert.equal((await post({zip:'01001000'},'/cep')).status,403);
});

test('28.2 • persistência após reabrir conexão, escopos e histórico', async t => {
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(),['alpha','beta']);
  let manager = createConnectionManager(registry);
  const unit = 'qa_'+randomUUID();
  const ctx = {company:'alpha',unit,actor:randomUUID(),deviceId:randomUUID(),labUnit:unit};
  const db = await manager.getDatabase('alpha');
  assert.equal(db.databaseName,'foodmanager_test_alpha');
  t.after(async () => {
    const current = await manager.getDatabase('alpha');
    for (const name of ['company_settings_v1','unit_settings_v1','security_audit_v1']) await current.collection(name).deleteMany({company:'alpha',unit});
    await manager.close();
  });
  ctx.trail = createAudit({...ctx,store:mongoAudit(manager,'alpha',unit)});
  const repo = (group, patch = {}) => settingsRepository(manager,{...ctx,...patch},group);
  const verify = async () => {};
  for (const group of ['contact','business','audio']) await repo(group).append(1,{example:1},verify);
  await repo('contact').append(2,{example:2},verify);
  await manager.close();
  manager = createConnectionManager(registry);
  // EN: New Node process, no cached objects. PT: Novo processo Node sem estado da primeira conexão.
  const probe = spawnSync(process.execPath, ['--input-type=module','-e', `
    import { readCompanyRegistry } from './src/core/tenancy/registry.js';
    import { createConnectionManager } from './src/core/database/connections.js';
    import { settingsRepository } from './src/settings/repository.js';
    const manager = createConnectionManager(readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY));
    const unit = process.argv[1];
    const row = await settingsRepository(manager,{ company:'alpha', unit, labUnit:unit },'contact').latest();
    await manager.close();
    if (row?.revision !== 2 || row.value.example !== 2) process.exitCode = 1;
  `, unit], { timeout: 15000, cwd: new URL('../', import.meta.url) });
  assert.equal(probe.status, 0);
  assert.equal((await repo('contact').latest()).revision,2);
  assert.equal(await repo('contact',{company:'beta'}).latest(),null);
  assert.equal(await repo('contact',{unit:'other'}).latest(),null);
  assert.equal((await repo('business',{unit:'other'}).latest()).revision,1);
  assert.equal(await repo('audio',{deviceId:'other'}).latest(),null);
  const current = await manager.getDatabase('alpha');
  assert.equal(await current.collection('unit_settings_v1').countDocuments({unit,group:'contact'}),2);
  assert.equal(await current.collection('security_audit_v1').countDocuments({unit,event:'settings.saved',result:'success'}),4);
});
