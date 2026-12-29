/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueModel.js
 * @module Printing
 * @layer Domain
 * @description EN: Durable event snapshot and per-copy identity / PT: Snapshot durável e identidade por via
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope MVP — stage 39, synthetic only
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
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

// EN: Manual jobs are distinct and opt-in simulated only; preserve the original event snapshot.
// PT: Tarefas manuais distintas e apenas em simulação autorizada; preservar snapshot do evento original.
export const automaticId=(row,event,rev,via)=>JSON.stringify([row.company,row.unit,row.labUnit,row.id,event,rev,via]);
export const manualId=(row,operationId,via)=>JSON.stringify([row.company,row.unit,row.labUnit,row.id,'manual',operationId,via]);
export function makeManualJob(row,request,item,source){
  const fail=()=>{throw Error('Referência manual inválida.');};
  if(!queueEnabled(row)||!request||!item||!source||!['original','change','cancel'].includes(request.event)||!['kitchen','customer'].includes(item.via)||!['firstManual','reprint','recovery'].includes(item.kind)||!Number.isSafeInteger(request.eventRevision)||request.eventRevision<0||!Number.isSafeInteger(request.at)||!/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(request.operationId)||typeof request.reason!=='string'||!request.reason.trim()||request.reason.length>250||/\p{Cc}/u.test(request.reason))fail();
  const sourceVia=request.event!=='original'&&item.via==='customer'?'kitchen':item.via;
  const p=source.payload;
  if(item.kind==='firstManual'&&(item.via!=='customer'||request.event==='original')||source._id!==automaticId(row,request.event,request.eventRevision,sourceVia)||source._id!==item.sourceId||source.hash!==item.sourceHash||source.company!==row.company||source.unit!==row.unit||source.labUnit!==row.labUnit||source.orderId!==row.id||source.event!==request.event||source.eventRevision!==request.eventRevision||source.via!==sourceVia||p?.format!==1||p.id!==JSON.stringify([request.event,request.eventRevision])||p.event!==request.event||p.revision!==request.eventRevision||p.orderId!==row.id||p.number!==row.number||p.date!==row.date||p.shift!==row.shift||queueHash(p)!==source.hash||item.kind==='reprint'&&sourceVia===item.via&&source.state!=='accepted'&&!resolvedAttempt(source))fail();
  const payload={...structuredClone(p),manual:{operationId:request.operationId,kind:item.kind,reason:request.reason,requestedAt:request.at}};
  return {_id:manualId(row,request.operationId,item.via),...queueScope(row),orderId:row.id,event:'manual',eventRevision:request.eventRevision,operationId:request.operationId,via:item.via,viaOrder:item.via==='kitchen'?0:1,createdAt:request.at,hash:queueHash(payload),payload,state:'pending',attempts:0,history:[{state:'pending',at:request.at,actor:request.actor}]};
}

// EN: Resolution is distinct from transport result; never rewrite acceptance or uncertainty.
// PT: Conferência distinta do resultado do transporte; nunca reescrever aceite ou incerteza.
export function resolvedAttempt(job){const r=job?.resolution;return ['failed','uncertain'].includes(job?.state)&&r?.targetState===job.state&&['found','missing'].includes(r.decision)&&typeof r.operationId==='string'&&/^([a-f0-9]{8}-)([a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(r.operationId)&&typeof r.actor==='string'&&r.actor.length>0&&Number.isSafeInteger(r.at)&&r.at>=0;}
export const foundAttempt=job=>resolvedAttempt(job)&&job.resolution.decision==='found';
export function recoveryTarget(row,request,item,source,target){
  const r=request.recovery,fail=()=>{throw Error('Referência de recuperação inválida.');};
  if(!r||!['found','missing'].includes(r.decision)||!['failed','uncertain'].includes(r.targetState)||item.kind!==(r.decision==='missing'?'recovery':'conference')||r.targetOperationId!==null&&typeof r.targetOperationId!=='string'||!target||target._id!==r.targetId||target.hash!==r.targetHash||queueHash(target.payload)!==r.targetHash||target.state!==r.targetState||target.company!==row.company||target.unit!==row.unit||target.labUnit!==row.labUnit||target.orderId!==row.id||target.via!==item.via||target.eventRevision!==request.eventRevision||target.token!=null||target.station!=null||target.leaseUntil!=null)fail();
  if(r.targetOperationId===null){if(target._id!==automaticId(row,request.event,request.eventRevision,item.via)||target._id!==source._id)fail();}
  else {const prior=row.manualPrintRequests?.find(x=>x.operationId===r.targetOperationId),previous=prior?.items.find(i=>i.via===item.via);if(!prior||!previous||previous.kind==='conference'||prior.event!==request.event||prior.eventRevision!==request.eventRevision||target.event!=='manual'||target.operationId!==prior.operationId||makeManualJob(row,prior,previous,source).hash!==target.hash||target._id!==manualId(row,prior.operationId,item.via))fail();}
  const resolution={operationId:request.operationId,decision:r.decision,targetState:r.targetState,actor:request.actor,at:request.at};
  if(target.resolution&&queueHash(target.resolution)!==queueHash(resolution))fail();
  return resolution;
}
