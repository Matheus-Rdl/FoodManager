/* ERP COMPANY — FOODMANAGER
 * @file src/orders/service.js
 * @module Orders
 * @layer Application
 * @description EN: Order confirmation and operational transitions / PT: Confirmação e transições operacionais
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Server clock for order monitoring / Relógio do servidor para acompanhamento
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Order confirmation and operational transitions / Confirmação e transições operacionais
 */
import {id,revision,assertMode} from '../pdv/model.js';
import {check,enabled,openCash,sameCash,confirmationShape,confirmationHash,commandShape,commandHash,makeOrder,nextState,view} from './model.js';
import {source} from './repository.js';
import {scopeKey} from '../pdv/workspaceStore.js';
export function createOrderService({readCash,storeFor,pdv,now=Date.now}){
  async function access(verify){const initial=await verify();check(enabled(initial),403);
    const current=async()=>{const ctx=await verify();check(enabled(ctx)&&scopeKey(ctx)===scopeKey(initial)&&ctx.rights===initial.rights,403);return ctx;};
    return {ctx:initial,current,store:storeFor(initial)};
  }
  function own(row,ctx){check(row&&row.actor===ctx.actor,404);assertMode(ctx,row.mode);return row;}
  function match(row,ctx,body){own(row,ctx);check(row.id===body.draftId&&row.confirmation.operationId===body.operationId&&row.confirmation.hash===confirmationHash(body),409);return view(row,ctx);}
  async function confirm(verify,body){
    check(confirmationShape(body));const {ctx,current,store}=await access(verify);
    const prior=await store.get(body.draftId)??await store.byOperation(ctx.actor,body.operationId);
    if(prior){const order=match(prior,await current(),body);await pdv.consumeConfirmed(current,body.workspaceId,body.draftId);return {order};}
    return pdv.confirmDraft(current,body,async(draft,cash,recheck)=>{
      const fresh=await current(),row=makeOrder(fresh,cash,draft,body,now());
      const event=await fresh.trail.stage(row,'order.confirmed',{actor:fresh.actor,deviceId:fresh.deviceId,target:row.id,historyIndex:0},true);
      const saved=await store.insert(row,recheck);
      const order=match(saved,await current(),body);
      if(saved.auditPending?.some(a=>a._id===event._id))await fresh.trail.publish(source,saved,event);
      return {order};
    });
  }
  async function receipt(verify,draftId){check(id(draftId));const {current,store}=await access(verify);const row=await store.get(draftId);return view(own(row,await current()),await current());}
  async function list(verify,after){check(revision(after));const {ctx,current,store}=await access(verify);check(ctx.allow('order.current'),403);const cash=await readCash(ctx);check(openCash(cash),409);
    const rows=await store.list(cash.shift.id,after,51),fresh=await current();check(fresh.allow('order.current'),403);check(sameCash(cash,await readCash(fresh)),409);await current();
    const page=rows.slice(0,50);return {shift:cash.shift.id,date:cash.shift.date,serverNow:now(),orders:page.map(row=>view(row,fresh)),next:rows.length>50?page.at(-1).number:null};
  }
  async function detail(verify,orderId){
    check(id(orderId));const {ctx,current,store}=await access(verify);check(ctx.allow('order.current'),403);
    const cash=await readCash(ctx),row=await store.get(orderId);check(openCash(cash),409);check(row&&row.shift===cash.shift.id,404);
    const fresh=await current();check(fresh.allow('order.current'),403);check(sameCash(cash,await readCash(fresh)),409);return view(row,await current());
  }
  async function command(verify,orderId,body){
    check(id(orderId)&&commandShape(body));const {ctx,current,store}=await access(verify);check(ctx.allow('order.current'),403);
    const row=await store.get(orderId);check(row,404);assertMode(ctx,row.mode);check(ctx.allow(body.action==='complete'?'order.complete':'order.ready'),403);
    const hash=commandHash(body),prior=row.receipts.find(r=>r.operationId===body.operationId);
    if(prior){check(prior.actor===ctx.actor&&prior.hash===hash,409);return {order:view(row,await current()),appliedRevision:prior.revision};}
    const cash=await readCash(ctx);check(openCash(cash)&&cash.shift.id===row.shift&&row.revision===body.expectedRevision,409);
    const state=nextState(row,body.action,ctx),at=now(),revision=row.revision+1,history={action:body.action,at,actor:ctx.actor,deviceId:ctx.deviceId,revision,from:row.state,to:state};
    const staged={};const event=await ctx.trail.stage(staged,'order.stateChanged',{actor:ctx.actor,deviceId:ctx.deviceId,target:row.id,historyIndex:revision},true);
    const recheck=async()=>{const fresh=await current();check(sameCash(cash,await readCash(fresh)),409);nextState(row,body.action,await current());};
    const updated=await store.change(row,{state,at,history,receipt:{operationId:body.operationId,actor:ctx.actor,hash,revision},audit:event},recheck);
    await ctx.trail.publish(source,row,event);return {order:view(updated,await current()),appliedRevision:revision};
  }
  return {confirm,receipt,list,detail,command};
}
