/* ERP COMPANY — FOODMANAGER
 * @file src/settings/routes.js
 * @module Settings
 * @layer HTTP
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.14.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { actions, defaults, checkValue } from './model.js';
import { settingsRepository } from './repository.js';
import { lookupPostal } from './postal.js';

const root = '/api/v1/settings';
const snapshot = (row, initial, history) => ({
  value: row?.value ?? initial, revision: row?.revision ?? 0,
  ...(row && history ? { changed: { at: row.at, actor: row.actor } } : {}),
});
export function mountSettings(app, { connections, auth, guard, handle, readToken }) {
  const authorize = (req, res, required = []) =>
    auth.settingsContext(readToken(req, res), res.locals.device, required);
  app.get(root, guard, handle(async (req, res) => {
    const ctx = await authorize(req, res);
    const groups = {};
    const initial = defaults(ctx.company);
    for (const [key, rights] of Object.entries(actions)) {
      if (!ctx.allow('settings.read')) break;
      const row = await settingsRepository(connections, ctx, key).latest();
      groups[key] = { ...snapshot(row, initial[key], ctx.allow('settings.history')), edit: rights.every(ctx.allow) };
    }
    const fresh = await authorize(req, res);
    if (fresh.rights !== ctx.rights) throw new HttpProblem(403);
    sendData(res, { groups, categories: fresh.categories,
      payments: fresh.allow('settings.read') && fresh.allow('payment.configure'),
      terminals: fresh.allow('settings.read') && ['terminal.create','terminal.edit'].some(fresh.allow), functions: fresh.allow('settings.read') && fresh.allow('catalog.functions') });
  }));
  // EN: Earlier versions stay restricted to their original scope. PT: Histórico separado por escopo.
  app.post(root + '/history', guard, validateBody({
    group: v => typeof v === 'string' && Object.hasOwn(actions, v),
    revision: v => Number.isSafeInteger(v) && v > 0,
  }), handle(async (req, res) => {
    const { group, revision } = res.locals.input;
    const required = ['settings.read', 'settings.history'];
    const ctx = await authorize(req, res, required);
    const row = await settingsRepository(connections, ctx, group).version(revision);
    await authorize(req, res, required);
    if (!row) throw new HttpProblem(404);
    sendData(res, snapshot(row, null, true));
  }));
  app.post(root + '/cep', guard, validateBody({ zip: v => typeof v === 'string' && /^\d{8}$/.test(v) }),
    handle(async (req, res) => {
      const rights = ['settings.read','settings.address'];
      await authorize(req, res, rights);
      const address = await lookupPostal(res.locals.input.zip);
      await authorize(req, res, rights);
      sendData(res, { address });
    }));
  app.post(root, guard, validateBody({
    group: v => typeof v === 'string' && Object.hasOwn(actions, v),
    revision: v => Number.isSafeInteger(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER,
    value: v => v !== null && typeof v === 'object' && !Array.isArray(v),
  }), handle(async (req, res) => {
    const { group, revision, value } = res.locals.input;
    const verify = () => authorize(req, res, ['settings.read', ...actions[group]]);
    const ctx = await verify();
    const repo = settingsRepository(connections, ctx, group);
    const current = await repo.latest();
    if (revision !== (current?.revision ?? 0)) throw new HttpProblem(409);
    checkValue(group, value, current?.value ?? defaults(ctx.company)[group]);
    const saved = await repo.append(revision + 1, value, verify);
    const fresh = await verify();
    sendData(res, snapshot(saved, null, fresh.allow('settings.history')));
  }));
}
