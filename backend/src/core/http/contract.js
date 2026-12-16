/* ERP COMPANY — FOODMANAGER
 * @file src/core/http/contract.js
 * @module HTTP
 * @layer Infrastructure
 * @description EN: Validate request contracts.
 *              PT: Validar contratos de entrada.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.3.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.3.0 | ERP Company | FEAT | Validate request contracts / Validar contratos de entrada
 */

import { HttpProblem } from './problem.js';

// EN: Each rule must explicitly accept its field, including nested values.
// PT: Cada regra deve aceitar explicitamente o campo, inclusive valores internos.
export function validateBody(rules) {
  const fields = Object.entries(rules);
  return (req, res, next) => {
    const body = req.body;
    if (body === undefined) return next(new HttpProblem(400));
    if (body === null || typeof body !== 'object' || Array.isArray(body) ||
        Object.keys(body).length !== fields.length ||
        !fields.every(([key, check]) => Object.hasOwn(body, key) && check(body[key]) === true)) {
      return next(new HttpProblem(422));
    }
    res.locals.input = Object.freeze({ ...body });
    return next();
  };
}

export function sendData(res, data, status = 200) {
  return res.status(status).json({ success: true, data });
}

// EN: Format only. Durable deduplication requires transactional storage.
// PT: Apenas formato. Evitar duplicação exige persistência transacional.
export function requireIdempotencyKey(req, res, next) {
  const key = req.get('Idempotency-Key');
  if (typeof key !== 'string' || !/^[A-Za-z0-9_-]{16,128}$/.test(key)) {
    return next(new HttpProblem(400));
  }
  res.locals.idempotencyKey = key;
  return next();
}
