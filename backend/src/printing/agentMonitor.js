/* ERP COMPANY — FOODMANAGER
 * @file backend/src/printing/agentMonitor.js
 * @module Printing
 * @layer Application
 * @description EN: Redacted monitor contract / PT: Contrato de monitor sem dados sensíveis
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.4
 * @status Development
 * @scope Synthetic laboratory; explicit bounded physical integration; no production
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Redacted monitor contract / Contrato de monitor sem dados sensíveis
 */
import {createHash} from 'node:crypto';
export const monitorStates=['pending','reserved','sending','accepted','failed','uncertain','cancelled'];
const fail=()=>{throw Error('Monitor do agente inválido.');};
const integer=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const rowKeys=['key','number','via','event','state','at'];
const validRow=r=>r&&Object.keys(r).length===rowKeys.length&&rowKeys.every(k=>Object.hasOwn(r,k))&&/^[a-f0-9]{64}$/.test(r.key)&&integer(r.number,1,Number.MAX_SAFE_INTEGER)&&['kitchen','customer'].includes(r.via)&&['original','change','cancel','manual'].includes(r.event)&&(monitorStates.includes(r.state)||r.state==='resolved')&&integer(r.at,0,8640000000000000);
export function projectMonitorRows(rows){
  if(!Array.isArray(rows)||rows.length>1000)fail();
  const result=rows.map(r=>{if(typeof r?._id!=='string'||r._id.length>1024)fail();const row={key:createHash('sha256').update(r._id).digest('hex'),number:r.payload?.number,via:r.via,event:r.event,state:r.state,at:r.history?.at(-1)?.at??r.createdAt};if(!validRow(row))fail();return row;});
  if(new Set(result.map(r=>r.key)).size!==result.length)fail();return result.sort((a,b)=>b.at-a.at||a.key.localeCompare(b.key));
}
export function validateMonitor(d,mode='synthetic-dispatch-integrated'){
  const finalPhysical=d?.mode==='synthetic-dispatch-integrated-physical'&&Object.hasOwn(d,'physicalAttempts');
  if(finalPhysical&&!integer(d.physicalAttempts,0,6))fail();
  const states=(finalPhysical||d?.mode==='synthetic-dispatch-integrated')&&Object.hasOwn(d?.counts??{},'resolved')?[...monitorStates,'resolved']:monitorStates;
  if(!d||Object.keys(d).length!==(finalPhysical?7:6)||finalPhysical&&!states.includes('resolved')||d.mode!==mode||d.company!=='alpha'||!/^lab_[a-f0-9]{24}$/.test(d.unit)||!/^station-[a-f0-9]{24}$/.test(d.station)||!Array.isArray(d.rows)||d.rows.length>1000||!d.rows.every(r=>validRow(r)&&states.includes(r.state))||new Set(d.rows.map(r=>r.key)).size!==d.rows.length||Object.keys(d.counts??{}).length!==states.length||!states.every(s=>integer(d.counts[s],0,1000)&&d.counts[s]===d.rows.filter(r=>r.state===s).length))fail();
  return {mode:d.mode,company:d.company,unit:d.unit,station:d.station,...(finalPhysical?{physicalAttempts:d.physicalAttempts}:{}),counts:Object.fromEntries(states.map(s=>[s,d.counts[s]])),rows:d.rows.map(r=>Object.fromEntries(rowKeys.map(k=>[k,r[k]])))};
}
