/* ERP COMPANY — FOODMANAGER
 * @file src/app.js
 * @module Application
 * @layer Application
 * @description EN: Compose the Express application without opening a socket.
 *              PT: Compõe a aplicação Express sem abrir uma porta.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.3.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | 0.3.0 | ERP Company | FEAT | Compose HTTP controls / Integrar controles HTTP
 * @history 2026-12-16 | 0.2.0 | ERP Company | FEAT | Readiness / Prontidão
 * @history 2026-12-15 | 0.1.0 | ERP Company | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

import { requestContext, localOrigin, jsonBody } from './core/http/policy.js';
import express from 'express';
import { notFound, errorHandler } from './core/http/problem.js';

export function createApp({ connections, writeLog } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.disable('etag');
  app.set('trust proxy', false);
  app.enable('case sensitive routing');
  app.enable('strict routing');
  app.use(requestContext(writeLog), localOrigin, jsonBody);

  /* EN: Liveness only. It does not claim database readiness or production health.
   * PT: Apenas vitalidade. Não comprova prontidão do banco nem saúde de produção.
   */
  app.get('/api/v1/health', (_request, response) => {
    response.status(200).json({ status: 'ok', service: 'foodmanager-backend' });
  });

  // EN: Readiness is separate from liveness; expose no company or connection details.
  // PT: Prontidão separada de vitalidade; sem detalhes de empresas ou conexões.
  app.get('/api/v1/ready', async (_request, response) => {
    let ready = false;
    try { ready = (await connections?.readiness()) === true; } catch { /* fail closed */ }
    response.status(ready ? 200 : 503).json({ status: ready ? 'ready' : 'unavailable' });
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
