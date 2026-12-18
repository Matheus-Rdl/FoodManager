/* ERP COMPANY — FOODMANAGER
 * @file src/app.js
 * @module Application
 * @layer Application
 * @description EN: Compose the Express application without opening a socket.
 *              PT: Compõe a aplicação Express sem abrir uma porta.
 * @author Matheus Rodrigues
 * @created 2026-12-15
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.12.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.9.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 0.9.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Mount authentication routes / Montar rotas de autenticação
 * @history 2026-12-16 | 0.3.0 | Matheus Rodrigues | FEAT | Compose HTTP controls / Integrar controles HTTP
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | FEAT | Readiness / Prontidão
 * @history 2026-12-15 | 0.1.0 | Matheus Rodrigues | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

import { requestContext, localOrigin, jsonBody } from './core/http/policy.js';
import { mountAuth } from './auth/routes.js';
import express from 'express';
import { notFound, errorHandler } from './core/http/problem.js';

export function createApp({ connections, writeLog, auth, webRoot, setup = false } = {}) {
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

  mountAuth(app, auth, connections);
  // EN: Only built UI assets, never API fallbacks. PT: Servir apenas a interface compilada, sem interceptar a API.
  if (webRoot) {
    const files = express.static(webRoot, { redirect: false, etag: false, cacheControl: false });
    app.use((req, res, next) => {
      // EN: Explicit bootstrap screen only. PT: Tela inicial disponível somente em modo de configuração.
      const bootstrap = setup && req.path === '/configurar';
      // EN: Browser navigation only. PT: Não converter falhas de API ou arquivos em HTML.
      const screen = /^\/(?!api(?:\/|$)|assets(?:\/|$)|configurar(?:\/|$))[a-z0-9-]+(?:\/[a-z0-9-]+)*\/?$/i;
      if (req.method === 'GET' && (bootstrap || (screen.test(req.path) &&
          req.get('Accept')?.includes('text/html')))) req.url = '/index.html';
      if (!/^\/(?:index\.html|foodmanager\.svg|assets\/[a-zA-Z0-9_-]+\.(?:js|css))?$/.test(req.path)) return next();
      const port = req.socket.localPort;
      const suffix = port === 80 ? '' : ':' + port;
      if (!['127.0.0.1' + suffix, 'localhost' + suffix].includes(req.get('Host'))) return next();
      res.set('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
      return files(req, res, next);
    });
  }
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
