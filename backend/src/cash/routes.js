/* ERP COMPANY — FOODMANAGER
 * @file src/cash/routes.js
 * @module Cash
 * @layer HTTP
 * @description EN: Authenticated cash routes / PT: Rotas autenticadas de Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Authenticated cash routes / Rotas autenticadas de Caixa
 */
import { HttpProblem } from '../core/http/problem.js';
import { validateBody,sendData } from '../core/http/contract.js';
import { validRevision } from './model.js';
import { cashStore } from './repository.js';
import {orderStore} from '../orders/repository.js';
import {enabled,openCash,sameCash,check} from '../orders/model.js';
import {cashSummary} from '../payments/summary.js';
export function mountCash(app,{auth,connections,guard,handle,readToken}) {
  const root='/api/v1/cash';
  function access(req,res) {
    let initial;
    return async()=>{
      const ctx=await auth.cashContext(readToken(req,res),res.locals.device);
      if(initial&&['company','unit','labUnit','actor','deviceId','rights','operator','requestOpen'].some(k=>ctx[k]!==initial[k]))throw new HttpProblem(403);
      initial=ctx;return ctx;
    };
  }
  const read=handle(async(req,res)=>{if(req.body!==undefined)throw new HttpProblem(400);const verify=access(req,res);sendData(res,await cashStore(connections,await verify()).view(verify));});
  app.get(root+'/current',guard,read);
  app.get(root+'/requests/current',guard,read);
  app.get(root+'/receipts/current',guard,handle(async(req,res)=>{
    if(req.body!==undefined)throw new HttpProblem(400);
    const verify=access(req,res),ctx=await verify();check(enabled(ctx)&&ctx.allow('cash.read')&&ctx.allow('sales.total'),403);
    const cash=await cashStore(connections,ctx).load();check(openCash(cash),409);
    const rows=await orderStore(connections,ctx).financialRows(cash.shift.id),summary=cashSummary(rows);
    const fresh=await verify();check(fresh.allow('cash.read')&&fresh.allow('sales.total'),403);check(sameCash(cash,await cashStore(connections,fresh).load()),409);await verify();
    sendData(res,{shift:cash.shift.id,date:cash.shift.date,preview:true,...summary});
  }));
  for(const [path,action] of [['/open','open'],['/requests','request']])app.post(root+path,guard,validateBody({revision:validRevision}),handle(async(req,res)=>{
    const verify=access(req,res);sendData(res,await cashStore(connections,await verify()).change(action,res.locals.input.revision,verify));
  }));
}
