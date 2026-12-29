/* ERP COMPANY — FOODMANAGER
 * @file src/printing/agentDispatch.js
 * @module Printing
 * @layer Application
 * @description EN: Independent bounded dispatch / PT: Despacho independente delimitado
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.6
 * @status Development
 * @scope Synthetic loopback only; physical proof opt-in, not commercial
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.6 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.1.5 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.4 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FEAT | Pause gate / Bloqueio de pausa
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Authenticated physical proof / Prova física autenticada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Lease-bound agent dispatch / Despacho do agente vinculado ao lease
 */
import {setTimeout as delay} from 'node:timers/promises';
import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {queueEnabled,queueHash,stationJob} from './queueModel.js';
const fail=()=>{throw Error('Despacho do agente recusado ou incerto.');};
const digest=b=>createHash('sha256').update(b).digest('hex');
const validBytes=b=>Buffer.isBuffer(b)&&b.length>=5&&b.length<=256*1024&&b[0]===27&&b[1]===64&&b.subarray(-3).equals(Buffer.from([29,86,1]));
export const physicalMode='synthetic-dispatch-physical';
export const integratedPhysicalMode='synthetic-dispatch-integrated-physical';
export const integratedPhysicalBudget=6;
export const integratedMode='synthetic-dispatch-integrated';
export const simulatedMode='synthetic-dispatch-simulated';
export const validPhysicalKey=key=>typeof key==='string'&&/^[A-Za-z0-9_-]{43}$/.test(key)&&Buffer.from(key,'base64url').length===32&&Buffer.from(key,'base64url').toString('base64url')===key;
const countStates=['pending','reserved','sending','accepted','failed','uncertain','cancelled'];
// EN: Separate out-of-band key; authenticate mode, scope and exact ready data, not merely an unkeyed digest.
// PT: Chave separada fora do canal; autenticar modo, escopo e dados exatos, não somente hash sem chave.
export function physicalProof(key,kind,context,value){
  if(!validPhysicalKey(key)||!['status','next','settle','monitor'].includes(kind))fail();
  const fields=kind==='status'?[value.mode,value.dispatchEnabled,...countStates.map(k=>value.counts?.[k])]:kind==='monitor'?[value.mode,...countStates.map(k=>value.counts?.[k]),value.rows]:kind==='next'?[value.state,value.id,value.via,value.ticket,value.deadline,value.hash,value.bytes,...(value.event===undefined?[]:[value.event]) ]:[value.state,value.id];
  if((kind==='status'||kind==='monitor')&&Object.hasOwn(value,'physicalAttempts'))fields.push('QA42.5',value.physicalAttempts,value.counts?.resolved);
  return createHmac('sha256',Buffer.from(key,'base64url')).update(JSON.stringify(['FoodManager-QA41.5.4',kind,context.company,context.unit,context.station,...fields])).digest('hex');
}
export function verifyPhysicalProof(key,kind,context,value){
  if(typeof value?.proof!=='string'||! /^[a-f0-9]{64}$/.test(value.proof))return false;
  return timingSafeEqual(Buffer.from(value.proof,'hex'),Buffer.from(physicalProof(key,kind,context,value),'hex'));
}
export function physicalCounts(status,accepted){return status?.mode===physicalMode&&status.dispatchEnabled===true&&countStates.every(k=>status.counts?.[k]===(k==='pending'?2-accepted:k==='accepted'?accepted:0));}
// EN: Server owns leases and bytes; a single outstanding ticket, consumed before settlement.
// PT: Servidor detém leases e bytes; um ticket em aberto, consumido antes da liquidação.
export function createAgentDispatchController({identity,queue,store,render,reconcile,expires,now=Date.now,physicalJobs,integratedPhysical=false,manualSimulation=false,physicalLedger}={}){
  const ctx=identity?.scope,station=identity?.station;
  if(!queueEnabled(ctx)||!['reserve','start','settle'].every(k=>typeof queue?.[k]==='function')||typeof store?.get!=='function'||typeof render!=='function'||typeof reconcile!=='function'||!Number.isSafeInteger(expires))fail();
  const physical=physicalJobs!==undefined,finalPhysical=physicalLedger!==undefined;
  if(finalPhysical&&(!integratedPhysical||!(physicalLedger instanceof Set)||physicalLedger.size>integratedPhysicalBudget))fail();
  if(typeof integratedPhysical!=='boolean'||typeof manualSimulation!=='boolean'||physical&&integratedPhysical||manualSimulation&&(physical||integratedPhysical))fail();
  if(physical&&(!Array.isArray(physicalJobs)||physicalJobs.length!==2||new Set(physicalJobs.map(j=>j.id)).size!==2||physicalJobs.some((j,i)=>typeof j.id!=='string'||j.via!==['kitchen','customer'][i])))fail();
  const allowed=physical?new Map(physicalJobs.map(j=>[j.id,j.via])):null,released=physicalLedger??new Set();
  let ticket=null,busy=false,stopped=false;
  const guard=async(token,action)=>{identity.authenticate(token);if(stopped||now()>=expires||await identity.authorize(ctx,action,station)!==true)fail();identity.authenticate(token);};
  async function exclusive(fn){if(busy||stopped)fail();busy=true;try{return await fn();}finally{busy=false;}}
  return Object.freeze({
    async next(token){return exclusive(async()=>{
      await guard(token,'reserve');if(ticket||physical&&released.size>=2||integratedPhysical&&released.size>=integratedPhysicalBudget)fail();
      try{
        if(expires-now()<20000)fail();
        await reconcile();await guard(token,'reserve');
        const reserved=await queue.reserve(ctx,station);if(!reserved)return {state:'idle'};
        if(physical&&(!allowed.has(reserved.id)||released.has(reserved.id)))fail();
        await guard(token,'start');const job=await queue.start(ctx,station,reserved.id,reserved.token);
        const row=await store.get(job.id);await guard(token,'start');
        if(!row||row.company!==ctx.company||row.unit!==ctx.unit||row.labUnit!==ctx.labUnit||row.station!==station||row.state!=='sending'||job.id!==reserved.id||job.token!==reserved.token||row.token!==job.token||row.leaseUntil!==job.leaseUntil||row.hash!==queueHash(row.payload)||JSON.stringify(stationJob(row))!==JSON.stringify(job)||!Number.isSafeInteger(job.leaseUntil)||!['kitchen','customer'].includes(job.via))fail();
        if(job.event==='manual'&&!manualSimulation&&!finalPhysical)fail();
        if(physical&&(allowed.get(job.id)!==job.via||released.has(job.id)||job.event!=='original'||job.revision!==0||job.via!==['kitchen','customer'][released.size]))fail();
        if(integratedPhysical&&(!['original','change','cancel',...(finalPhysical?['manual']:[])].includes(job.event)||['change','cancel'].includes(job.event)&&job.via!=='kitchen'||released.has(job.id)))fail();
        const bytes=render(job);const deadline=Math.min(job.leaseUntil-3000,expires-3000,now()+12000);
        if(!validBytes(bytes)||deadline-now()<10000)fail();
        await guard(token,'start');if(deadline-now()<1000)fail();
        if(integratedPhysical&&(released.size>=integratedPhysicalBudget||released.has(job.id)))fail();
        if(physical||integratedPhysical)released.add(job.id);
        ticket={id:job.id,lease:job.token,key:randomBytes(32).toString('base64url'),deadline};
        return {state:'ready',id:job.id,via:job.via,ticket:ticket.key,deadline,bytes:bytes.toString('base64'),hash:digest(bytes),...(integratedPhysical?{event:job.event}:{})};
      }catch(e){stopped=true;throw e;}
    });},
    async settle(token,key,outcome){return exclusive(async()=>{
      await guard(token,'settle');if(!ticket||key!==ticket.key||!['accepted','uncertain'].includes(outcome))fail();
      const current=ticket;ticket=null;
      try{
        // EN: Late acceptance is ambiguous; never turn it into success. PT: Aceite tardio é incerto, nunca sucesso.
        const state=now()>=current.deadline?'uncertain':outcome;
        const result=await queue.settle(ctx,station,current.id,current.lease,state);
        if(result?.state!==state||result.id!==current.id)fail();
        if(state==='uncertain')stopped=true;
        return {state,id:current.id};
      }catch(e){stopped=true;throw e;}
    });}
  });
}
// EN: Transport is explicit; physical mode requires a separate key, exact two-copy plan and signed responses.
// PT: Transporte explícito; modo físico exige chave separada, plano de duas vias e respostas autenticadas.
export function createAgentDispatch({client,transport,now=Date.now,physicalKey,integrated=false,integratedPhysical=false,canReserve=()=>true}={}){
  if(!['status','next','settle'].every(k=>typeof client?.[k]==='function')||typeof transport?.probe!=='function'||typeof transport?.send!=='function')fail();
  const physical=physicalKey!==undefined;if(typeof integratedPhysical!=='boolean'||integratedPhysical&&(!physical||!integrated)||physical&&(!validPhysicalKey(physicalKey)||integrated&&!integratedPhysical)||typeof integrated!=='boolean'||typeof canReserve!=='function')fail();
  let stopped=false,busy=false,context,looping=false,baseline;const seen=new Set(),abort=new AbortController();
  const stop=()=>{stopped=true;abort.abort();};
  async function cycle(){
    if(stopped||busy)fail();busy=true;
    try{
      const status=await client.status();if(status?.mode!==(integratedPhysical?integratedPhysicalMode:physical?physicalMode:integrated?integratedMode:simulatedMode)||status.dispatchEnabled!==true)fail();
      if(integrated&&status.counts?.uncertain!==0)fail();
      if(physical){
        const finalPhysical=integratedPhysical&&Object.hasOwn(status,'physicalAttempts');
        if(finalPhysical){if(!Number.isSafeInteger(status.physicalAttempts)||status.physicalAttempts<0||status.physicalAttempts>=integratedPhysicalBudget||!Number.isSafeInteger(status.counts?.resolved)||status.counts.resolved<0)fail();if(baseline===undefined){if(seen.size!==0)fail();baseline=status.physicalAttempts;}if(status.physicalAttempts!==baseline+seen.size)fail();}else if(baseline!==undefined)fail();
        if((integratedPhysical?seen.size>=integratedPhysicalBudget||status.counts?.reserved!==0||status.counts?.sending!==0||(!finalPhysical&&status.counts?.accepted!==seen.size)||status.counts?.failed!==0:seen.size>=2||!physicalCounts(status,seen.size))||!verifyPhysicalProof(physicalKey,'status',status,status)||context&&(context.station!==status.station||context.unit!==status.unit||context.company!==status.company))fail();
        context={station:status.station,unit:status.unit,company:status.company};
      }
      if(await transport.probe()!==true||stopped)return {state:'unavailable'};
      // EN: Pause gate before reservation. PT: Bloqueio de pausa antes da reserva.
      if(canReserve()!==true)return {state:'paused'};
      const job=await client.next();if(physical&&!verifyPhysicalProof(physicalKey,'next',context,job))fail();
      if(job?.state==='idle'&&(!physical||integratedPhysical)&&Object.keys(job).length===(physical?2:1))return {state:'idle'};
      if(physical&&(integratedPhysical?(!['original','change','cancel',...(baseline!==undefined?['manual']:[])].includes(job.event)||['change','cancel'].includes(job.event)&&job.via!=='kitchen'):job.via!==['kitchen','customer'][seen.size]))fail();
      if(job?.state!=='ready'||typeof job.id!=='string'||job.id.length>1024||!job.id||seen.has(job.id)||seen.size>=1000||!['kitchen','customer'].includes(job.via)||!(/^[A-Za-z0-9_-]{43}$/).test(job.ticket??'')||typeof job.bytes!=='string'||job.bytes.length>349528||!Number.isSafeInteger(job.deadline)||job.deadline-now()>12000||job.deadline-now()<1000)fail();
      const bytes=Buffer.from(job.bytes,'base64');if(!validBytes(bytes)||bytes.toString('base64')!==job.bytes||digest(bytes)!==job.hash)fail();
      seen.add(job.id);let outcome='uncertain',nativeJobId;
      try{if(stopped||job.deadline-now()<1000)fail();const r=await transport.send({id:job.id,bytes,deadline:job.deadline});if(r?.state!=='accepted'||!Number.isSafeInteger(r.jobId)||r.jobId<1||r.jobId>0xffffffff||now()>=job.deadline)fail();outcome='accepted';nativeJobId=r.jobId;}catch{stopped=true;}
      const result=await client.settle(job.ticket,outcome);
      if(physical&&!verifyPhysicalProof(physicalKey,'settle',context,result))fail();
      if(result?.id!==job.id||!['accepted','uncertain'].includes(result.state)||outcome==='uncertain'&&result.state!=='uncertain')fail();
      if(result.state==='uncertain')stopped=true;
      return {id:job.id,via:job.via,state:result.state,...(integratedPhysical?{event:job.event}:{}),...(physical&&nativeJobId?{nativeJobId}:{})};
    }catch(e){stopped=true;throw e;}finally{busy=false;}
  }
  // EN: Serial polling; no retry after protocol or ambiguous failure. PT: Consulta serial; sem repetir falha de protocolo ou resultado incerto.
  async function run({intervalMs=1000,onCycle=()=>{}}={}){
    if(!integrated||stopped||busy||looping||!Number.isSafeInteger(intervalMs)||intervalMs<250||intervalMs>60000||typeof onCycle!=='function')fail();
    looping=true;
    try{while(!stopped){const result=await cycle();await onCycle(result);if(!stopped){try{await delay(intervalMs,undefined,{signal:abort.signal});}catch(e){if(!stopped||e.name!=='AbortError')throw e;}}}}
    finally{looping=false;stop();}
  }
  return Object.freeze({stop,get stopped(){return stopped;},cycle(){if(looping)fail();return cycle();},run});
}
