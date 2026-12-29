/* ERP COMPANY — FOODMANAGER
 * @file backend/tests/agentUiFixture.js
 * @module Printing QA
 * @layer Test
 * @description EN: Synthetic monitor fixture / PT: Dublê sintético do monitor
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic laboratory; explicit bounded physical integration; no production
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Synthetic monitor fixture / Dublê sintético do monitor
 */
import {createHash,randomBytes} from 'node:crypto';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
export const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),labUnit:'lab_'+'a'.repeat(24)};const bytes=Buffer.from([27,64,29,86,1]);
export function row(i,state='pending',via='kitchen'){return {_id:'raw-order-'+i,payload:{number:i,customerName:'PRIVATE',snapshot:{secret:'PRIVATE'}},via,event:'original',state,createdAt:Date.now(),history:[{at:Date.now(),actor:'PRIVATE'}],token:'PRIVATE'};}
export async function fixture(t,rows=[],{physicalKey}={}){let reservations=0,settlements=0,current;const api=await startAgentStatusServer({scope,inspect:async()=>rows,integrated:true,integratedPhysical:physicalKey!==undefined,physicalKey,dispatchFactory:()=>({async next(){const r=rows.find(r=>r.state==='pending');if(!r)return {state:'idle'};reservations++;r.state='sending';current=r;return {state:'ready',id:r._id,via:r.via,ticket:randomBytes(32).toString('base64url'),deadline:Date.now()+10000,bytes:bytes.toString('base64'),hash:createHash('sha256').update(bytes).digest('hex'),...(physicalKey?{event:r.event}:{})};},async settle(_token,_ticket,outcome){settlements++;current.state=outcome;current.history.push({at:Date.now()});return {state:outcome,id:current._id};}})});t.after(()=>api.close());return {api,rows,get reservations(){return reservations;},get settlements(){return settlements;}};}
