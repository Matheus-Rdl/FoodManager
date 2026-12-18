/* ERP COMPANY — FOODMANAGER
 * @file integration/web27.test.js
 * @module Authentication
 * @layer Tests
 * @description EN: Web login integration / PT: Integração do login web
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.12.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.11.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.9.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 0.9.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';

test('27 • cliente web e MongoDB • ativação, sessão, troca, saída e cancelamento', async t => {
  const root = await mkdtemp(join(tmpdir(), 'fm27-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(join(root, 'index.html'), '<title>FoodManager</title>');
  const { origin, accounts, code, close } = await startLab(root);
  t.after(close);
  const regular = createApp({ webRoot: root, writeLog() {} }).listen(0, '127.0.0.1');
  t.after(() => regular.close());
  await once(regular, 'listening');
  const base = 'http://127.0.0.1:' + regular.address().port;
  assert.equal((await fetch(base)).status, 200);
  assert.equal((await fetch(base + '/configurar')).status, 404);
  assert.equal((await fetch(origin + '/configurar')).status, 200);
  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  for (const path of ['/api/v1/missing', '/.env', '/src/index.js']) {
    assert.equal((await fetch(origin + path)).status, 404);
  }
  const html = { headers: { Accept: 'text/html' } };
  for (const path of ['/financeiro/visao-geral', '/financeiro/lancamentos', '/pedidos', '/configuracoes', '/inexistente']) {
    const res = await fetch(origin + path, html);
    assert.equal(res.status, 200);
    assert.match(await res.text(), /FoodManager/);
  }
  for (const path of ['/api/v1/missing', '/assets/missing.js', '/.env', '/src/index.js']) {
    assert.equal((await fetch(origin + path, html)).status, 404);
  }
  assert.equal((await fetch(base + '/configurar', html)).status, 404);
  assert.equal((await fetch(origin + '/api/v1/auth/pages/settings')).status, 401);
  function browser() {
    const cookies = new Map();
    const client = createAuthApi(async (path, options) => {
      const cookie = [...cookies].map(([k, v]) => k + '=' + v).join('; ');
      const response = await fetch(origin + path, { ...options, headers: { ...options.headers, cookie, origin } });
      for (const line of response.headers.getSetCookie()) {
        assert.match(line, /HttpOnly.*SameSite=Strict/);
        const [key, value] = line.split(';')[0].split('=');
        if (value) cookies.set(key, value);
        else cookies.delete(key);
      }
      return response;
    });
    return client;
  }
  const client = browser();
  const [owner, first, cancel] = accounts;
  const enter = row => client.login(row.username, row.password);
  assert.ok((await client.read()).denied);
  assert.ok((await enter(owner)).denied);
  assert.ok((await client.login(owner.username, owner.password, code)).activated);
  assert.ok((await client.read()).denied);
  assert.equal((await enter(owner)).operator, owner.username);
  assert.equal((await client.read()).operator, owner.username);
  // Two independent cookie jars. / Dois navegadores com cookies independentes.
  const tablet = browser();
  const staff = accounts[5];
  const { pending } = await tablet.enroll(staff.username, staff.password);
  assert.ok(pending);
  assert.ok((await tablet.login(staff.username, staff.password)).denied);
  assert.ok((await client.devices()).items.some(row => row.id === pending && row.state === 'pending'));
  assert.ok((await client.read()).controls.approve);
  assert.ok((await client.approve(pending, 'Tablet', 'Balcão')).done);
  assert.equal((await tablet.login(staff.username, staff.password)).operator, staff.username);
  assert.equal((await tablet.read()).controls, undefined);
  assert.ok((await tablet.devices()).error);
  assert.equal((await tablet.activity()).operator, staff.username);
  assert.ok((await client.revoke(pending, 'Teste')).done);
  assert.ok((await tablet.activity()).denied);
  assert.ok((await tablet.read()).denied);
  assert.ok((await tablet.enroll(staff.username, staff.password)).pending);
  assert.equal((await client.activity()).operator, owner.username);
  assert.ok((await client.page('financial-overview')).pages.includes('dashboard'));
  assert.ok((await client.page('unknown')).restricted);
  assert.ok((await client.logout()).ended);
  assert.ok((await client.read()).denied);
  const expected = {
    gestor: ['dashboard', 'settings', 'financial-overview', 'orders'],
    gerente: ['people', 'orders', 'sales'], atendente: ['orders', 'sales'],
    producao: ['orders'], motoboy: ['deliveries'], recepcao: ['orders', 'sales'],
    personalizado: ['people', 'sales'], restrito: ['people', 'sales', 'orders', 'products', 'stock'],
  };
  for (const row of accounts.slice(3)) {
    const label = row.username.split('_')[0];
    const result = await enter(row);
    assert.equal(result.operator, row.username, label);
    for (const id of expected[label]) assert.ok(result.pages.includes(id), id);
    if (label === 'personalizado') assert.ok((await client.page('orders')).restricted);
    if (label === 'motoboy') assert.ok((await client.page('orders')).restricted);
    const page = await client.page('financial-overview');
    if (label !== 'gestor') {
      assert.ok(page.restricted);
      assert.ok(!page.pages.includes('dashboard'));
      assert.equal(page.pages.includes('settings'), label === 'restrito');
    }
    assert.ok((await client.logout()).ended);
  }
  assert.ok((await enter(first)).first);
  assert.ok((await client.page('overview')).denied);
  assert.ok((await client.read()).denied);
  assert.ok((await client.change('x', 'x')).error);
  const password = crypto.randomUUID() + '!7';
  assert.equal((await client.change(password, password)).operator, first.username);
  assert.ok((await client.logout()).ended);
  assert.ok((await enter(first)).denied);
  assert.equal((await client.login(first.username, password)).operator, first.username);
  assert.ok((await client.logout()).ended);
  assert.ok((await enter(cancel)).first);
  assert.ok((await client.logout()).ended);
  assert.ok((await enter(cancel)).denied);
  assert.ok((await client.read()).denied);
});
