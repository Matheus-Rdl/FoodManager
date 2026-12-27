/* ERP COMPANY — FOODMANAGER
 * @file src/pdv/routes.js
 * @module PDV
 * @layer HTTP
 * @description EN: Authenticated volatile cart endpoints / PT: Rotas autenticadas de carrinho temporário
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Mount order API using existing workspace / Montar API de pedidos usando carrinho existente
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Scoped cart HTTP / HTTP de carrinho por escopo
 */
import {createHash} from 'node:crypto';
import {HttpProblem} from '../core/http/problem.js';
import {validateBody,sendData} from '../core/http/contract.js';
import {cashStore} from '../cash/repository.js';
import {menuStore} from '../products/repository.js';
import {id,revision} from './model.js';
import {createPdvService} from './service.js';
import {mountOrders} from '../orders/routes.js';
export function mountPdv(app,{auth,connections,guard,handle,readToken}){
  const root='/api/v1/pdv/workspaces';
  const pdv=createPdvService({readCash:ctx=>cashStore(connections,ctx).load(),readMenu:(ctx,verify)=>menuStore(connections,ctx).view(verify)});
  function tokenKey(token){return typeof token==='string'?createHash('sha256').update(token).digest('hex'):null;}
  function access(req,res){const token=readToken(req,res);return async()=>{try{return await auth.pdvContext(token,res.locals.device);}catch(e){if([401,403].includes(e.status)&&tokenKey(token))pdv.purgeSession(tokenKey(token));throw e;}};}
  function run(fn,status=200){return handle(async(req,res)=>{if(req.method==='GET'&&req.body!==undefined)throw new HttpProblem(400);res.set('Cache-Control','no-store');sendData(res,await fn(access(req,res),req,res.locals.input),status);});}
  app.post(root,guard,validateBody({correlationId:id}),run((verify,req,input)=>pdv.create(verify,input.correlationId),201));
  app.get(root+'/creation/:correlationId',guard,run((verify,req)=>pdv.read(verify,req.params.correlationId,{correlation:true})));
  app.get(root+'/:workspaceId',guard,run((verify,req)=>pdv.read(verify,req.params.workspaceId)));
  app.get(root+'/:workspaceId/operations/:operationId',guard,run((verify,req)=>pdv.read(verify,req.params.workspaceId,{operationId:req.params.operationId})));
  app.post(root+'/:workspaceId/commands',guard,validateBody({operationId:id,expectedRevision:revision,action:v=>typeof v==='string'&&v.length<=32,input:v=>v!==null&&typeof v==='object'&&!Array.isArray(v)}),run((verify,req,input)=>pdv.command(verify,req.params.workspaceId,input)));
  mountOrders(app,{auth,connections,guard,handle,readToken,pdv});
  // EN: Explicit logout clears volatile state; expired/revoked sessions fail closed and are swept.
  // PT: Saída explícita limpa estado volátil; sessões expiradas/revogadas são bloqueadas e expurgadas.
  return token=>{const key=tokenKey(token);if(key)pdv.purgeSession(key);};
}
