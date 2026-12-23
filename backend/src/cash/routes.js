/* ERP COMPANY — FOODMANAGER
 * @file src/cash/routes.js
 * @module Cash
 * @layer HTTP
 * @description EN: Authenticated cash routes / PT: Rotas autenticadas de Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Authenticated cash routes / Rotas autenticadas de Caixa
 */
import { HttpProblem } from '../core/http/problem.js';
import { validateBody,sendData } from '../core/http/contract.js';
import { validRevision } from './model.js';
import { cashStore } from './repository.js';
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
  for(const [path,action] of [['/open','open'],['/requests','request']])app.post(root+path,guard,validateBody({revision:validRevision}),handle(async(req,res)=>{
    const verify=access(req,res);sendData(res,await cashStore(connections,await verify()).change(action,res.locals.input.revision,verify));
  }));
}
