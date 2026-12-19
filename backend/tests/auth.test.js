/* ERP COMPANY — FOODMANAGER
 * @file tests/auth.test.js
 * @module Authentication
 * @layer Test
 * @description EN: Session and HTTP tests.
 *              PT: Testes de sessão e HTTP.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.11.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 0.11.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | TEST | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | TEST | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | TEST | Scoped authorization / Autorização por escopo
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | TEST | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | TEST | Session and HTTP tests / Testes de sessão e HTTP
 */

// EN: Isolate legacy account tests. PT: Isolar testes anteriores de contas.
const trustedBrowser = { check: async () => 'fixture' };

// EN: Legacy suites isolate the journal. PT: Suítes anteriores isolam o histórico.
const trail = { async record() {}, async stage() {}, async publish() {} };
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createAuth } from '../src/auth/service.js';
import { hashPassword, matches, acceptable } from '../src/auth/password.js';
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
    async byGrant(hash) { return record.firstGrant?.hash === hash ? structuredClone(record) : null; },
    async byToken(hash) { return record.sessions.some(s => s.hash === hash) ? structuredClone(record) : null; },
    async save(next, rev) {
      if (record.revision !== rev) return false;
      record = structuredClone(next);
      return true;
    },
  };
  const logs = [];
  const config = { trail, devices: trustedBrowser, accounts, company: 'alpha', unit: 'loja', now: () => time, write: l => logs.push(l) };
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
    if (reason === 'reset') await issue(f);
    else await f.auth.revoke(input.username, reason);
    for (const { token } of [a, b]) await assert.rejects(f.auth.session(token), refused);
    if (reason !== 'all') await assert.rejects(f.auth.login(input), refused);
    if (reason === 'reset') await assert.rejects(f.auth.login(bad), refused);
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
  assert.equal((await request('login', { ...input, roles: ['owner'], grants: ['cash.open'] })).status, 422);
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

function issue(f) {
  const principal = Symbol();
  const auth = createAuth({ ...f.config, authorizeReset: (who, ctx) =>
    who === principal && ctx.company === 'alpha' && ctx.unit === 'loja' ?
      { ...ctx, actor: 'tech_1', role: 'technicalAdmin', mfa: true, expiresAt: f.config.now() + minute } : false });
  return auth.issueTemporary(input.username, principal);
}

function replacement(newPassword = randomUUID() + '!7') {
  return { newPassword, confirmation: newPassword };
}

test('política entre 8 e 128 caracteres, com número e símbolo', () => {
  const candidate = n => 'á'.repeat(n) + '3!';
  for (const invalid of [candidate(5), candidate(127), 'a'.repeat(10) + '!', 'abcde123 ', undefined]) {
    assert.equal(acceptable(invalid), false);
  }
  assert.ok(acceptable(candidate(6)) && acceptable(candidate(126)));
});

test('sem autorização técnica não há emissão nem substituição direta de hash', async () => {
  const f = fixture();
  await assert.rejects(f.auth.issueTemporary(input.username, { role: 'technical' }), { status: 403 });
  await assert.rejects(f.auth.revoke(input.username, 'reset', passwordHash), TypeError);
  assert.ok(f.account().passwordHash === passwordHash);
  const other = createAuth({ ...f.config, company: 'beta', authorizeReset: (_, ctx) => ({
    ...ctx, actor: 'tech', role: 'technicalAdmin', mfa: true, expiresAt: f.config.now() + minute }) });
  await assert.rejects(other.issueTemporary(input.username), refused);
});

test('provisória vence em 24 horas e nova emissão invalida a anterior', async () => {
  const f = fixture();
  const first = await issue(f), second = await issue(f);
  assert.equal(second.expiresAt - f.config.now(), 86400000);
  assert.ok(first.password !== second.password);
  await assert.rejects(f.auth.login({ ...input, password: first.password }), refused);
  f.advance(86400000);
  await assert.rejects(f.auth.login({ ...input, password: second.password }), refused);
});

