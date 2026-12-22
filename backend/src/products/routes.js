/* ERP COMPANY — FOODMANAGER
 * @file src/products/routes.js
 * @module Products
 * @layer HTTP
 * @description EN: Authenticated product administration / PT: Administração autenticada de produtos
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Authenticated extra endpoints / Rotas autenticadas de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 */

import { HttpProblem } from '../core/http/problem.js';
import { validateBody, sendData } from '../core/http/contract.js';
import { object, validId, validRevision } from './model.js';
import { productsStore, extrasStore, menuStore } from './repository.js';

const root='/api/v1/products';
export function mountProducts(app,{auth,connections,guard,handle,readToken}) {
  // EN: Recheck session, device, scope and effective rights after reads and before writes.
  // PT: Revalidar sessão, dispositivo, escopo e direitos após leituras e antes de gravar.
  function access(req,res,required=[],either=[],operational=false) {
    let initial;
    return async()=>{
      const ctx=await (operational?auth.menuContext:auth.productsContext)(readToken(req,res),res.locals.device,required);
      if ((initial && ['company','unit','labUnit','actor','deviceId','rights'].some(k=>ctx[k]!==initial[k])) ||
        (either.length && !either.some(ctx.allow))) {
        await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId});
        throw new HttpProblem(403);
      }
      initial=ctx;
      return ctx;
    };
  }
  const input=validateBody({revision:validRevision,value:object});
  const menu=root+'/menu';
  app.get(menu,guard,handle(async(req,res)=>{
    const verify=access(req,res,[],[],true);
    sendData(res,await menuStore(connections,await verify()).view(verify));
  }));
  app.post(menu+'/:id/availability',guard,validateBody({revision:validRevision,kind:v=>['product','extra'].includes(v),availability:v=>['available','next','manual'].includes(v)}),handle(async(req,res)=>{
    const verify=access(req,res,[],[],true),ctx=await verify();
    if(!validId(req.params.id))throw new HttpProblem(422);
    sendData(res,await menuStore(connections,ctx).availability(req.params.id,res.locals.input,verify));
  }));
  const extra=root+'/extras';
  const extraAccess=(req,res,required=[])=>access(req,res,['product.extra.read',...required]);
  app.get(extra,guard,handle(async(req,res)=>{
    const verify=extraAccess(req,res);
    sendData(res,await extrasStore(connections,await verify()).view(verify));
  }));
  app.post(extra,guard,input,handle(async(req,res)=>{
    const verify=extraAccess(req,res,['product.extra.create','product.extra.initialPrice']);
    sendData(res,await extrasStore(connections,await verify()).create(res.locals.input,verify),201);
  }));
  app.patch(extra+'/:id',guard,input,handle(async(req,res)=>{
    const verify=access(req,res,['product.extra.read'],['product.extra.edit','product.extra.price']),ctx=await verify();
    if(!validId(req.params.id))throw new HttpProblem(422);
    sendData(res,await extrasStore(connections,ctx).edit(req.params.id,res.locals.input,verify));
  }));
  app.post(extra+'/:id/status',guard,validateBody({revision:validRevision,active:v=>typeof v==='boolean'}),handle(async(req,res)=>{
    const verify=extraAccess(req,res,[res.locals.input.active?'product.extra.enable':'product.extra.disable']),ctx=await verify();
    if(!validId(req.params.id))throw new HttpProblem(422);
    sendData(res,await extrasStore(connections,ctx).status(req.params.id,res.locals.input,verify));
  }));
  app.get(root,guard,handle(async(req,res)=>{
    const verify=access(req,res);
    sendData(res,await productsStore(connections,await verify()).view(verify));
  }));
  app.post(root,guard,input,handle(async(req,res)=>{
    const verify=access(req,res,['product.create','product.initialPrice']);
    sendData(res,await productsStore(connections,await verify()).create(res.locals.input,verify),201);
  }));
  app.patch(root+'/:id',guard,input,handle(async(req,res)=>{
    const verify=access(req,res,[],['product.edit','product.classify','product.price']);
    const ctx=await verify();
    if (!validId(req.params.id)) throw new HttpProblem(422);
    sendData(res,await productsStore(connections,ctx).edit(req.params.id,res.locals.input,verify));
  }));
  app.post(root+'/:id/status',guard,validateBody({revision:validRevision,active:v=>typeof v==='boolean'}),handle(async(req,res)=>{
    const verify=access(req,res,[res.locals.input.active?'product.enable':'product.disable']);
    const ctx=await verify();
    if (!validId(req.params.id)) throw new HttpProblem(422);
    sendData(res,await productsStore(connections,ctx).status(req.params.id,res.locals.input,verify));
  }));
  app.post(root+'/fillings',guard,validateBody({revision:validRevision,id:v=>v===null||validId(v),value:object}),handle(async(req,res)=>{
    const verify=access(req,res,['product.filling']);
    sendData(res,await productsStore(connections,await verify()).filling(res.locals.input,verify));
  }));
}
