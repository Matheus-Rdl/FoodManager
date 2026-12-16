/* ERP COMPANY — FOODMANAGER
 * @file tests/http.test.js
 * @module HTTP
 * @layer Test
 * @description EN: Exercise the real Express application over local HTTP.
 *              PT: Testa a aplicação Express real por HTTP local.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.2.0 | ERP Company | TEST | Readiness / Prontidão
 * @history 2026-12-15 | 0.1.0 | ERP Company | TEST |
 *          Initial backend foundation / Fundação inicial do backend
 */

import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import express from 'express';
import { createApp } from '../src/app.js';
import { errorHandler } from '../src/core/http/problem.js';

let server;
let origin;
before(async () => {
  server = createServer(createApp());
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
});

test('GET health retorna vitalidade e não declara banco conectado', async () => {
  const response = await fetch(`${origin}/api/v1/health`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^application\/json/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-powered-by'), null);
  assert.deepEqual(await response.json(), { status: 'ok', service: 'foodmanager-backend' });
});
test('HEAD health responde sem corpo', async () => {
  const response = await fetch(`${origin}/api/v1/health`, { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '');
});
for (const [method, path] of [['GET', '/'], ['GET', '/api/v1/unknown'], ['GET', '/api/v1/HEALTH'], ['GET', '/api/v1/health/'], ['POST', '/api/v1/health']]) {
  test(`${method} ${path} retorna 404 estruturado`, async () => {
    const response = await fetch(origin + path, { method });
    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
    assert.deepEqual(await response.json(), { type: 'about:blank', title: 'Not Found', status: 404 });
  });
}
test('middleware real de erro não expõe mensagem interna', async () => {
  // EN: A test-only route; never registered in createApp. PT: Rota exclusiva do teste.
  const app = express();
  app.get('/failure', () => { throw new Error('private example'); });
  app.use(errorHandler);
  const failureServer = createServer(app);
  failureServer.listen(0, '127.0.0.1');
  try {
    await once(failureServer, 'listening');
    const response = await fetch(`http://127.0.0.1:${failureServer.address().port}/failure`);
    assert.equal(response.status, 500);
    assert.match(response.headers.get('content-type'), /^application\/problem\+json/);
    assert.deepEqual(await response.json(), { type: 'about:blank', title: 'Internal Server Error', status: 500 });
  } finally {
    await new Promise(resolve => failureServer.close(resolve));
  }
});

test('readiness returns 503 without a configured database; health remains unchanged', async () => {
  const response = await fetch(origin + '/api/v1/ready');
  assert.equal(response.status,503);
  assert.deepEqual(await response.json(),{status:'unavailable'});
});
for (const [name, readiness, code, status] of [
  ['available', async () => true, 200, 'ready'],
  ['unavailable', async () => false, 503, 'unavailable'],
  ['error', async () => { throw Error('private credential'); }, 503, 'unavailable']
]) {
  test('readiness: '+name, async () => {
    const s = createServer(createApp({connections:{readiness}}));
    s.listen(0,'127.0.0.1');
    try {
      await once(s,'listening');
      const response = await fetch('http://127.0.0.1:'+s.address().port+'/api/v1/ready');
      assert.equal(response.status,code);
      assert.deepEqual(await response.json(),{status});
    } finally { await new Promise(resolve=>s.close(resolve)); }
  });
}
