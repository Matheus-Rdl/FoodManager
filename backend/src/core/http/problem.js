/* ERP COMPANY — FOODMANAGER
 * @file src/core/http/problem.js
 * @module HTTP
 * @layer Infrastructure
 * @description EN: Return minimal Problem Details without exposing internals.
 *              PT: Retorna Problem Details sem expor informações internas.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-15
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-15 | 0.1.0 | ERP Company | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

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
  return sendProblem(response, 500, 'Internal Server Error');
}
