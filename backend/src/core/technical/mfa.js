/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/mfa.js
 * @module TechnicalIdentity
 * @layer Security
 * @description EN: Authenticator enrollment and verification.
 *              PT: Ativação e verificação do autenticador.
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

import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

// EN: Exactly 160 bits, no padding. PT: Exatamente 160 bits, sem preenchimento.
export function enrollment(secret, actor) {
  if (secret.length !== 20) throw new TypeError();
  let bits = 0, buffer = 0, encoded = '';
  for (const byte of secret) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      encoded += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[(buffer >>> bits) & 31];
    }
  }
  return 'otpauth://totp/FoodManager:' + encodeURIComponent(actor) +
    '?secret=' + encoded + '&issuer=FoodManager&algorithm=SHA1&digits=6&period=30';
}

// EN: RFC 6238, current step only. PT: RFC 6238, somente o intervalo atual.
export const step = at => Math.floor(at / 30000);
export function totp(secret, at) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step(at)));
  const digest = createHmac('sha1', secret).update(counter).digest();
  const value = digest.readUInt32BE(digest[19] & 15) & 0x7fffffff;
  return String(value % 1000000).padStart(6, '0');
}

export function valid(secret, at, code) {
  return typeof code === 'string' && /^[0-9]{6}$/.test(code) &&
    timingSafeEqual(Buffer.from(totp(secret, at)), Buffer.from(code));
}

// EN: Bind ciphertext to the identity and scope. PT: Vincular a cifra à identidade e ao escopo.
export function seal(key, id, secret) {
  const iv = randomBytes(12);
  const box = createCipheriv('aes-256-gcm', key, iv);
  box.setAAD(Buffer.from(id));
  return Buffer.concat([iv, box.update(secret), box.final(), box.getAuthTag()]).toString('base64');
}

export function open(key, id, encoded) {
  const bytes = Buffer.from(encoded, 'base64');
  if (bytes.length !== 48) throw new TypeError();
  const box = createDecipheriv('aes-256-gcm', key, bytes.subarray(0, 12));
  box.setAAD(Buffer.from(id));
  box.setAuthTag(bytes.subarray(32));
  return Buffer.concat([box.update(bytes.subarray(12, 32)), box.final()]);
}
