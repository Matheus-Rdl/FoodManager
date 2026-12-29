/* ERP COMPANY — FOODMANAGER
 * @file src/printing/manualService.js
 * @module Printing
 * @layer Application
 * @description EN: Durable authorized manual print intents / PT: Intenções manuais duráveis autorizadas
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP — synthetic current shift only; simulated dispatch
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | FEAT | Manual print requests / Solicitações manuais de impressão
 */
import {id,revision,exact,assertMode} from '../pdv/model.js';
import {scopeKey} from '../pdv/workspaceStore.js';
import {check,openCash,text} from '../orders/model.js';
import {source} from '../orders/repository.js';
import {queueEnabled,queueHash,viasFor,manualId,makeManualJob} from './queueModel.js';
const events=['original','change','cancel'],vias=['kitchen','customer'];
export const manualRules={operationId:id,expectedRevision:revision,event:v=>events.includes(v),eventRevision:revision,vias:v=>Array.isArray(v)&&v.length>=1&&v.length<=2&&v.every(x=>vias.includes(x))&&new Set(v).size===v.length,reason:v=>text(v,250)&&v.trim().length>0};
const identity=(row,event,rev,via)=>JSON.stringify([row.company,row.unit,row.labUnit,row.id,event,rev,via]);
const sameEvent=(a,b)=>a.event===b.event&&a.eventRevision===b.eventRevision;
const publicJob=j=>({event:j.event,eventRevision:j.eventRevision,via:j.via,state:j.state,attempts:j.attempts,createdAt:j.createdAt});
const publicIntent=(r,allowed,rows=[])=>({operationId:r.operationId,event:r.event,eventRevision:r.eventRevision,at:r.at,actor:r.actor,reason:r.reason,items:r.items.filter(i=>allowed(i.via)).map(({via,kind,state})=>({via,kind,state:rows.find(j=>j.event==='manual'&&j.operationId===r.operationId&&j.via===via)?.state??state}))});
// EN: References are immutable, scoped and hash-checked; no client payload or current catalog reconstruction.
// PT: Referências imutáveis, delimitadas e verificadas por hash; sem payload cliente ou reconstrução pelo cardápio atual.
function sourceJob(row,job,event,rev,via){
  check(job&&job._id===identity(row,event,rev,via)&&job.company===row.company&&job.unit===row.unit&&job.labUnit===row.labUnit&&job.orderId===row.id&&job.event===event&&job.eventRevision===rev&&job.via===via,409);
  const p=job.payload;check(p?.format===1&&p.event===event&&p.revision===rev&&p.id===JSON.stringify([event,rev])&&p.orderId===row.id&&p.number===row.number&&p.shift===row.shift&&p.date===row.date&&p.snapshot?.mode===row.mode&&queueHash(p)===job.hash,409);
  return job;
}
export function createManualPrintService({storeFor,jobsFor,readCash,now=Date.now}){
  async function access(verify,orderId,write=false){
    check(id(orderId));const ctx=await verify();const allowed=c=>c.allow('order.current')===true&&(write?c.allow('order.reprint')===true:c.allow('order.reprint')===true||c.allow('order.printRecover')===true);
    check(queueEnabled(ctx)&&allowed(ctx),403);const store=storeFor(ctx),row=await store.get(orderId);check(row,404);assertMode(ctx,row.mode);
    const current=async()=>{const c=await verify();check(queueEnabled(c)&&scopeKey(c)===scopeKey(ctx)&&c.rights===ctx.rights&&allowed(c),403);assertMode(c,row.mode);const cash=await readCash(c);check(openCash(cash)&&cash.shift.id===row.shift,404);return c;};
    await current();return {ctx,row,current,store,jobs:jobsFor(ctx)};
  }
  async function list(verify,orderId){
    const {row,current,jobs}=await access(verify,orderId);const rows=await jobs.forOrder(orderId),c=await current();const allowed=via=>via==='kitchen'||c.allow('order.financial')===true;
    return {orderId,orderRevision:row.revision,canRequest:c.allow('order.reprint')===true,canRecover:false,canCustomer:c.allow('order.financial')===true,automatic:rows.filter(j=>j.event!=='manual'&&allowed(j.via)).map(publicJob),outbox:(row.printOutbox??[]).map(i=>({event:i.event,eventRevision:i.revision,vias:viasFor(i.event).filter(allowed)})),manual:(row.manualPrintRequests??[]).map(r=>{const item=publicIntent(r,allowed,rows);if(!c.allow('order.financial'))delete item.reason;return item;}).filter(r=>r.items.length)};
  }
  async function request(verify,orderId,body){
    check(exact(body,Object.keys(manualRules))&&Object.entries(manualRules).every(([k,v])=>v(body[k])));
    const {ctx,row,current,store,jobs}=await access(verify,orderId,true);
    const selected=vias.filter(v=>body.vias.includes(v)),reason=body.reason.trim(),hash=queueHash([body.expectedRevision,body.event,body.eventRevision,selected,reason]);
    const guard=async()=>{const c=await current();check(!selected.includes('customer')||c.allow('order.financial')===true,403);return c;};
    await guard();const previous=row.manualPrintRequests??[],prior=previous.find(r=>r.operationId===body.operationId);
    const result=r=>publicIntent(r,()=>true);
    if(prior){check(prior.actor===ctx.actor&&prior.hash===hash,409);await guard();return result(prior);}
    check(row.revision===body.expectedRevision&&body.eventRevision<=row.revision&&previous.length<100,409);
    // EN: Wait for automatic reconciliation; absence of a job alone never proves a missing copy.
    // PT: Aguardar conciliação automática; ausência de tarefa não comprova via ausente.
    check(!(row.printOutbox??[]).some(i=>i.event===body.event&&i.revision===body.eventRevision),409);
    const items=[];
    for(const via of selected){
      const last=previous.filter(r=>sameEvent(r,body)&&r.items.some(i=>i.via===via)).at(-1);
      const existing=await jobs.get(identity(row,body.event,body.eventRevision,via));let src,kind;
      if(existing){src=sourceJob(row,existing,body.event,body.eventRevision,via);check(src.state==='accepted',409);kind='reprint';}
      else {check(via==='customer'&&['change','cancel'].includes(body.event),409);src=sourceJob(row,await jobs.get(identity(row,body.event,body.eventRevision,'kitchen')),body.event,body.eventRevision,'kitchen');kind='firstManual';}
      if(last){const item=last.items.find(i=>i.via===via),job=await jobs.get(manualId(row,last.operationId,via));const planned=makeManualJob(row,last,item,src);check(job?.state==='accepted'&&job._id===planned._id&&job.hash===planned.hash&&queueHash(job.payload)===planned.hash&&job.operationId===last.operationId&&job.via===via&&job.company===row.company&&job.unit===row.unit&&job.labUnit===row.labUnit,409);kind='reprint';}
      items.push({via,kind,state:'pendingIntegration',sourceId:src._id,sourceHash:src.hash});
    }
    const at=now();check(Number.isSafeInteger(at),503);
    const intent={operationId:body.operationId,hash,event:body.event,eventRevision:body.eventRevision,at,actor:ctx.actor,deviceId:ctx.deviceId,reason,items};
    const audit=await ctx.trail.stage({},'order.printRequested',{actor:ctx.actor,deviceId:ctx.deviceId,target:row.id,historyIndex:previous.length},true);
    await store.appendManualPrint(row,intent,audit,guard);
    await ctx.trail.publish(source,row,audit);await guard();return result(intent);
  }
  return {list,request};
}