test('autorização de troca expira em 30 minutos ou no limite das 24 horas', async () => {
  for (const remaining of [60000, 86400000]) {
    const f = fixture();
    const { password } = await issue(f);
    f.advance(86400000 - remaining);
    const { token, data } = await f.auth.login({ ...input, password });
    assert.equal(data.expiresAt - f.config.now(), Math.min(remaining, 1800000));
    f.advance(data.expiresAt - f.config.now());
    await assert.rejects(f.auth.changePassword(token, replacement(), true), refused);
  }
});

test('cancelar ou reemitir invalida o primeiro acesso sem restaurar a provisória', async () => {
  const f = fixture();
  for (const action of ['logout', 'reset']) {
    const { password } = await issue(f);
    const { token } = await f.auth.login({ ...input, password });
    if (action === 'logout') await f.auth.session(token, 'logout');
    else await issue(f);
    await assert.rejects(f.auth.changePassword(token, replacement(), true), refused);
    await assert.rejects(f.auth.login({ ...input, password }), refused);
  }
});

test('troca pessoal exige senha atual e substitui todas as sessões', async () => {
  const f = fixture();
  const { token } = await f.auth.login(input);
  const other = await f.auth.login(input);
  const next = replacement();
  await assert.rejects(f.auth.changePassword(token, { ...next, currentPassword: bad.password }), refused);
  assert.equal(f.account().failures.length, 1);
  await assert.rejects(f.auth.changePassword(token, { ...replacement(input.password), currentPassword: input.password }), { status: 422 });
  const updated = await f.auth.changePassword(token, { ...next, currentPassword: input.password });
  for (const old of [token, other.token]) await assert.rejects(f.auth.session(old), refused);
  await f.auth.session(updated.token);
  await assert.rejects(f.auth.login(input), refused);
  await f.auth.login({ ...input, password: next.newPassword });
});

test('redefinição concorrente vence alteração pessoal em andamento', async () => {
  const f = fixture();
  const { token } = await f.auth.login(input);
  const original = f.config.accounts.save;
  f.config.accounts.save = async (...args) => {
    f.config.accounts.save = original;
    await issue(f);
    return original(...args);
  };
  await assert.rejects(f.auth.changePassword(token, { ...replacement(), currentPassword: input.password }), refused);
  assert.ok(f.account().temporary && !f.account().sessions.length);
});

