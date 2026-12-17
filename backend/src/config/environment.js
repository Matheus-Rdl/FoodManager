/* ERP COMPANY — FOODMANAGER
 * @file src/config/environment.js
 * @module Configuration
 * @layer Infrastructure
 * @description EN: Validate local runtime configuration.
 *              PT: Valida a configuração local de execução.
 * @author Matheus Rodrigues
 * @created 2026-12-15
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Validate local context / Validar contexto local
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | DOCS | Development boundary / Limite de desenvolvimento
 * @history 2026-12-15 | 0.1.0 | Matheus Rodrigues | INIT |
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

// EN: Server-selected context only. PT: Contexto definido somente no servidor.
export function authContext(env, registry) {
  const company = env.FOODMANAGER_AUTH_COMPANY;
  const unit = env.FOODMANAGER_AUTH_UNIT;
  if (company === undefined && unit === undefined) return null;
  if (!registry.lookup(company) || typeof unit !== 'string' || !/^[a-z][a-z0-9_]{0,31}$/.test(unit)) {
    throw new Error('Invalid local authentication context.');
  }
  return Object.freeze({ company, unit });
}

// EN: Optional until internal provisioning. PT: Opcional até o provisionamento interno.
export function technicalKey(env) {
  const value = env.FOODMANAGER_TECHNICAL_KEY;
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/i.test(value) || /^0+$/.test(value)) {
    throw new Error('Invalid technical key.');
  }
  return Buffer.from(value, 'hex');
}
