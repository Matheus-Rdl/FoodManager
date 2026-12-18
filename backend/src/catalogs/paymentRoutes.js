/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/paymentRoutes.js
 * @module Catalogs
 * @layer HTTP
 * @description EN: Payment methods and terminals / PT: Meios de pagamento e maquininhas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.14.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 */

import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { catalogStore } from './repository.js';
import { settingsRepository } from '../settings/repository.js';
import { defaults } from '../settings/model.js';
import { paymentChange } from './payments.js';

const validId = v => typeof v === 'string' && /^[a-f0-9-]{36}$/.test(v);
export function mountPayments(app,{auth,connections,guard,handle,readToken}) {
  for (const kind of ['payments','terminals']) {
    const root = '/api/v1/catalogs/' + kind;
    const terminal = kind === 'terminals';
    const rights = terminal ? ['terminal.create','terminal.edit'] : ['payment.configure'];
    function authorize(req,res,history = false) {
      let initial;
      return async () => {
        const ctx = await auth.settingsContext(readToken(req,res),res.locals.device,
          history ? ['settings.read','settings.history'] : ['settings.read']);
        if (!rights.some(ctx.allow) || (initial && ctx.rights !== initial)) {
          await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId});
          throw new HttpProblem(403);
        }
        initial = ctx.rights;
        return ctx;
      };
    }
    async function view(ctx,verify) {
      const { entries, revision } = await catalogStore(connections,ctx,kind).load();
      const service = await settingsRepository(connections,ctx,'service').latest();
      const enabled = (service?.value ?? defaults(ctx.company).service).enabled;
      const modes = ['dineIn','takeaway','delivery'].filter((_,i)=>enabled[i]);
      const methods = terminal && ctx.allow('payment.configure') ?
        (await catalogStore(connections,ctx,'payments').load()).entries : entries;
      const { allow } = await verify();
      const history = allow('settings.history');
      for (const row of entries) {
        delete row.codes;
        if (!history) { delete row.changedBy; delete row.changedAt; }
      }
      // EN: Configuration preview only. PT: Cruzar canais ativos sem autorizar vendas.
      const available = terminal && !allow('payment.configure') ? null : modes.map(channel=>({
        channel, methods:methods.filter(m=>m.active && m.channels.includes(channel)).map(m=>m.method),
      }));
      return { entries, revision, history, available, create:!terminal || allow('terminal.create'),
        edit:!terminal || allow('terminal.edit'), disable:allow(terminal ? 'terminal.disable' : 'payment.disable') };
    }
    app.get(root,guard,handle(async(req,res) => {
      const verify = authorize(req,res);
      sendData(res,await view(await verify(),verify));
    }));
    app.post(root + '/history',guard,validateBody({ id:validId }),handle(async(req,res) => {
      const verify = authorize(req,res,true);
      const rows = await catalogStore(connections,await verify(),kind).history(res.locals.input.id);
      await verify();
      sendData(res,rows);
    }));
    app.post(root,guard,validateBody({
      id:v => v === null || validId(v),
      revision:v => Number.isSafeInteger(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER,
      value:v => v !== null && typeof v === 'object' && !Array.isArray(v),
    }),handle(async(req,res) => {
      const verify = authorize(req,res);
      const ctx = await verify();
      const store = catalogStore(connections,ctx,kind);
      const { entries, revision } = await store.load();
      if (revision !== res.locals.input.revision) throw new HttpProblem(409);
      const change = paymentChange(kind,entries,res.locals.input,ctx.allow);
      await store.append(revision+1,change,verify);
      sendData(res,await view(ctx,verify));
    }));
  }
}
