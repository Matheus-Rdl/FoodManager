/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueModel.js
 * @module Printing
 * @layer Domain
 * @description EN: Durable event snapshot and per-copy identity / PT: Snapshot durável e identidade por via
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP — stage 39, synthetic only
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Durable print intents / Intenções duráveis de impressão
 */
import {createHash} from 'node:crypto';
export const queueHash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export const queueScope=ctx=>({company:ctx.company,unit:ctx.unit,labUnit:ctx.labUnit});
export const queueEnabled=ctx=>ctx?.company==='alpha'&&typeof ctx.unit==='string'&&ctx.labUnit===ctx.unit&&/^lab_[a-f0-9]{24}$/.test(ctx.unit);
export const viasFor=event=>event==='original'?['kitchen','customer']:['change','cancel'].includes(event)?['kitchen']:[];
const snapshotLines=lines=>lines.map(l=>({id:l.id,productId:l.productId,code:l.code,name:l.name,productKind:l.productKind,qty:l.qty,baseCents:l.baseCents,extras:l.extras.map(e=>({id:e.id,name:e.name,qty:e.qty,priceCents:e.priceCents})),removal:l.removal??'',note:l.note??'',lineCents:l.lineCents}));
const snapshot=row=>({mode:row.mode,customerName:row.customerName??'',note:row.note??'',lines:snapshotLines(row.lines),totalCents:row.totalCents,discountCents:row.discountCents??0});
// EN: Snapshot only at the committing event; never recreate old intents from current lines.
// PT: Snapshot somente no evento gravado; nunca reconstruir intenções antigas dos itens atuais.
export function capturePrintEvent(row,{event,revision,at,actor,reason='',previous=null}){
  if(!viasFor(event).length||!Number.isSafeInteger(revision)||revision<0||!Number.isFinite(at))throw new Error('Invalid print event');
  return {id:JSON.stringify([event,revision]),format:1,event,revision,at,actor,reason,snapshot:snapshot(row),before:previous?snapshot(previous):null};
}
export function makePrintJobs(row,intent){
  if(intent.format!==1||intent.id!==JSON.stringify([intent.event,intent.revision])||!viasFor(intent.event).length||!queueEnabled(row)||!Number.isSafeInteger(row.number)||row.number<1)throw new Error('Invalid persisted print intent');
  return viasFor(intent.event).map((via,viaOrder)=>{
    const payload={...structuredClone(intent),orderId:row.id,number:row.number,date:row.date,shift:row.shift};
    // EN: Full event stays server-side for future explicit customer copies. PT: Evento integral permanece no servidor para futura via manual.
    const _id=JSON.stringify([row.company,row.unit,row.labUnit,row.id,intent.event,intent.revision,via]);
    return {_id,...queueScope(row),orderId:row.id,event:intent.event,eventRevision:intent.revision,via,viaOrder,createdAt:intent.at,hash:queueHash(payload),payload,state:'pending',attempts:0,history:[{state:'pending',at:intent.at,actor:intent.actor}]};
  });
}
const operational=s=>s&&({mode:s.mode,customerName:s.customerName,note:s.note,lines:s.lines.map(({id,productId,code,name,productKind,qty,extras,removal,note})=>({id,productId,code,name,productKind,qty,extras:extras.map(({id,name,qty})=>({id,name,qty})),removal,note}))});
// EN: Even internal station projection is via-specific; do not expose financial data to kitchen.
// PT: Até a projeção interna é por via; não expor valores à cozinha.
export function stationJob(job){
  const p=structuredClone(job.payload);
  if(job.via==='kitchen'){p.snapshot=operational(p.snapshot);p.before=operational(p.before);}
  else {for(const s of [p.snapshot,p.before].filter(Boolean))for(const l of s.lines){delete l.code;}}
  return {id:job._id,via:job.via,event:job.event,revision:job.eventRevision,state:job.state,token:job.token,leaseUntil:job.leaseUntil,payload:p};
}
