/* ERP COMPANY — FOODMANAGER
 * @file src/cash/model.js
 * @module Cash
 * @layer Domain
 * @description EN: Cash state and safe projection / PT: Estado do Caixa e projeção segura
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Cash state and safe projection / Estado do Caixa e projeção segura
 */
import { HttpProblem } from '../core/http/problem.js';
import { randomUUID } from 'node:crypto';

export const initialCash = () => ({revision:0,status:'closed',shift:null,pending:null,previousPending:false});
export const validRevision = v => Number.isSafeInteger(v) && v >= 0;
const id = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const name = v => typeof v === 'string' && v.length > 0 && v.length <= 128;
const at = v => Number.isSafeInteger(v) && v >= 0;
export function dateAt(zone, instant) {
  try {
    if (!at(instant)) throw new Error();
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(instant).map(p=>[p.type,p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch { throw new HttpProblem(503); }
}
export function timeAt(zone, instant) {
  try { return new Intl.DateTimeFormat('pt-BR',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(instant); }
  catch { throw new HttpProblem(503); }
}
// EN: Reject malformed persisted snapshots. PT: Recusar snapshots persistidos inválidos.
export function validateState(s) {
  if (!s || !validRevision(s.revision) || !['closed','open','checking'].includes(s.status) || typeof s.previousPending !== 'boolean' ||
      (s.status==='closed' ? s.shift!==null : !s.shift || !id(s.shift.id) || !id(s.shift.actor) || !name(s.shift.openedBy) || !at(s.shift.openedAt) || !name(s.shift.zone) || s.shift.date!==dateAt(s.shift.zone,s.shift.openedAt) || !(s.shift.requestId===null||id(s.shift.requestId))) ||
      (s.pending!==null && (s.status!=='closed'||!id(s.pending.id)||!id(s.pending.actor)||!name(s.pending.by)||!at(s.pending.at)||!name(s.pending.zone)))) throw new HttpProblem(503);
  return s;
}
export function cashRights(ctx) {
  return {open:ctx.allow('cash.open')===true,request:ctx.requestOpen===true,detail:ctx.allow('cash.read')===true};
}
export function transition(state, action, revision, ctx, zone, instant, makeId=randomUUID) {
  validateState(state);
  const rights=cashRights(ctx);
  if (!['open','request'].includes(action)||!validRevision(revision)) throw new HttpProblem(422);
  if (!rights[action]) throw new HttpProblem(403);
  if (revision!==state.revision||state.status!=='closed'||(action==='request'&&state.pending)) throw new HttpProblem(409);
  if (!id(ctx.actor)||!name(ctx.operator)||!at(instant)) throw new HttpProblem(503);
  const date=dateAt(zone,instant), next={...state,revision:state.revision+1};
  if(action==='request') next.pending={id:makeId(),actor:ctx.actor,by:ctx.operator,at:instant,zone};
  else {next.status='open';next.shift={id:makeId(),actor:ctx.actor,openedBy:ctx.operator,openedAt:instant,date,zone,requestId:state.pending?.id??null};next.pending=null;}
  return validateState(next);
}
// EN: Financial data is absent until actual orders and payments exist. PT: Sem dados financeiros até pedidos e pagamentos reais.
export function projectCash(state,ctx,zone,instant,unitLabel) {
  validateState(state);
  const rights=cashRights(ctx), detail=rights.detail&&state.shift;
  return {revision:state.revision,status:state.status,unit:unitLabel,operator:ctx.operator,
    serverDate:dateAt(zone,instant),serverTime:timeAt(zone,instant),previousPending:rights.detail&&state.previousPending,
    rights:{open:rights.open&&state.status==='closed',request:rights.request&&state.status==='closed'&&!state.pending,detail:rights.detail},
    detail:detail?{id:detail.id,openedBy:detail.openedBy,date:detail.date,time:timeAt(detail.zone,detail.openedAt)}:null,
    pending:rights.detail&&state.pending?{by:state.pending.by,time:timeAt(state.pending.zone,state.pending.at)}:null,
    total:null,payment:null};
}
