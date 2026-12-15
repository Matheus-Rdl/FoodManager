/* ERP COMPANY — FOODMANAGER
 * @file src/index.js
 * @module Server
 * @layer Infrastructure
 * @description EN: Start a loopback HTTP server and close it on termination.
 *              PT: Inicia servidor HTTP local e o encerra ao receber sinal.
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

import { createServer } from 'node:http';
import { createApp } from './app.js';
import { loadEnvironment } from './config/environment.js';

function main() {
  const { host, port } = loadEnvironment();
  const server = createServer(createApp());
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    const deadline = setTimeout(() => {
      server.closeAllConnections();
      process.exitCode = 1;
    }, 10_000);
    deadline.unref();
    server.close((error) => {
      clearTimeout(deadline);
      if (error) process.exitCode = 1;
    });
  };
  server.once('error', (error) => {
    console.error(error.code === 'EADDRINUSE' ? 'Port already in use.' : 'Unable to start HTTP server.');
    process.exitCode = 1;
  });
  server.listen(port, host, () => {
    console.log(`FoodManager backend: http://${host}:${port}/api/v1/health`);
  });
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

try {
  main();
} catch {
  /* EN: Startup errors must not print configuration values or secrets.
   * PT: Erros de inicialização não devem imprimir valores de configuração ou segredos.
   */
  console.error('Invalid local configuration. Check backend/.env and the README.');
  process.exitCode = 1;
}
