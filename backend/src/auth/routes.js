/* ERP COMPANY — FOODMANAGER
 * @file src/auth/routes.js
 * @module Authentication
 * @layer HTTP
 * @description EN: Local access and session middleware.
 *              PT: Acesso local e middleware de sessão.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.5.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Local access and session middleware / Acesso local e middleware de sessão
 */

import { HttpProblem } from '../core/http/problem.js';
import { validateBody, sendData } from '../core/http/contract.js';

const root = '/api/v1/auth';
const credentials = validateBody({
  username: v => typeof v === 'string' && v.length <= 128 && v.trim().length > 0,
  password: v => typeof v === 'string' && v.length > 0 && [...v].length <= 128,
});

function readToken(req, res) {
  const prefix = res.locals.cookie + '=';
  const values = (req.get('Cookie') ?? '').split(';').map(v => v.trim()).filter(v => v.startsWith(prefix));
  const token = values.length === 1 && values[0].slice(prefix.length);
  return /^[\w-]{43}$/.test(token) ? token : null;
}

export function sessionGuard(auth) {
  function guard(req, res, next) {
    const port = req.socket.localPort;
    const host = req.get('Host');
    const suffix = port === 80 ? '' : ':' + port;
    if (!['127.0.0.1' + suffix, 'localhost' + suffix].includes(host) ||
        (req.method === 'POST' && req.get('Origin') !== 'http://' + host) ||
        (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site') !== 'same-origin')) {
      throw new HttpProblem(403);
    }
    if (req.originalUrl.includes('?')) throw new HttpProblem(400);
    if (!auth) throw new HttpProblem(503);
    res.locals.cookie = 'fm_session_' + port;
    next();
  }

  const options = { path: '/api/v1', httpOnly: true, sameSite: 'strict' };
  const handle = fn => async (req, res, next) => {
    try { await fn(req, res, next); }
    catch (error) {
      if (error instanceof HttpProblem) throw error;
      throw new HttpProblem(503);
    }
  };

  function protectedAction(action = 'read') {
    return handle(async (req, res, next) => {
      if (req.body !== undefined) throw new HttpProblem(400);
      const data = await auth.session(readToken(req, res), action);
      if (action === 'logout') {
        res.clearCookie(res.locals.cookie, options);
        res.status(204).end();
      } else {
        res.locals.session = data;
        next();
      }
    });
  }
  return { guard, options, handle, protectedAction };
}

export function mountAuth(app, auth) {
  let busy = 0;
  const { guard, options, handle, protectedAction } = sessionGuard(auth);
  const run = operation => handle(async (req, res) => {
    // EN: Share the scrypt limit across routes. PT: Limite único de scrypt para as rotas.
    if (busy >= 8) throw new HttpProblem(503);
    busy++;
    try {
      const { token, data } = await operation(res.locals.input, readToken(req, res));
      res.cookie(res.locals.cookie, token, options);
      sendData(res, data);
    } finally { busy--; }
  });
  const field = v => typeof v === 'string' && v.length > 0 && [...v].length <= 128;
  const next = { newPassword: field, confirmation: field };
  app.post(root + '/login', guard, credentials, run(input => auth.login(input)));
  app.post(root + '/password/first', guard, validateBody(next),
    run((input, token) => auth.changePassword(token, input, true)));
  app.post(root + '/password/change', guard, validateBody({ ...next, currentPassword: field }),
    run((input, token) => auth.changePassword(token, input)));

  const respond = (_req, res) => sendData(res, res.locals.session);
  app.get(root + '/session', guard, protectedAction('read'), respond);
  app.post(root + '/activity', guard, protectedAction('activity'), respond);
  app.post(root + '/logout', guard, protectedAction('logout'));
}
