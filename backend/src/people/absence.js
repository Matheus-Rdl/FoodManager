/* ERP COMPANY — FOODMANAGER
 * @file src/people/absence.js
 * @module People
 * @layer Application
 * @description EN: Professional absence persistence policy / PT: Política de persistência de ausências
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence policy / Política de ausências
 */
import { HttpProblem } from '../core/http/problem.js';
import { newLifecycle, returnDue, transitionLifecycle } from './lifecycle.js';
import { rights } from './model.js';

// EN: Read legacy assignments without rewriting history. PT: Ler vínculos legados sem reescrever histórico.
export function stateOf(record) {
  if (!record) return null;
  const state = Object.hasOwn(record,'lifecycle') ? record.lifecycle : newLifecycle(record.id,record.start);
  if (!state || state.start!==record.start) throw new HttpProblem(503);
  returnDue(state,'2000-01-01'); // Validate stored shape independently of current time.
  return state;
}
export function civilDate(zone, now=Date.now()) {
  try {
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  } catch { throw new HttpProblem(503); }
}
export function canChangeAbsence(ctx) {
  const a=rights(ctx);
  return a.read && a.link && a.edit;
}
export function absenceProjection(state,today,editable,capabilities={}) {
  if (!state) return null;
  // EN: Account operations require explicit server capabilities.
  // PT: Operações de conta exigem capacidades explícitas do servidor.
  const absent=['vacation','leave'].includes(state.status);
  return {contract:1,status:state.status,start:state.start,today,
    absence:state.absence ? {...state.absence} : null,
    termination:state.termination ? {date:state.termination.date} : null,
    returnDue:returnDue(state,today),suspendAccessAvailable:capabilities.suspend===true,
    ...(capabilities.terminationBlock ? {terminationBlock:capabilities.terminationBlock} : {}),
    actions:{startAbsence:editable && state.status==='active' && state.start<=today,changeExpectedReturn:editable && absent,
      returnFromAbsence:editable && absent,terminate:editable && state.status!=='terminated' && capabilities.terminate===true,rehire:editable && state.status==='terminated' && capabilities.rehire===true}};
}
export function absenceEvent(record,command,today,ctx,{suspend=false}={}) {
  if (!canChangeAbsence(ctx)) throw new HttpProblem(403);
  if (!record) throw new HttpProblem(409);
  const before=stateOf(record);
  const projected=absenceProjection(before,today,true);
  if (!['startAbsence','changeExpectedReturn','returnFromAbsence'].includes(command?.type) ||
      projected.actions[command.type]!==true) throw new HttpProblem(409);
  // EN: The application must coordinate requested access effects; reject forged commands.
  // PT: A aplicação deve coordenar efeitos de acesso solicitados; recusar comandos forjados.
  if (command.type==='startAbsence' && command.suspendAccess!==false && !(command.suspendAccess===true && suspend)) throw new HttpProblem(409);
  const result=transitionLifecycle(before,command,today);
  if (result.accessIntent!=='none' && result.accessIntent!=='requireAuthorization' && !(result.accessIntent==='suspendUnit' && suspend)) throw new HttpProblem(409);
  // Preserve the whole current assignment; events remain append-only in the catalog sequence.
  const { lifecycleEvent:previousEvent,...rest }=record;
  return {...rest,lifecycle:result.after,lifecycleEvent:{type:result.event,effectiveDate:result.effectiveDate,
    before:result.before,after:result.after}};
}
export function preserveLifecycle(current,data) {
  if (!current || !Object.hasOwn(current,'lifecycle')) return {};
  const lifecycle=stateOf(current);
  // EN: Do not rewrite an established start date after historical lifecycle events.
  // PT: Não reescrever início consolidado após eventos históricos de situação.
  if (lifecycle.status==='terminated' || data.start!==current.start) throw new HttpProblem(409);
  return {lifecycle};
}
