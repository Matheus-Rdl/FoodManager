/* ERP COMPANY — FOODMANAGER
 * @file src/auth/password.js
 * @module Authentication
 * @layer Security
 * @description EN: Password derivation and verification.
 *              PT: Derivação e verificação de senhas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.5.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Password derivation and verification / Derivação e verificação de senhas
 */

import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 ** 2 };
const fallback = randomBytes(16).toString('hex') + ':' + '0'.repeat(64);

// EN: Fixed parameters for the local v1 format. PT: Parâmetros fixos do formato local v1.
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const key = await derive(password, salt, 32, options);
  return salt + ':' + key.toString('hex');
}

export async function matches(password, encoded) {
  const valid = typeof encoded === 'string' && /^[a-f0-9]{32}:[a-f0-9]{64}$/.test(encoded);
  const [salt, hex] = (valid ? encoded : fallback).split(':');
  const actual = await derive(password, salt, 32, options);
  return timingSafeEqual(actual, Buffer.from(hex, 'hex')) && valid;
}

// EN: Count Unicode code points without trimming. PT: Contar pontos de código sem remover espaços.
export function acceptable(value) {
  if (typeof value !== 'string' || !value.isWellFormed()) return false;
  const size = [...value].length;
  return size >= 8 && size <= 128 && /[0-9]/.test(value) && /[\p{P}\p{S}]/u.test(value);
}

export function temporaryPassword() {
  return randomBytes(18).toString('base64url') + '!7';
}
