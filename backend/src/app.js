/* ERP COMPANY — FOODMANAGER
 * @file src/app.js
 * @module Application
 * @layer Application
 * @description EN: Compose the Express application without opening a socket.
 *              PT: Compõe a aplicação Express sem abrir uma porta.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-15
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-15 | 0.1.0 | ERP Company | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

import express from 'express';
import { notFound, errorHandler } from './core/http/problem.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.disable('etag');
  app.set('trust proxy', false);
  app.enable('case sensitive routing');
  app.enable('strict routing');
  app.use((_request, response, next) => {
    response.set('Cache-Control', 'no-store');
    next();
  });

  /* EN: Liveness only. It does not claim database readiness or production health.
   * PT: Apenas vitalidade. Não comprova prontidão do banco nem saúde de produção.
   */
  app.get('/api/v1/health', (_request, response) => {
    response.status(200).json({ status: 'ok', service: 'foodmanager-backend' });
  });

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
