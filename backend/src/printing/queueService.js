/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueService.js
 * @module Printing
 * @layer Application
 * @description EN: Internal reconciliation and safe print state machine / PT: Conciliação interna e estados seguros
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope MVP — no transport or HTTP route
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Recoverable print queue / Fila recuperável
 */
import {randomUUID} from 'node:crypto';
import {check} from '../orders/model.js';
import {makePrintJobs,makeManualJob,queueHash,queueEnabled,queueScope,stationJob,recoveryTarget} from './queueModel.js';
const leaseMs=30000,maxReservations=10;
const stationId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(s);
const jobId=id=>typeof id==='string'&&id.length>0&&id.length<=1024;
const validToken=t=>typeof t==='string'&&/^[a-f0-9-]{36}$/.test(t);
const publicState=j=>({id:j._id,state:j.state,via:j.via,attempts:j.attempts});
// EN: Internal service only. Trusted verifier is injected by future station integration; no default grant.
// PT: Serviço exclusivamente interno. Verificador confiável será injetado pela estação; sem concessão padrão.
export function createPrintQueue({storeFor,authorize,now=Date.now,manualSimulation=false}){
  check(typeof storeFor==='function'&&typeof authorize==='function'&&typeof manualSimulation==='boolean',403);
  function access(ctx,action,station){
    check(queueEnabled(ctx)&&stationId(station),403);const s=Object.freeze(queueScope(ctx));
    const guard=async()=>{check(await authorize(s,action,station)===true,403);};
    return {guard,store:storeFor(s)};
  }
  async function reconcile(ctx,worker){
    const {store,guard}=access(ctx,'reconcile',worker);await guard();let events=0,jobs=0;
    for(const row of await store.pendingOrders(25)){
      for(const intent of row.printOutbox.slice(0,25)){
        const planned=makePrintJobs(row,intent);
        for(const job of planned){await store.put(job,guard);jobs++;}
        // EN: Only remove outbox after all copies are durable. PT: Remover outbox só após todas as vias duráveis.
        await store.acknowledge(row._id,intent.id,guard);events++;
      }
    }
    if(manualSimulation)for(const row of await store.pendingManualOrders(25)){
      for(const request of row.manualPrintOutbox.slice(0,25)){
        const recorded=row.manualPrintRequests?.find(r=>r.operationId===request.operationId);check(recorded&&queueHash(recorded)===queueHash(request),409);
        check(Array.isArray(request.items)&&request.items.length>=1&&request.items.length<=2&&new Set(request.items.map(i=>i.via)).size===request.items.length,409);
        for(const item of request.items){
          const source=await store.get(item.sourceId);
          if(request.recovery){
            check(request.items.length===1,409);
            const target=await store.get(request.recovery.targetId),resolution=recoveryTarget(row,request,item,source,target);
            // Validate immutable source even for a non-printing conference.
            const planned=makeManualJob(row,request,{...item,kind:'recovery'},source);
            if(request.recovery.decision==='missing'){await store.put(planned,guard);jobs++;}
            const changed=await store.transition(target._id,{state:target.state,hash:target.hash,resolution:{$exists:false}},{resolution},{state:target.state,at:request.at,actor:request.actor,reason:'operatorConference',decision:resolution.decision},guard);
            const final=changed??await store.get(target._id);check(final?.state===target.state&&queueHash(final.resolution)===queueHash(resolution),409);
          }else{check(item.kind!=='recovery'&&item.kind!=='conference',409);await store.put(makeManualJob(row,request,item,source),guard);jobs++;}
        }
        await store.acknowledgeManual(row._id,request.operationId,guard);events++;
      }
    }
    return {events,jobs};
  }
  async function recover(ctx,worker){
    const {store,guard}=access(ctx,'recover',worker);await guard();const at=now();let recovered=0;
    for(const state of ['reserved','sending'])for(const j of await store.expired(state,at,50)){
      const next=state==='sending'?'uncertain':j.attempts>=maxReservations?'failed':'pending';
      const changed=await store.transition(j._id,{state,token:j.token,leaseUntil:j.leaseUntil},{state:next,station:null,token:null,leaseUntil:null},{state:next,at,actor:worker,reason:'leaseExpired'},guard);
      if(changed)recovered++;
    }
    return recovered;
  }
  async function reserve(ctx,station){
    const {store,guard}=access(ctx,'reserve',station);await guard();const at=now();
    const job=await store.reserve(station,randomUUID(),at,at+leaseMs,guard,manualSimulation);await guard();return job?{...publicState(job),token:job.token,leaseUntil:job.leaseUntil}:null;
  }
  async function start(ctx,station,id,token){
    check(jobId(id)&&validToken(token));const {store,guard}=access(ctx,'start',station);await guard();const at=now();
    const j=await store.transition(id,{state:'reserved',station,token,leaseUntil:{$gt:at},...(manualSimulation?{}:{event:{$ne:'manual'}})},{state:'sending',leaseUntil:at+leaseMs},{state:'sending',at,actor:station},guard);
    check(j,409);await guard();return stationJob(j);
  }
  async function settle(ctx,station,id,token,outcome){
    check(jobId(id)&&validToken(token)&&['accepted','failed','uncertain'].includes(outcome));const {store,guard}=access(ctx,'settle',station);await guard();const at=now();
    const j=await store.transition(id,{state:'sending',station,token,leaseUntil:{$gt:at},...(manualSimulation?{}:{event:{$ne:'manual'}})},{state:outcome,station:null,token:null,leaseUntil:null},{state:outcome,at,actor:station,reason:{accepted:'transportAccepted',failed:'definitiveFailure',uncertain:'resultUnknown'}[outcome]},guard);
    check(j,409);return publicState(j);
  }
  async function cancelPending(ctx,actor,id,reason){check(jobId(id)&&typeof reason==='string'&&reason.trim().length>0&&reason.length<=500&&!/\p{Cc}/u.test(reason));const {store,guard}=access(ctx,'cancelPending',actor);await guard();const j=await store.transition(id,{state:'pending'},{state:'cancelled'},{state:'cancelled',at:now(),actor,reason:reason.trim()},guard);check(j,409);return publicState(j);}
  async function inspect(ctx,worker,id){check(jobId(id));const {store,guard}=access(ctx,'inspect',worker);await guard();const j=await store.get(id);check(j,404);await guard();return publicState(j);}
  return {reconcile,recover,reserve,start,settle,cancelPending,inspect};
}
