/* ERP COMPANY — FOODMANAGER
 * @file src/auth/deviceRoutes.js
 * @module Authentication
 * @layer HTTP
 * @description EN: Device endpoints.
 *              PT: Rotas de dispositivos.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.7.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 */

import { validateBody, sendData } from '../core/http/contract.js';
import { HttpProblem } from '../core/http/problem.js';

export function mountDevices(app, { auth, root, guard, handle, run, readToken, field }) {
  const base = root + '/devices';
  const text = v => field(v) && !!v.trim() && v.isWellFormed() && !/[\u0000-\u001f]/.test(v);
  const id = v => typeof v === 'string' && /^[a-f0-9-]{36}$/.test(v);
  const confirm = v => v === true;
  const credentials = { username: text, password: field };
  const enroll = run((input, _, device) => auth.login(input, device, { code: input.code }), true);
  app.post(base + '/request', guard, validateBody(credentials), enroll);
  app.post(base + '/activate', guard, validateBody({ ...credentials,
    code: v => typeof v === 'string' && /^[\w-]{43}$/.test(v) }), enroll);
  const manage = action => handle(async (req, res) => {
    if (action === 'list' && req.body !== undefined) throw new HttpProblem(400);
    sendData(res, await auth.manageDevice(readToken(req, res), res.locals.device, action, res.locals.input));
  });
  app.get(base, guard, manage('list'));
  const rules = {
    approve: { id, name: text, purpose: text, confirm, expiresAt: v => v === null || Number.isSafeInteger(v) },
    suspend: { id, reason: text }, resume: { id }, revoke: { id, reason: text, confirm }, history: { id },
  };
  for (const [action, schema] of Object.entries(rules)) {
    app.post(base + '/' + action, guard, validateBody(schema), manage(action));
  }
}
