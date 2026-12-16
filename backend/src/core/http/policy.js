/* ERP COMPANY — FOODMANAGER
 * @file src/core/http/policy.js
 * @module HTTP
 * @layer Infrastructure
 * @description EN: Apply local HTTP policy.
 *              PT: Aplicar política HTTP local.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.3.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.3.0 | ERP Company | FEAT | Apply local HTTP policy / Aplicar política HTTP local
 */

import { randomUUID } from 'node:crypto';
import express from 'express';
import { HttpProblem } from './problem.js';

const parse = express.json({ limit: 65536, inflate: false, strict: false });
const methods = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']);
const routes = new Map([['/api/v1/health', 'health'], ['/api/v1/ready', 'ready']]);

// EN: Log only fixed labels and server-generated values.
// PT: Registrar apenas rótulos fixos e valores gerados no servidor.
export function requestContext(write = console.log) {
  return (req, res, next) => {
    const requestId = randomUUID();
    const start = performance.now();
    res.locals.requestId = requestId;
    res.set({
      'X-Request-Id': requestId,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
      'Cross-Origin-Resource-Policy': 'same-origin',
    });
    res.once('close', () => {
      const line = JSON.stringify({
        timestamp: new Date().toISOString(), requestId,
        method: methods.has(req.method) ? req.method : 'OTHER',
        operation: routes.get(req.route?.path) ?? 'other',
        status: res.writableFinished ? res.statusCode : null,
        outcome: res.writableFinished ? 'finished' : 'aborted',
        durationMs: Math.round(performance.now() - start),
      });
      try { write(line); } catch { /* EN: Never log exceptions. PT: Não registrar exceções. */ }
    });
    next();
  };
}

// EN: Same-origin loopback only. PT: Somente mesma origem em loopback.
export function localOrigin(req, _res, next) {
  const origin = req.get('Origin');
  if (origin === undefined) return next();
  const port = req.socket.localPort;
  const suffix = port === 80 ? '' : ':' + port;
  const allowed = ['127.0.0.1', 'localhost'].some(host =>
    req.get('Host') === host + suffix && origin === 'http://' + host + suffix);
  return next(allowed ? undefined : new HttpProblem(403));
}

// EN: Preserve bodyless requests, including the existing 404 contract.
// PT: Preservar requisições sem corpo, inclusive o contrato 404 existente.
export function jsonBody(req, res, next) {
  const length = Number(req.get('Content-Length') ?? 0);
  if (!length && !req.get('Transfer-Encoding')) return next();
  if (length > 65536) return next(new HttpProblem(413));
  if (['HEAD', 'GET', 'OPTIONS'].includes(req.method)) return next(new HttpProblem(400));
  if (!req.is('application/json')) return next(new HttpProblem(415));
  parse(req, res, error => {
    if (!error) return next();
    if (error.type === 'entity.too.large') return next(new HttpProblem(413));
    if (['charset.unsupported', 'encoding.unsupported'].includes(error.type)) {
      return next(new HttpProblem(415));
    }
    if (['request.aborted', 'request.size.invalid', 'entity.parse.failed'].includes(error.type)) {
      return next(new HttpProblem(400));
    }
    return next(error);
  });
}