test('HTTP primeiro acesso restrito, confirmação, rotação, troca e sigilo', async t => {
  const f = fixture();
  const server = createApp({ auth: f.auth, writeLog: f.config.write }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const post = (path, body, cookie = '', site = origin) => fetch(origin + '/api/v1/auth/' + path, {
    method: 'POST', headers: { origin: site, cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const { password } = await issue(f);
  const response = await post('login', { ...input, password });
  const cookie = response.headers.get('set-cookie').split(';')[0];
  assert.equal((await response.json()).data.mustChangePassword, true);
  assert.equal((await post('activity', undefined, cookie)).status, 401);
  const action = 'password/first', next = replacement();
  assert.equal((await post(action, next, '')).status, 401);
  assert.equal((await post(action, next, cookie, 'http://localhost')).status, 403);
  assert.equal((await post(action, { ...next, company: 'beta' }, cookie)).status, 422);
  assert.equal((await post(action, replacement(password), cookie)).status, 422);
  assert.equal((await post(action, { ...next, confirmation: randomUUID() }, cookie)).status, 422);
  const ok = await post(action, next, cookie);
  assert.equal(ok.status, 200);
  const session = ok.headers.get('set-cookie').split(';')[0];
  assert.ok(session !== cookie);
  assert.equal((await post(action, next, cookie)).status, 401);
  assert.equal((await post('password/reset', {}, session)).status, 404);
  const change = { ...replacement(), currentPassword: next.newPassword };
  const changed = await post('password/change', change, session);
  assert.equal(changed.status, 200);
  const snapshot = JSON.stringify(f.account()) + f.logs.join('') + await ok.text() + await changed.text();
  for (const secret of [password, cookie.split('=')[1], session.split('=')[1], next.newPassword, change.newPassword]) {
    assert.ok(!snapshot.includes(secret));
  }
  assert.ok(f.logs.some(line => line.includes('tech_1')));
  f.config.accounts.byGrant = async () => { throw new Error(password); };
  assert.equal((await post(action, next, cookie)).status, 503);
});

test('autorização técnica exige função, MFA, prazo, empresa, unidade e destinatário', async () => {
  const f = fixture();
  for (const mismatch of [{ role: 'manager' }, { mfa: false }, { expiresAt: f.config.now() },
    { company: 'beta' }, { unit: 'outra' }, { name: 'outra' }]) {
    const auth = createAuth({ ...f.config, authorizeReset: (_, ctx) => ({
      ...ctx, actor: 'tech', role: 'technicalAdmin', mfa: true, expiresAt: f.config.now() + minute, ...mismatch }) });
    await assert.rejects(auth.issueTemporary(input.username), { status: 403 });
  }
  assert.ok(f.account().passwordHash === passwordHash);
});

test('seis erros de senha atual bloqueiam a troca e o login por 15 minutos', async () => {
  const f = fixture();
  const { token } = await f.auth.login(input);
  const next = replacement();
  for (let i = 0; i < 6; i++) {
    await assert.rejects(f.auth.changePassword(token, { ...next, currentPassword: bad.password }), refused);
  }
  const correct = { ...next, currentPassword: input.password };
  await assert.rejects(f.auth.changePassword(token, correct), refused);
  await assert.rejects(f.auth.login(input), refused);
  f.advance(15 * minute);
  await f.auth.changePassword(token, correct);
});

test('permissões por unidade, leitura por ID e perda de acesso durante a consulta', async () => {
  const f = fixture();
  const scope = { company: 'alpha', unit: 'loja' };
  const action = 'order.dineIn';
  const entry = { roles: ['attendant'], unit: 'loja', grants: [], custom: [], denials: [] };
  f.account().units.push('filial');
  f.account().access = [entry, { ...entry, unit: 'filial', roles: [] }];
  const { token } = await f.auth.login(input);
  const other = createAuth({ ...f.config, unit: 'filial' });
  const second = await other.login(input);
  await assert.rejects(other.authorize(token, action, scope), refused);
  assert.equal(await other.authorize(second.token, action, { ...scope, unit: 'filial', roles: ['owner'] }), 'deny');
  const byId = lookup => f.auth.authorizeById(token, action, '1', lookup);
  assert.equal(await byId(async query => query), 'allow');
  for (const change of [{ company: 'beta' }, { unit: 'filial' }, { id: '2' }]) {
    assert.equal(await byId(async query => ({ ...query, ...change })), 'deny');
  }
  assert.equal(await byId(async query => {
    assert.deepEqual(query, { ...scope, id: '1' });
    f.account().access[0].denials.push(action);
    f.account().revision = randomUUID();
    return query;
  }), 'deny');
  assert.equal(await f.auth.authorize(token, action, scope), 'deny');
  await f.auth.revoke(input.username, 'all');
  await assert.rejects(f.auth.authorize(token, action, scope), refused);
});

test('autorização exige conta ativa, sessão vigente e primeiro acesso concluído', async () => {
  const f = fixture();
  const decide = token => f.auth.authorize(token, 'order.delivery', { company: 'alpha', unit: 'loja' });
  const { token } = await f.auth.login(input);
  f.account().active = false;
  await assert.rejects(decide(token), refused);
  f.account().active = true;
  f.advance(30 * minute);
  await assert.rejects(decide(token), refused);
  const { password } = await issue(f);
  await assert.rejects(decide((await f.auth.login({ ...input, password })).token), refused);
});

test('27.1 • veto em sessão aberta é aplicado na próxima chamada e não renova inatividade', async () => {
  const f = fixture();
  f.account().access = [{ unit: 'loja', roles: ['manager'], grants: [], custom: [], denials: [] }];
  const { data, token } = await f.auth.login(input);
  assert.ok(data.pages.includes('dashboard'));
  f.advance(60000);
  f.account().access[0].denials.push('finance.gross');
  await assert.rejects(f.auth.session(token, 'read', undefined, 'launches'), { status: 403 });
  const after = await f.auth.session(token);
  assert.equal(after.expiresAt, data.expiresAt);
  assert.ok(!after.pages.includes('dashboard'));
  assert.ok(!Object.hasOwn(after, 'roles'));
});

test('27.2 • atividade não recupera sessão vencida durante consulta do dispositivo', async () => {
  const f = fixture();
  const { token } = await f.auth.login(input);
  const delayed = createAuth({ ...f.config, devices: { async check() { f.advance(1000); } } });
  f.advance(30 * minute - 1000);
  await assert.rejects(delayed.session(token, 'activity'), refused);
  await assert.rejects(f.auth.session(token), refused);
});

// EN: Managed accounts resolve current job rights on every authenticated request.
// PT: Contas gerenciadas resolvem os direitos atuais da função em cada requisição autenticada.
function managedFixture() {
  const f = fixture();
  let actions = ['order.dineIn'];
  const account = f.account();
  account.managedAccount = true;
  account.access = [{ unit: 'loja', roles: [], grants: ['order.dineIn'], custom: [], denials: [] }];
  const resolveJobRights = async scope => {
    assert.equal(scope.company, 'alpha');
    assert.equal(scope.unit, 'loja');
    assert.equal(scope.actor, account.actor);
    return [...actions];
  };
  const config = { ...f.config, resolveJobRights };
  return { ...f, config, auth: createAuth(config), setActions: next => { actions = [...next]; } };
}

test('30.4.2 • concessão profissional aparece na sessão existente sem novo login', async () => {
  const f = managedFixture();
  const scope = { company: 'alpha', unit: 'loja' };
  const { token, data } = await f.auth.login(input);
  assert.ok(data.pages.includes('sales'));
  assert.ok(!data.pages.includes('people'));
  assert.equal(await f.auth.authorize(token, 'staff.create', scope), 'deny');
  f.setActions(['order.dineIn', 'staff.create']);
  const current = await f.auth.session(token);
  assert.ok(current.pages.includes('sales'));
  assert.ok(current.pages.includes('people'));
  assert.equal(current.expiresAt, data.expiresAt);
  assert.equal(await f.auth.authorize(token, 'staff.create', scope), 'allow');
  assert.deepEqual(f.account().access[0].grants, ['order.dineIn']);
});

test('30.4.2 • retirada profissional remove menu e autorização da sessão existente', async () => {
  const f = managedFixture();
  const scope = { company: 'alpha', unit: 'loja' };
  f.setActions(['order.dineIn', 'staff.create']);
  const { token } = await f.auth.login(input);
  assert.equal(await f.auth.authorize(token, 'staff.create', scope), 'allow');
  f.setActions(['order.dineIn']);
  assert.ok(!(await f.auth.session(token)).pages.includes('people'));
  assert.equal(await f.auth.authorize(token, 'staff.create', scope), 'deny');
  await assert.rejects(f.auth.session(token, 'read', undefined, 'people'), { status: 403 });
  f.setActions([]);
  assert.ok(!(await f.auth.session(token)).pages.includes('sales'));
  assert.equal(await f.auth.authorize(token, 'order.dineIn', scope), 'deny');
});

test('30.4.2 • veto individual prevalece sobre a permissão profissional atual', async () => {
  const f = managedFixture();
  const scope = { company: 'alpha', unit: 'loja' };
  f.account().access[0].denials.push('staff.create');
  f.setActions(['order.dineIn', 'staff.create']);
  const { token, data } = await f.auth.login(input);
  assert.ok(!data.pages.includes('people'));
  assert.equal(await f.auth.authorize(token, 'staff.create', scope), 'deny');
  assert.equal(await f.auth.authorize(token, 'order.dineIn', scope), 'allow');
});

test('30.4.2 • faturamento acumulado não concede acesso ao financeiro completo', async () => {
  const f = managedFixture();
  const scope = { company: 'alpha', unit: 'loja' };
  f.setActions(['sales.total']);
  const { token, data } = await f.auth.login(input);
  assert.equal(await f.auth.authorize(token, 'sales.total', scope), 'allow');
  assert.deepEqual(data.pages, ['overview']);
  for (const action of ['finance.overview', 'finance.gross', 'finance.result']) {
    assert.equal(await f.auth.authorize(token, action, scope), 'deny');
  }
});

test('30.4.2 • conta gerenciada sem resolvedor não utiliza concessões antigas', async () => {
  const f = managedFixture();
  const auth = createAuth({ ...f.config, resolveJobRights: undefined });
  await assert.rejects(auth.login(input), { status: 503 });
  assert.deepEqual(f.account().sessions, []);
});

test('30.4.2 • resolvedor inválido não concede direitos nem cria sessão', async () => {
  for (const actions of [null, {}, ['invalid.permission'], ['order.dineIn', 'order.dineIn']]) {
    const f = managedFixture();
    const auth = createAuth({ ...f.config, resolveJobRights: async () => actions });
    await assert.rejects(auth.login(input), { status: 503 });
    assert.deepEqual(f.account().sessions, []);
  }
});

test('30.4.2 • falha do resolvedor durante sessão impede autorização', async () => {
  const f = managedFixture();
  const { token } = await f.auth.login(input);
  const auth = createAuth({ ...f.config, resolveJobRights: async () => null });
  await assert.rejects(auth.session(token), { status: 503 });
  await assert.rejects(auth.authorize(token, 'order.dineIn', {
    company: 'alpha', unit: 'loja',
  }), { status: 503 });
});

test('30.4.2 • revogação durante resolução profissional invalida leitura da sessão', async () => {
  const f = managedFixture();
  const { token } = await f.auth.login(input);
  const auth = createAuth({ ...f.config, resolveJobRights: async () => {
    await f.auth.revoke(input.username, 'inactive');
    return ['order.dineIn'];
  } });
  await assert.rejects(auth.session(token), refused);
  assert.equal(f.account().active, false);
  assert.deepEqual(f.account().sessions, []);
});

test('30.4.2 • revogação durante resolução profissional impede autorização', async () => {
  const f = managedFixture();
  const { token } = await f.auth.login(input);
  const auth = createAuth({ ...f.config, resolveJobRights: async () => {
    await f.auth.revoke(input.username, 'all');
    return ['order.dineIn'];
  } });
  await assert.rejects(auth.authorize(token, 'order.dineIn', {
    company: 'alpha', unit: 'loja',
  }), refused);
  assert.deepEqual(f.account().sessions, []);
});

test('30.4.2 • alteração concorrente da revisão exige nova resolução profissional', async () => {
  const f = managedFixture();
  const { token } = await f.auth.login(input);
  let calls = 0;
  const auth = createAuth({ ...f.config, resolveJobRights: async () => {
    calls++;
    if (calls === 1) {
      f.account().revision = randomUUID();
      f.account().access[0].denials.push('order.dineIn');
    }
    return ['order.dineIn'];
  } });
  assert.equal(await auth.authorize(token, 'order.dineIn', {
    company: 'alpha', unit: 'loja',
  }), 'deny');
  assert.equal(calls, 2);
});

test('30.4.2 • contas anteriores preservam autorização sem resolvedor profissional', async () => {
  const f = fixture();
  f.account().access = [{ unit: 'loja', roles: ['attendant'], grants: [], custom: [], denials: [] }];
  const auth = createAuth({ ...f.config, resolveJobRights: async () => {
    assert.fail('Conta anterior não deve consultar direitos profissionais');
  } });
  const { token, data } = await auth.login(input);
  assert.ok(data.pages.includes('sales'));
  assert.equal(await auth.authorize(token, 'order.dineIn', {
    company: 'alpha', unit: 'loja',
  }), 'allow');
});