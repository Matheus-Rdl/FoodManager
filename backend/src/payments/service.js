/* ERP COMPANY — FOODMANAGER
 * @file src/payments/service.js
 * @module Payments
 * @layer Application
 * @description EN: Scoped financial operations / PT: Operações financeiras por escopo
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Atomic financial operations / Operações financeiras atômicas
 */
import {id,assertMode} from '../pdv/model.js';
import {scopeKey} from '../pdv/workspaceStore.js';
import {check,enabled,openCash,sameCash,digest,view} from '../orders/model.js';
import {source} from '../orders/repository.js';
import {shape,financial,allowed,transition} from './model.js';
const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export function createPaymentService({readCash,readConfig,readMenu,storeFor,now=Date.now}){
  async function access(verify){const initial=await verify();check(enabled(initial)&&initial.allow('order.current')&&initial.allow('order.financial')&&initial.allow('payment.view'),403);
    const current=async()=>{const c=await verify();check(enabled(c)&&scopeKey(c)===scopeKey(initial)&&c.rights===initial.rights&&c.allow('order.current')&&c.allow('order.financial')&&c.allow('payment.view'),403);return c;};
    return {ctx:initial,current,store:storeFor(initial)};
  }
  async function load(verify,orderId){check(id(orderId));const a=await access(verify);const cash=await readCash(a.ctx);check(openCash(cash),409);const row=await a.store.get(orderId);check(row&&row.shift===cash.shift.id,404);assertMode(a.ctx,row.mode);return {...a,cash,row};}
  async function verifyCash(a){const c=await a.current();check(sameCash(a.cash,await readCash(c)),409);return a.current();}
  function projection(row,ctx){const data=financial(row);return {...view(row,ctx),...data,ledger:row.ledger??[],ownOperations:row.receipts.filter(r=>r.actor===ctx.actor&&Array.isArray(r.required)).map(r=>({operationId:r.operationId,revision:r.revision})),financialCapabilities:{pix:ctx.allow('payment.pix')===true,mixed:ctx.allow('payment.mixed')===true,fixed:ctx.allow('order.discountFixed')===true,percent:ctx.allow('order.discount')===true,courtesy:ctx.allow('order.courtesy')===true},financialHistory:row.history.filter(h=>h.action.startsWith('finance.')),financialRights:Object.fromEntries(['receive','correct','refund','discount','cancel','edit'].map(k=>[k,allowed(row,ctx,k)&&(row.state!=='cancelled'||k==='refund')&&(k!=='receive'||data.balanceCents>0)&&(k!=='refund'||data.balanceCents<0)&&(k!=='correct'||data.receipts.some(r=>r.refundedCents===0))]))};}
  async function detail(verify,orderId){const a=await load(verify,orderId);return projection(a.row,await verifyCash(a));}
  async function options(verify,orderId){const a=await load(verify,orderId);check(a.ctx.allow('payment.receive')||a.ctx.allow('payment.correct'),403);const config=await readConfig(a.ctx);await verifyCash(a);return {methods:config.methods.filter(m=>m.active&&m.channels.includes(a.row.mode)).map(({id,name,method,position})=>({id,name,method,position})).sort((x,y)=>x.position-y.position),terminals:config.terminals.filter(t=>t.active&&t.uses.includes(a.row.mode==='delivery'?'delivery':'counter')).map(({id,code,name,accepted})=>({id,code,name,accepted}))};}
  async function command(verify,orderId,body){check(shape(body));const a=await load(verify,orderId);const {row,ctx,store}=a;
    const hash=digest(['finance',canonical(body)]),prior=row.receipts.find(r=>r.operationId===body.operationId);
    if(prior){check(prior.actor===ctx.actor&&prior.hash===hash,409);check(Array.isArray(prior.required)&&prior.required.every(k=>ctx.allow(k)),403);return {order:projection(row,await verifyCash(a)),appliedRevision:prior.revision};}
    check(allowed(row,ctx,body.action),403);
    check(row.confirmation.operationId!==body.operationId&&row.revision===body.expectedRevision,409);
    const needsConfig=['receive','correct'].includes(body.action),needsMenu=body.action==='edit';
    const config=needsConfig?await readConfig(ctx):null,menu=needsMenu?await readMenu(ctx,a.current):null;
    if(needsMenu&&Object.hasOwn(body.input,'expectedMenuRevision'))check(body.input.expectedMenuRevision===menu.revision,409);
    const at=now(),{next,change,required}=transition(row,body,ctx,config,menu,at),revision=row.revision+1;
    const staged={},event=await ctx.trail.stage(staged,'order.financialChanged',{actor:ctx.actor,deviceId:ctx.deviceId,target:row.id,historyIndex:revision},true);
    const recheck=async()=>{const fresh=await verifyCash(a);check(allowed(row,fresh,body.action)&&required.every(k=>fresh.allow(k)),403);assertMode(fresh,row.mode);
      if(needsConfig){const c=await readConfig(fresh);check(c.revisions[0]===config.revisions[0]&&c.revisions[1]===config.revisions[1],409);}
      if(needsMenu){const m=await readMenu(fresh,a.current);check(m.revision===menu.revision,409);}
      await verifyCash(a);
    };
    const updated=await store.changeFinancial(row,next,{at,history:change,receipt:{operationId:body.operationId,actor:ctx.actor,hash,revision,required},audit:event},recheck);
    await ctx.trail.publish(source,row,event);return {order:projection(updated,await a.current()),appliedRevision:revision};
  }
  // EN: Read-only candidate, never stage or write. PT: Candidata somente leitura, sem gravar ou auditar mutação.
  async function previewEdit(verify,orderId,body){check(shape(body)&&body.action==='edit');const a=await load(verify,orderId);check(a.row.revision===body.expectedRevision,409);const menu=await readMenu(a.ctx,a.current);const {next}=transition(a.row,body,a.ctx,null,menu,now());await verifyCash(a);const data=financial(next);return {revision:a.row.revision,menuRevision:menu.revision,subtotalCents:data.subtotalCents,totalCents:data.totalCents,balanceCents:data.balanceCents};}
  return {detail,options,command,previewEdit};
}
