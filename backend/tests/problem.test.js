/* ERP COMPANY — FOODMANAGER
 * @file tests/problem.test.js
 * @module HTTP
 * @layer Test
 * @description EN: Check sanitized HTTP error response contract.
 *              PT: Testa contrato de erros sem vazamento.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-15
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-15 | 0.1.0 | ERP Company | TEST |
 *          Initial backend foundation / Fundação inicial do backend
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { notFound, errorHandler } from '../src/core/http/problem.js';

// EN: Response double for unit tests only. PT: Dublê de resposta apenas para teste unitário.
function responseDouble() {
  return {
    headersSent: false,
    status(value) { this.statusCode = value; return this; },
    type(value) { this.mediaType = value; return this; },
    json(value) { this.body = value; return this; },
  };
}
test('rota inexistente retorna Problem Details 404 sem caminho', () => {
  const response = responseDouble();
  notFound({ originalUrl: '/private?token=example' }, response);
  assert.equal(response.statusCode, 404);
  assert.equal(response.mediaType, 'application/problem+json');
  assert.deepEqual(response.body, { type: 'about:blank', title: 'Not Found', status: 404 });
});
test('erro interno retorna 500 sem stack, mensagem ou status arbitrário', () => {
  const response = responseDouble();
  const error = Object.assign(new Error('private example'), { status: 200 });
  errorHandler(error, {}, response, () => assert.fail('next inesperado'));
  assert.equal(response.statusCode, 500);
  assert.equal(response.mediaType, 'application/problem+json');
  assert.deepEqual(response.body, { type: 'about:blank', title: 'Internal Server Error', status: 500 });
});
test('erro após envio dos headers é delegado sem segunda resposta', () => {
  const response = responseDouble();
  response.headersSent = true;
  const error = new Error('sent');
  let calls = 0;
  errorHandler(error, {}, response, value => { calls++; assert.equal(value, error); });
  assert.equal(calls, 1);
  assert.equal(response.body, undefined);
});
