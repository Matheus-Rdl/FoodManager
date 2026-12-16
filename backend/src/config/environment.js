/* ERP COMPANY — FOODMANAGER
 * @file src/config/environment.js
 * @module Configuration
 * @layer Infrastructure
 * @description EN: Validate local runtime configuration.
 *              PT: Valida a configuração local de execução.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.2.0 | ERP Company | DOCS | Development boundary / Limite de desenvolvimento
 * @history 2026-12-15 | 0.1.0 | ERP Company | INIT |
 *          Initial backend foundation / Fundação inicial do backend
 */

import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

const defaultEnvPath = fileURLToPath(new URL('../../.env', import.meta.url));

/**
 * EN: Read optional backend-local .env; existing process variables take precedence.
 * PT: Lê .env opcional do backend; variáveis existentes do processo prevalecem.
 */
export function loadEnvironment(path = defaultEnvPath) {
  try {
    loadEnvFile(path);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw new Error('Unable to read the local environment file.', { cause: error });
    }
  }
  return readConfig(process.env);
}

/**
 * @param {NodeJS.ProcessEnv} env
 * @returns {Readonly<{nodeEnv: string, host: string, port: number}>}
 */
export function readConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const host = env.HOST ?? '127.0.0.1';
  const portText = env.PORT ?? '3001';

  /* EN: This foundation must never expose an unauthenticated public service.
   * PT: Esta fundação nunca deve expor um serviço público sem autenticação.
   */
  if (!['development', 'test'].includes(nodeEnv)) {
    throw new Error('NODE_ENV must be development or test in this development foundation.');
  }
  if (host !== '127.0.0.1') {
    throw new Error('HOST must be 127.0.0.1 in this development foundation.');
  }
  if (typeof portText !== 'string' || !/^[1-9][0-9]{0,4}$/.test(portText) || Number(portText) > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }
  return Object.freeze({ nodeEnv, host, port: Number(portText) });
}
