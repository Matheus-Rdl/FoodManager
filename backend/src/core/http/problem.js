/* ERP COMPANY — FOODMANAGER
 * @file src/core/http/problem.js
 * @module HTTP
 * @layer Infrastructure
 * @description EN: Return minimal Problem Details without exposing internals.
 *              PT: Retorna Problem Details sem expor informações internas.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.3.0
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-16 | 0.3.0 | ERP Company | FEAT | Handle typed problems / Tratar erros tipados
 * @history 2026-12-15 | 0.1.0 | ERP Company | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

import { STATUS_CODES } from 'node:http';

const allowed = new Set([400, 401, 403, 404, 409, 413, 415, 422, 500, 503]);

export class HttpProblem extends Error {
  constructor(status) {
    super('HTTP problem');
    this.status = allowed.has(status) ? status : 500;
  }
}

function sendProblem(response, status, title) {
  return response.status(status).type('application/problem+json').json({
    type: 'about:blank', title, status,
  });
}

export function notFound(_request, response) {
  return sendProblem(response, 404, 'Not Found');
}

/* EN: Do not serialize thrown errors, request bodies, paths or stack traces.
 * PT: Não serializar erros lançados, corpos, caminhos ou pilhas de execução.
 */
export function errorHandler(error, _request, response, next) {
  if (response.headersSent) return next(error);
  const status = error instanceof HttpProblem && allowed.has(error.status) ? error.status : 500;
  return sendProblem(response, status, STATUS_CODES[status]);
}
