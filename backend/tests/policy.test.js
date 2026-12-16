/* ERP COMPANY — FOODMANAGER
 * @file tests/policy.test.js
 * @module HTTP
 * @layer Test
 * @description EN: Verify HTTP policy.
 *              PT: Verificar política HTTP.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.3.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.3.0 | ERP Company | TEST | Verify HTTP policy / Verificar política HTTP
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import express from 'express';
import { createApp } from '../src/app.js';
import { jsonBody, requestContext, localOrigin } from '../src/core/http/policy.js';
import { HttpProblem, errorHandler } from '../src/core/http/problem.js';
import { validateBody, requireIdempotencyKey, sendData } from '../src/core/http/contract.js';

const logs = [];
const writeLog = line => logs.push(JSON.parse(line));
const servers = [];
let api, fixture;
async function listen(app) {
  const server = createServer(app);
  servers.push(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  return 'http://127.0.0.1:' + server.address().port;
}
before(async () => {
  api = await listen(createApp({ writeLog }));
  // EN: Isolated test routes only. PT: Rotas exclusivas do teste isolado.
  const app = express();
  app.use(requestContext(writeLog), localOrigin, jsonBody);
  app.post('/', requireIdempotencyKey, validateBody({
    quantity: n => Number.isSafeInteger(n) && n > 0,
  }), (_req, res) => sendData(res, res.locals.input, 201));
  app.get('/:code', req => { throw new HttpProblem(Number(req.params.code)); });
  app.use(errorHandler);
  fixture = await listen(app);
});
after(() => Promise.all(servers.map(s => new Promise(resolve => s.close(resolve)))));

const headers = { 'Content-Type': 'application/json', 'Idempotency-Key': 'sample_key_12345678' };
const valid = '{"quantity":1}';
const post = (body, extra = {}, base = fixture) =>
  fetch(base, { method: 'POST', headers: { ...headers, ...extra }, body });

test('identificação, cabeçalhos e registro mínimo em sucesso e erro', async () => {
  const ids = new Set();
  for (const path of ['/api/v1/health', '/api/v1/ready', '/private-marker']) {
    const response = await fetch(api + path + '?value=private-marker', {
      headers: { 'X-Request-Id': 'private-marker', Authorization: 'private-marker', Cookie: 'private-marker' },
    });
    await response.text();
    const id = response.headers.get('x-request-id');
    assert.match(id, /^[a-f0-9-]{36}$/);
    ids.add(id);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('x-frame-options'), 'DENY');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.match(response.headers.get('content-security-policy'), /default-src 'none'/);
    const entries = logs.filter(row => row.requestId === id);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].status, response.status);
    assert.ok(entries[0].durationMs >= 0);
    assert.equal(entries[0].outcome, 'finished');
  }
  assert.equal(ids.size, 3);
  assert.doesNotMatch(JSON.stringify(logs), /private-marker/);
});
test('mesma origem local autorizada', async () => {
  assert.equal((await fetch(api + '/api/v1/health', { headers: { Origin: api } })).status, 200);
});
for (const origin of ['null', 'https://external.invalid', 'http://localhost:5173']) {
  test('origem bloqueada ' + origin, async () => {
    const r = await fetch(api + '/api/v1/health', { method: 'OPTIONS', headers: { Origin: origin } });
    assert.equal(r.status, 403);
    assert.equal(r.headers.get('access-control-allow-origin'), null);
  });
}
for (const [label, body, extra, code] of [
  ['JSON incompleto', '{"private-marker":', {}, 400],
  ['tipo incompatível', valid, { 'Content-Type': 'text/plain' }, 415],
  ['compressão', valid, { 'Content-Encoding': 'gzip' }, 415],
  ['limite', valid.padEnd(65537), {}, 413],
  ['chave curta', valid, { 'Idempotency-Key': 'short' }, 400],
  ['chave longa', valid, { 'Idempotency-Key': 'a'.repeat(129) }, 400],
  ['sem corpo', undefined, {}, 400],
  ['lista', '[]', {}, 422],
  ['nulo', 'null', {}, 422],
  ['campo ausente', '{}', {}, 422],
  ['tipo incorreto', '{"quantity":"1"}', {}, 422],
  ['valor inválido', '{"quantity":-1}', {}, 422],
  ['campo desconhecido', '{"quantity":1,"company":"private-marker"}', {}, 422],
  ['campo reservado', '{"__proto__":{}}', {}, 422],
]) {
  test(label, async () => {
    const r = await post(body, extra);
    assert.equal(r.status, code);
    assert.match(r.headers.get('content-type'), /^application\/problem\+json/);
    assert.equal((await r.json()).status, code);
    assert.doesNotMatch(JSON.stringify(logs), /private-marker|sample_key/);
  });
}
test('limite inclusivo, sucesso e chave fora da resposta', async () => {
  const r = await post(valid.padEnd(65536));
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { success: true, data: { quantity: 1 } });
});
test('aplicação real aplica parser e não publica rota do teste', async () => {
  assert.equal((await post('{', {}, api)).status, 400);
  assert.equal((await post(valid, {}, api)).status, 404);
});
test('limite sem Content-Length', async () => {
  async function* chunks() { yield valid; yield ' '.repeat(65536); }
  const r = await fetch(api, { method: 'POST', headers, body: chunks(), duplex: 'half' });
  assert.equal(r.status, 413);
});
for (const status of [401, 403, 409, 503, 999]) {
  test('erro controlado ' + status, async () => {
    const response = await fetch(fixture + '/' + status);
    assert.equal(response.status, status === 999 ? 500 : status);
    assert.deepEqual(Object.keys(await response.json()).sort(), ['status', 'title', 'type']);
  });
}
