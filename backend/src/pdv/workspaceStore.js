/* ERP COMPANY — FOODMANAGER
 * @file src/pdv/workspaceStore.js
 * @module PDV
 * @layer Infrastructure
 * @description EN: Bounded volatile workspaces / PT: Espaços temporários limitados em memória
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Volatile bounded state / Estado volátil limitado
 */
import { HttpProblem } from '../core/http/problem.js';
export const storeLimits=Object.freeze({bytes:64*1024*1024,workspaces:128,activePerSession:2,operations:512,inFlight:32});
export const scopeKey=c=>JSON.stringify([c.company,c.unit,c.labUnit??null,c.actor,c.deviceId,c.sessionKey]);
export function createWorkspaceStore({now=Date.now,limits=storeLimits}={}){
  const records=new Map(),busy=new Map();let timer,bytes=0;
  // EN: Conservative accounting estimate, not an RSS limit. PT: Estimativa conservadora, não limite de RSS.
  const size=r=>4096+4*Buffer.byteLength(JSON.stringify(r),'utf8')+256*r.operations.length;
  function drop(id){const r=records.get(id);if(r){bytes-=size(r);records.delete(id);}}
  function sweep(){for(const [id,r] of records)if(r.expiresAt<=now())drop(id);if(!records.size&&timer){clearInterval(timer);timer=undefined;}}
  function save(r,{create=false}={}){sweep();if(busy.get(r.scope)?.cancelled)throw new HttpProblem(401);const previous=records.get(r.id);if((!previous&&!create)||(previous&&create))throw new HttpProblem(409);const next=bytes-(previous?size(previous):0)+size(r);if((!previous&&records.size>=limits.workspaces)||next>limits.bytes)throw new HttpProblem(503);if(r.expiresAt<=now())throw new HttpProblem(401);records.set(r.id,structuredClone(r));bytes=next;if(!timer){timer=setInterval(sweep,30_000);timer.unref();}}
  function get(id,key){sweep();const r=records.get(id);if(!r)throw new HttpProblem(409);if(r.scope!==key)throw new HttpProblem(403);return structuredClone(r);}
  function find(key,correlation){sweep();const r=[...records.values()].find(x=>x.scope===key&&x.correlation===correlation);return r&&structuredClone(r);}
  function capacity(key){sweep();if([...records.values()].filter(x=>x.scope===key&&!x.closed).length>=limits.activePerSession)throw new HttpProblem(409);if(records.size>=limits.workspaces)throw new HttpProblem(503);}
  async function exclusive(key,fn){sweep();if(busy.has(key))throw new HttpProblem(409);if(busy.size>=limits.inFlight)throw new HttpProblem(503);busy.set(key,{cancelled:false});try{return await fn();}finally{busy.delete(key);}}
  function purgeSession(sessionKey){for(const [key,entry] of busy)if(JSON.parse(key)[5]===sessionKey)entry.cancelled=true;for(const [id,r] of records)if(r.sessionKey===sessionKey)drop(id);sweep();}
  function retireOtherShifts(key,shift){sweep();for(const r of records.values())if(r.scope===key&&r.shift!==shift&&!r.closed){const retired={...r,drafts:[],closed:true};save(retired);}}
  return {save,get,find,capacity,exclusive,purgeSession,retireOtherShifts,sweep,stats:()=>{sweep();return {workspaces:records.size,bytes,inFlight:busy.size};}};
}
