/* ERP COMPANY — FOODMANAGER
 * @file src/index.js
 * @module Server
 * @layer Infrastructure
 * @description EN: Start a loopback HTTP server and close it on termination.
 *              PT: Inicia servidor HTTP local e o encerra ao receber sinal.
 * @author Matheus Rodrigues
 * @created 2026-12-15
 * @lastModified 2026-12-19
 * @modifiedBy Matheus Rodrigues
 * @version 0.18.0-rc.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective job permissions / Permissões efetivas da função
 * @history 2026-12-17 | 0.9.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 0.9.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Bind server context / Vincular contexto do servidor
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | FEAT | Database lifecycle / Ciclo do banco
 * @history 2026-12-15 | 0.1.0 | Matheus Rodrigues | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

import { fileURLToPath } from 'node:url';
import { createServer } from 'node:http';
import { createApp } from './app.js';
import { createAudit } from './core/audit/service.js';
import { mongoAudit } from './core/audit/repository.js';
import { createAuth } from './auth/service.js';
import { mongoDevices } from './auth/deviceRepository.js';
import { createDevices } from './auth/devices.js';
import { mongoAccounts } from './auth/repository.js';
import { createJobRightsResolver } from './people/jobRightsResolver.js';
import { loadEnvironment, technicalKey, authContext } from './config/environment.js';
import { readCompanyRegistry } from './core/tenancy/registry.js';
import { createConnectionManager } from './core/database/connections.js';

function main() {
  const { host, port } = loadEnvironment();
  technicalKey(process.env);
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  const context = authContext(process.env, registry);
  const connections = createConnectionManager(registry);
  const trail = context && createAudit({ ...context, store: mongoAudit(connections, context.company, context.unit) });
  const retry = trail && setInterval(trail.recover, 60000).unref();
  if (trail) void trail.recover();
  const auth = context && createAuth({ ...context, trail,
    devices: createDevices({ ...context, trail, store: mongoDevices(connections, context.company, context.unit) }),
    accounts: mongoAccounts(connections, context.company),
    resolveJobRights: createJobRightsResolver(connections, context) });
  const webRoot = process.argv.includes('--web') ? fileURLToPath(new URL('../../frontend/dist/', import.meta.url)) : undefined;
  const server = createServer(createApp({ connections, auth, webRoot, setup: process.argv.includes('--setup') }));
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
  server.keepAliveTimeout = 5_000;

  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    clearInterval(retry);
    const deadline = setTimeout(() => {
      server.closeAllConnections();
      process.exitCode = 1;
    }, 10_000);
    deadline.unref();
    server.close(async (error) => {
      try { await connections.close(); } catch { process.exitCode = 1; }
      finally { clearTimeout(deadline); }
      if (error) process.exitCode = 1;
    });
  };
  server.once('error', async (error) => {
    console.error(error.code === 'EADDRINUSE' ? 'Port already in use.' : 'Unable to start HTTP server.');
    process.exitCode = 1;
    try { await connections.close(); } catch { /* sanitized */ }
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