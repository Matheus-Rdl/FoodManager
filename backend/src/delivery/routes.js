/* ERP COMPANY — FOODMANAGER
 * @file src/delivery/routes.js
 * @module Delivery
 * @layer HTTP
 * @description EN: Authenticated administrative API / PT: API administrativa autenticada
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Delivery administration endpoints / Endpoints administrativos do Delivery
 */
import {HttpProblem} from '../core/http/problem.js';
import {sendData,validateBody} from '../core/http/contract.js';
import {actions,rightsOf,validId,revision,regionValue,minimumValue,regionChange,minimumChange} from './model.js';
import {deliveryStore} from './repository.js';
const root='/api/v1/delivery/regions';
export function mountDelivery(app,{connections,auth,guard,handle,readToken}){
  function access(req,res){
    let original;
    return async(required=[])=>{
      const ctx=await auth.deliveryContext(readToken(req,res),res.locals.device,[actions.read,...required]);
      if(original&&['company','unit','labUnit','actor','deviceId','rights'].some(k=>ctx[k]!==original[k]))throw new HttpProblem(403);
      original=ctx;return ctx;
    };
  }
  async function view(ctx,verify){
    const [r,m]=await Promise.all([deliveryStore(connections,ctx,'regions').load(),deliveryStore(connections,ctx,'minimum').load()]);
    const rights=rightsOf(await verify());
    // EN: Read-only operators see rates, not administrative actor history. PT: Consulta não expõe histórico de responsáveis.
    return {regionRevision:r.revision,minimumRevision:m.revision,regions:r.regions,minimum:m.minimum,rights,
      history:[...(rights.edit||rights.create||rights.fee||rights.status?r.history:[]),...(rights.minimum?m.history:[])].sort((a,b)=>b.at-a.at).slice(0,100)};
  }
  app.get(root,guard,handle(async(req,res)=>{const verify=access(req,res);sendData(res,await view(await verify(),verify))}));
  app.post(root,guard,validateBody({id:v=>v===null||validId(v),revision,value:regionValue,confirmDuplicate:v=>typeof v==='boolean',confirmFee:v=>typeof v==='boolean'}),handle(async(req,res)=>{
    const verify=access(req,res),ctx=await verify(),store=deliveryStore(connections,ctx,'regions'),current=await store.load();
    let change;try{change=regionChange(current,res.locals.input,ctx)}catch(e){if(e.status===403)await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId});throw e}
    if(change)await store.append(current.revision+1,change,verify);
    sendData(res,await view(ctx,verify));
  }));
  app.post(root+'/minimum',guard,validateBody({revision,value:minimumValue}),handle(async(req,res)=>{
    const verify=access(req,res),ctx=await verify([actions.minimum]),store=deliveryStore(connections,ctx,'minimum'),current=await store.load();
    const change=minimumChange(current,res.locals.input,ctx);
    if(change)await store.append(current.revision+1,change,verify);
    sendData(res,await view(ctx,verify));
  }));
}
