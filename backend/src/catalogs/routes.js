/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/routes.js
 * @module Catalogs
 * @layer HTTP
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { catalogRights, prepare, types } from './model.js';
import { mountPayments } from './paymentRoutes.js';
import { catalogStore } from './repository.js';
import { protectCategory } from '../products/model.js';

import { jobOptions, jobChange, mountJobReads } from './jobRights.js';

const root = '/api/v1/catalogs';
export function mountCatalogs(app,{auth,connections,guard,handle,readToken}) {
  mountJobReads(app,{auth,connections,guard,handle,readToken});
  mountPayments(app,{auth,connections,guard,handle,readToken});
  function access(req,res,type) {
    let original;
    return async () => {
      const ctx = await auth.settingsContext(readToken(req,res),res.locals.device,[]);
      if (original && (ctx.rights!==original.rights || ctx.unit!==original.unit ||
          ctx.company!==original.company || ctx.deviceId!==original.deviceId)) throw new HttpProblem(403);
      original=ctx;
      const rights = catalogRights(ctx);
      if (!rights.length || (type && !rights.includes(type))) {
        await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId});
        throw new HttpProblem(403);
      }
      return ctx;
    };
  }
  async function view(ctx,verify) {
    const {revision,entries} = await catalogStore(connections,ctx).load();
    const fresh = await verify();
    if (fresh.rights !== ctx.rights) throw new HttpProblem(403);
    const rights = catalogRights(fresh);
    const visible = entries.filter(e => rights.includes(e.type)).map(entry => {
      if (entry.type === 'job_function') {
        delete entry.profile;
        if (!fresh.manageJobs) delete entry.actions;
        else entry.actions ??= [];
      }
      if (!fresh.allow('settings.history')) {
        delete entry.changedAt;
        delete entry.changedBy;
      }
      return entry;
    });
    return {revision, rights, entries:visible,jobOptions:jobOptions(fresh),canList:fresh.allow('staff.read')};
  }
  app.get(root,guard,handle(async (req,res) => {
    const verify = access(req,res);
    sendData(res,await view(await verify(),verify));
  }));
  app.post(root,guard,validateBody({
    id: v => v === null || (typeof v === 'string' && /^[a-f0-9-]{36}$/.test(v)),
    type: v => types.includes(v),
    revision: v => Number.isSafeInteger(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER,
    value: v => v !== null && typeof v === 'object' && !Array.isArray(v),
  }),handle(async (req,res) => {
    const input = res.locals.input;
    const verify = access(req,res,input.type);
    const ctx = await verify();
    const store = catalogStore(connections,ctx);
    const {entries,revision,products} = await store.load();
    if (revision !== input.revision) throw new HttpProblem(409);
    const change = input.type === 'job_function' ? jobChange(entries,input,ctx) : prepare(entries,input);
    protectCategory(products,change);
    await store.append(revision+1,change,verify);
    sendData(res,await view(ctx,verify));
  }));
}
