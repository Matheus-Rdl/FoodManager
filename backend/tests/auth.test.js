/* ERP COMPANY — FOODMANAGER
 * @file tests/auth.test.js
 * @module Authentication
 * @layer Test
 * @description EN: Session and HTTP tests.
 *              PT: Testes de sessão e HTTP.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | TEST | Session and HTTP tests / Testes de sessão e HTTP
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createAuth } from '../src/auth/service.js';
import { hashPassword, matches } from '../src/auth/password.js';
import { authContext } from '../src/config/environment.js';
import { createApp } from '../src/app.js';

const input = { username: 'teste', password: randomUUID() };
const bad = { ...input, password: randomUUID() };
const passwordHash = await hashPassword(input.password);
const refused = { status: 401 };
const minute = 60000;
function fixture() {
  let time = 1_800_000_000_000;
  let record = { _id: input.username, actor: randomUUID(), company: 'alpha', units: ['loja'],
    revision: randomUUID(), member: true, active: true, passwordHash, sessions: [], failures: [] };
  const accounts = {
    async byName(name) { return name === record._id ? structuredClone(record) : null; },
    async byToken(hash) { return record.sessions.some(s => s.hash === hash) ? structuredClone(record) : null; },
    async save(next, rev) {
      if (record.revision !== rev) return false;
      record = structuredClone(next);
      return true;
    },
  };
  const logs = [];
  const config = { accounts, company: 'alpha', unit: 'loja', now: () => time, write: l => logs.push(l) };
  return { auth: createAuth(config), config, logs, account: () => record, advance: ms => { time += ms; } };
}

test('contexto ausente desabilita acesso, contexto parcial ou desconhecido é recusado', () => {
  const registry = { lookup: id => id === 'alpha' };
  assert.equal(authContext({}, registry), null);
  const env = { FOODMANAGER_AUTH_COMPANY: 'alpha' };
  assert.throws(() => authContext(env, registry));
  env.FOODMANAGER_AUTH_UNIT = 'loja';
  assert.deepEqual(authContext(env, registry), { company: 'alpha', unit: 'loja' });
  env.FOODMANAGER_AUTH_COMPANY = 'beta';
  assert.throws(() => authContext(env, registry));
});

test('hash com sal individual e falha segura em formato inválido', async () => {
  assert.notEqual(await hashPassword(input.password), passwordHash);
  assert.equal(await matches(input.password, ''), false);
});

test('sexta falha bloqueia, tentativas durante bloqueio não prorrogam os 15 minutos', async () => {
  const f = fixture();
  for (let i = 1; i <= 6; i++) {
    await assert.rejects(f.auth.login(bad), refused);
    assert.equal(Boolean(f.account().lockedUntil), i === 6);
  }
  f.advance(15 * minute - 1);
  await assert.rejects(f.auth.login(input), refused);
  f.advance(1);
  await f.auth.login(input);
  assert.deepEqual(f.account().failures, []);
});

test('janela móvel descarta a falha de 15 minutos atrás e sucesso zera a contagem', async () => {
  const f = fixture();
  await assert.rejects(f.auth.login(bad), refused);
  f.advance(15 * minute);
  for (let i = 0; i < 5; i++) await assert.rejects(f.auth.login(bad), refused);
  assert.equal(f.account().failures.length, 5);
  await f.auth.login(input);
  assert.equal(f.account().failures.length, 0);
});

test('consulta e recarga preservam o vencimento, aviso em 28 e expiração em 30 minutos', async () => {
  const f = fixture();
  const { token, data } = await f.auth.login(input);
  assert.equal(data.warnAt - data.serverTime, 28 * minute);
  f.advance(29 * minute);
  assert.equal((await f.auth.session(token)).expiresAt, data.expiresAt);
  f.advance(minute);
  await assert.rejects(f.auth.session(token, 'activity'), refused);
});

test('atividade renova inatividade sem ultrapassar 12 horas', async () => {
  const f = fixture();
  const { token, data } = await f.auth.login(input);
  for (let i = 0; i < 35; i++) {
    f.advance(20 * minute);
    await f.auth.session(token, 'activity');
  }
  assert.equal((await f.auth.session(token)).expiresAt, data.serverTime + 720 * minute);
  f.advance(20 * minute);
  await assert.rejects(f.auth.session(token), refused);
});

test('sessões simultâneas, saída individual e ausência de segredos no registro', async () => {
  const f = fixture();
  const a = await f.auth.login(input), b = await f.auth.login(input);
  assert.notEqual(a.token, b.token);
  const snapshot = JSON.stringify(f.account());
  await f.auth.session(a.token, 'logout');
  await assert.rejects(f.auth.session(a.token), refused);
  await f.auth.session(b.token);
  for (const secret of [a.token, b.token, input.password]) {
    assert.ok(!snapshot.includes(secret) && !f.logs.join('').includes(secret));
  }
  assert.ok(!f.logs.join('').includes(passwordHash));
});

for (const reason of ['inactive', 'membership', 'reset', 'all']) {
  test('revogação de todas as sessões por ' + reason, async () => {
    const f = fixture();
    const a = await f.auth.login(input), b = await f.auth.login(input);
    await f.auth.revoke(input.username, reason, reason === 'reset' ? await hashPassword(bad.password) : undefined);
    for (const { token } of [a, b]) await assert.rejects(f.auth.session(token), refused);
    if (reason !== 'all') await assert.rejects(f.auth.login(input), refused);
    if (reason === 'reset') await f.auth.login(bad);
  });
}

test('contexto de empresa e unidade verificado em cada acesso', async () => {
  const f = fixture();
  const { token } = await f.auth.login(input);
  for (const change of [{ company: 'beta' }, { unit: 'outra' }]) {
    const other = createAuth({ ...f.config, ...change });
    await assert.rejects(other.session(token), refused);
    await assert.rejects(other.login(input), refused);
  }
  f.account().units = [];
  await assert.rejects(f.auth.session(token), refused);
});

test('HTTP exige origem local e campos exatos, usa cookie de sessão e falha fechada', async t => {
  const f = fixture();
  const server = createApp({ auth: f.auth, writeLog: f.config.write }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const request = (path, body, cookie = '', site = origin) => fetch(origin + '/api/v1/auth/' + path, {
    method: path === 'session' ? 'GET' : 'POST',
    headers: { origin: site, cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  assert.equal((await request('login', input, '', 'http://localhost')).status, 403);
  assert.equal((await request('login', { ...input, company: 'beta' })).status, 422);
  assert.equal((await request('login', { ...input, username: 'ausente' })).status, 401);
  const login = await request('login', input);
  assert.equal(login.status, 200);
  const header = login.headers.get('set-cookie');
  assert.match(header, /HttpOnly.*SameSite=Strict/);
  assert.doesNotMatch(header, /Expires|Max-Age/);
  const cookie = header.split(';')[0];
  assert.equal((await request('session', undefined, cookie)).status, 200);
  assert.equal((await request('session', undefined, cookie + '; ' + cookie)).status, 401);
  assert.equal((await request('activity', undefined, cookie)).status, 200);
  assert.equal((await request('logout', undefined, cookie)).status, 204);
  assert.equal((await request('session', undefined, cookie)).status, 401);
  f.config.accounts.byName = f.config.accounts.byToken = async () => { throw new Error(input.password); };
  for (const response of [await request('login', input), await request('session', undefined, cookie)]) {
    assert.equal(response.status, 503);
    assert.ok(!(await response.text()).includes(input.password));
  }
  for (const secret of [input.password, cookie.split('=')[1]]) assert.ok(!f.logs.join('').includes(secret));
});

test('revogação concorrente impede que atividade restaure sessão encerrada', async () => {
  const f = fixture();
  const { token } = await f.auth.login(input);
  const original = f.config.accounts.save;
  let first = true;
  f.config.accounts.save = async (...args) => {
    if (first) {
      first = false;
      await f.auth.revoke(input.username, 'inactive');
    }
    return original(...args);
  };
  await assert.rejects(f.auth.session(token, 'activity'), refused);
  assert.deepEqual(f.account().sessions, []);
});

test('servidor sem contexto de login mantém health e recusa sessão', async t => {
  const server = createApp({ writeLog() {} }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/v1/';
  assert.equal((await fetch(url + 'health')).status, 200);
  assert.equal((await fetch(url + 'auth/session')).status, 503);
});
