/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/recovery.js
 * @module TechnicalIdentity
 * @layer Security
 * @description EN: Recovery codes.
 *              PT: Códigos de recuperação.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
 */

import { createHash, randomBytes } from 'node:crypto';

// EN: Independent 128-bit random values. PT: Valores aleatórios independentes de 128 bits.
export function recoverySet() {
  return Array.from({ length: 10 }, () => randomBytes(16).toString('hex'));
}

export function fingerprint(code) {
  if (typeof code !== 'string' || !/^[0-9a-f]{32}$/.test(code)) return null;
  return createHash('sha256').update(code).digest('hex');
}
