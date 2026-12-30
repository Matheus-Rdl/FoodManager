/* ERP COMPANY — FOODMANAGER
 * @file src/auth/routes.js
 * @module Authentication
 * @layer HTTP
 * @description EN: Local access and session middleware.
 *              PT: Acesso local e middleware de sessão.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.20.2
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.20.2 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-24 | 0.20.1 | Matheus Rodrigues | FEAT | Mount PDV routes and purge logout state / Montar rotas PDV e limpar estado na saída
 * @history 2026-12-23 | 0.20.0 | Matheus Rodrigues | FEAT | Mount authenticated cash routes / Montar rotas autenticadas de Caixa
 * @history 2026-12-22 | 0.19.2 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 */

import { mountDevices } from './deviceRoutes.js';
import { HttpProblem } from '../core/http/problem.js';
import { validateBody, sendData } from '../core/http/contract.js';

import { mountPeople } from '../people/routes.js';
import { mountCatalogs } from '../catalogs/routes.js';
import { mountPdv } from '../pdv/routes.js';
import { mountCash } from '../cash/routes.js';
import { mountProducts } from '../products/routes.js';
import { mountDelivery } from '../delivery/routes.js';
import { mountSettings } from '../settings/routes.js';

const root = '/api/v1/auth';
const credentials = validateBody({
  username: v => typeof v === 'string' && v.length <= 128 && v.trim().length > 0,
  password: v => typeof v === 'string' && v.length > 0 && [...v].length <= 128,
});

function readToken(req, res, key = res.locals.cookie) {
  const prefix = key + '=';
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
        (!['GET','HEAD','OPTIONS'].includes(req.method) && req.get('Origin') !== 'http://' + host) ||
        (req.get('Sec-Fetch-Site') && req.get('Sec-Fetch-Site') !== 'same-origin')) {
      throw new HttpProblem(403);
    }
    if (req.originalUrl.includes('?')) throw new HttpProblem(400);
    if (!auth) throw new HttpProblem(503);
    res.locals.cookie = 'fm_session_' + port;
    res.locals.deviceKey = 'fm_device_' + port;
    res.locals.device = readToken(req, res, res.locals.deviceKey);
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

  function protectedAction(action = 'read', afterLogout = () => {}) {
    return handle(async (req, res, next) => {
      if (req.body !== undefined) throw new HttpProblem(400);
      const data = await auth.session(readToken(req, res), action, res.locals.device);
      if (action === 'logout') {
        afterLogout(readToken(req, res));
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

export function mountAuth(app, auth, connections) {
  let busy = 0;
  const { guard, options, handle, protectedAction } = sessionGuard(auth);
  const run = (operation, enroll = false) => handle(async (req, res) => {
    // EN: Share the scrypt limit across routes. PT: Limite único de scrypt para as rotas.
    if (busy >= 8) throw new HttpProblem(503);
    busy++;
    try {
      const { token, data } = await operation(res.locals.input, readToken(req, res), res.locals.device);
      if (enroll) res.cookie(res.locals.deviceKey, token, { ...options, maxAge: 365 * 86400000 });
      else res.cookie(res.locals.cookie, token, options);
      sendData(res, data);
    } finally { busy--; }
  });
  const field = v => typeof v === 'string' && v.length > 0 && [...v].length <= 128;
  const next = { newPassword: field, confirmation: field };
  app.post(root + '/login', guard, credentials, run((input, _, device) => auth.login(input, device)));
  app.post(root + '/password/first', guard, validateBody(next),
    run((input, token, device) => auth.changePassword(token, input, true, device)));
  app.post(root + '/password/change', guard, validateBody({ ...next, currentPassword: field }),
    run((input, token, device) => auth.changePassword(token, input, false, device)));

  app.post(root + '/audit', guard, validateBody({
    limit: Number.isInteger, result: v => [null, 'denied', 'success'].includes(v),
    cursor: v => v === null || (typeof v === 'object' && Object.keys(v).length === 2 &&
      Object.hasOwn(v, 'at') && Object.hasOwn(v, 'id')),
  }), handle(async (req, res) => {
    sendData(res, await auth.auditPage(readToken(req, res), res.locals.device, res.locals.input));
  }));
  mountPeople(app, { connections, auth, guard, handle, readToken });
  mountCatalogs(app, { connections, auth, guard, handle, readToken });
  mountProducts(app, { connections, auth, guard, handle, readToken });
  mountCash(app, { connections, auth, guard, handle, readToken });
  const clearPdv = mountPdv(app, { connections, auth, guard, handle, readToken });
  mountDelivery(app, { connections, auth, guard, handle, readToken });
  mountSettings(app, { connections, auth, guard, handle, readToken });
  mountDevices(app, { auth, root, guard, handle, run, readToken, field });
  const respond = (_req, res) => sendData(res, res.locals.session);
  app.get(root + '/pages/:page', guard, handle(async (req, res) => {
    if (req.body !== undefined) throw new HttpProblem(400);
    const data = await auth.session(readToken(req, res), 'read', res.locals.device, req.params.page);
    sendData(res, data);
  }));
  app.get(root + '/session', guard, protectedAction('read'), respond);
  app.post(root + '/activity', guard, protectedAction('activity'), respond);
  app.post(root + '/logout', guard, protectedAction('logout', clearPdv));
}
