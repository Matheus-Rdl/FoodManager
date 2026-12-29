/* ERP COMPANY — FOODMANAGER
 * @file src/orders/model.js
 * @module Orders
 * @layer Domain
 * @description EN: Persistent order invariants / PT: Invariantes de pedidos persistentes
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.6
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.6 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.5 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
 * @history 2026-12-27 | 0.1.4 | Matheus Rodrigues | FIX | Expose authorized cancellation action / Expor ação de cancelamento autorizada
 * @history 2026-12-27 | 0.1.3 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Preserve general note with compatible confirmation hash / Preservar observação geral com hash compatível
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Persistent order invariants / Invariantes de pedidos persistentes
 */
import {capturePrintEvent} from '../printing/queueModel.js';
import {createHash} from 'node:crypto';
import {HttpProblem} from '../core/http/problem.js';
import {id,revision,exact,assertMode} from '../pdv/model.js';
export const check=(ok,status=422)=>{if(!ok)throw new HttpProblem(status);};
export const text=(v,max=128)=>typeof v==='string'&&v.isWellFormed()&&v.length<=max&&!/\p{Cc}/u.test(v);
export const digest=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
export const scope=c=>({company:c.company,unit:c.unit,labUnit:c.labUnit??null});
export const key=(c,draftId)=>JSON.stringify([c.company,c.unit,c.labUnit??null,draftId]);
export const enabled=c=>c.company==='alpha'&&typeof c.labUnit==='string'&&c.labUnit===c.unit&&/^lab_[a-f0-9]{24}$/.test(c.labUnit);
export const openCash=c=>c?.status==='open'&&typeof c.shift?.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(c.shift.date)&&revision(c.revision);
export const sameCash=(a,b)=>openCash(a)&&openCash(b)&&a.shift.id===b.shift.id&&a.shift.date===b.shift.date&&a.revision===b.revision;
const confirmKeys=['workspaceId','draftId','expectedRevision','operationId','customerName'];
export const orderNote=v=>typeof v==='string'&&v.isWellFormed()&&v.length<=500&&!/\p{Cc}/u.test(v.replace(/\n/g,''));
export const confirmationShape=b=>(exact(b,confirmKeys)||exact(b,[...confirmKeys,'note'])&&orderNote(b.note))&&id(b.workspaceId)&&id(b.draftId)&&revision(b.expectedRevision)&&id(b.operationId)&&text(b.customerName);
export const commandShape=b=>exact(b,['operationId','expectedRevision','action'])&&id(b.operationId)&&revision(b.expectedRevision)&&['start','ready','complete'].includes(b.action);
export const confirmationHash=b=>digest([b.workspaceId,b.draftId,b.expectedRevision,b.operationId,b.customerName,...(b.note?[b.note]:[])]);
export const commandHash=b=>digest([b.expectedRevision,b.action]);
export function makeOrder(ctx,cash,draft,body,at){
  check(enabled(ctx),403);check(openCash(cash),409);check(confirmationShape(body));
  assertMode(ctx,draft.mode);check(draft.id===body.draftId&&draft.lines.length>0&&!draft.blocked,409);
  // EN: Delivery fee/address not implemented; never sell incomplete delivery. PT: Taxa/endereço pendentes; não confirmar delivery incompleto.
  check(draft.mode!=='delivery',409);
  const lines=draft.lines.map(({priceChanged,blocked,...line})=>structuredClone(line));
  const total=lines.reduce((sum,line)=>{check(Number.isSafeInteger(line.lineCents)&&line.lineCents>0,503);return sum+line.lineCents;},0);
  check(Number.isSafeInteger(total)&&total===draft.itemsSubtotalCents&&total>0,503);
  const row={...scope(ctx),_id:key(ctx,draft.id),id:draft.id,shift:cash.shift.id,date:cash.shift.date,createdAt:at,updatedAt:at,actor:ctx.actor,deviceId:ctx.deviceId,mode:draft.mode,customerName:body.customerName.trim(),note:body.note?.trim()??'',lines,totalCents:total,revision:0,state:'awaiting',payment:'unpaid',receivedCents:0,confirmation:{operationId:body.operationId,hash:confirmationHash(body)},history:[{action:'confirm',at,actor:ctx.actor,deviceId:ctx.deviceId,revision:0}],printIntent:[{id:draft.id+':kitchen:0',kind:'kitchen',state:'pendingIntegration'},{id:draft.id+':customer:0',kind:'customer',state:'pendingIntegration'}],receipts:[]};
  check(Buffer.byteLength(JSON.stringify(row))<=256*1024,409);
  row.printOutbox=[capturePrintEvent(row,{event:'original',revision:0,at,actor:ctx.actor})];
  check(Buffer.byteLength(JSON.stringify(row))<=4*1024*1024,409);return row;
}
export function nextState(row,action,ctx){
  check(enabled(ctx),403);check(ctx.allow('order.current'),403);assertMode(ctx,row.mode);
  check(ctx.allow(action==='complete'?'order.complete':'order.ready'),403);
  const next=action==='start'&&row.state==='awaiting'?'preparing':action==='ready'&&['awaiting','preparing'].includes(row.state)?'ready':action==='complete'&&row.state==='ready'&&row.mode!=='delivery'?'completed':null;
  check(next,409);return next;
}
// EN: A prior receipt determines the paid-cancellation right even after a refund. PT: Recebimento anterior determina o direito de cancelamento pago mesmo após devolução.
export const cancelRight=row=>(row.ledger??[]).some(e=>e.kind==='receive')?'order.cancelPaid':row.state==='awaiting'?'order.cancelAwaiting':row.state==='preparing'?'order.cancelPreparing':'order.cancelReady';
export function view(row,ctx){
  // EN: Financial fields are restricted independently of operational visibility. PT: Campos financeiros têm autorização independente.
  const financial=ctx.allow('order.financial')===true;
  const operational=ctx.allow('order.current')===true&&ctx.allow(({dineIn:'order.dineIn',takeaway:'order.takeaway',delivery:'order.delivery'})[row.mode])===true;
  const paymentAccess=financial&&operational&&ctx.allow('payment.view')===true;
  const time=action=>row.history.find(h=>h.action===action)?.at??null;
  const lines=row.lines.map(({id,productId,code,name,productKind,qty,extras,removal,note,baseCents,unitCents,lineCents})=>({id,productId,code,name,productKind,qty,extras:extras.map(({id,name,qty,priceCents})=>({id,name,qty,...(financial?{priceCents}:{})})),removal,note,...(financial?{baseCents,unitCents,lineCents}:{})}));
  return {id:row.id,number:row.number,date:row.date,shift:row.shift,mode:row.mode,customerName:row.customerName,note:row.note??'',createdAt:row.createdAt,updatedAt:row.updatedAt,startedAt:time('start'),readyAt:time('ready'),completedAt:time('complete'),state:row.state,revision:row.revision,payment:row.payment,active:!['completed','cancelled'].includes(row.state)||row.payment!=='paid',lines,...(financial?{totalCents:row.totalCents,receivedCents:row.receivedCents,discountCents:row.discountCents??0}:{}),paymentAccess,printingAccess:operational&&enabled(ctx)&&(ctx.allow('order.reprint')===true||ctx.allow('order.printRecover')===true),financialCancel:paymentAccess&&row.state!=='cancelled'&&ctx.allow(cancelRight(row))===true,financialEdit:paymentAccess&&row.state!=='cancelled'&&ctx.allow('order.edit')&&(!['ready','completed'].includes(row.state)||ctx.allow('order.editExceptional')),rights:{start:operational&&ctx.allow('order.ready')&&row.state==='awaiting',ready:operational&&ctx.allow('order.ready')&&['awaiting','preparing'].includes(row.state),complete:operational&&ctx.allow('order.complete')&&row.state==='ready'&&row.mode!=='delivery'}};
}
