/* ERP COMPANY — FOODMANAGER
 * @file src/printing/nativeDispatcher.js
 * @module Printing
 * @layer Application
 * @description EN: Bounded local native dispatch / PT: Despacho nativo local delimitado
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic laboratory only; not wired to app
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FIX | Verify exact durable projection / Verifica projeção durável exata
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Native dispatch contract / Contrato de despacho nativo
 */
import {queueEnabled,queueScope,queueHash,stationJob} from './queueModel.js';
const fail=()=>{throw Error('Despacho nativo recusado ou incerto.');};
// EN: No public endpoint or default grant. One in-flight call; uncertain outcomes stop this instance.
// PT: Sem endpoint público ou concessão padrão. Uma chamada em voo; resultado incerto encerra a instância.
export function createNativeDispatcher({scope,station,queue,store,authorize,render,transport,now=Date.now}={}){
  if(!queueEnabled(scope)||typeof station!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(station)||
     !['reserve','start','settle'].every(k=>typeof queue?.[k]==='function')||typeof store?.get!=='function'||
     typeof authorize!=='function'||typeof render!=='function'||typeof transport?.probe!=='function'||typeof transport?.send!=='function')fail();
  const ctx=Object.freeze(queueScope(scope));let active=null,stopped=false;
  const stop=()=>{stopped=true;};
  const guard=async action=>{if(stopped||await authorize(ctx,action,station)!==true||stopped)fail();};
  function cycle(){
    if(stopped)return Promise.reject(Error('Despachante encerrado.'));
    if(active)return active;
    active=Promise.resolve().then(async()=>{
      await guard('reserve');
      if(await transport.probe()!==true)return {state:'unavailable'};
      await guard('reserve');const reserved=await queue.reserve(ctx,station);
      if(!reserved)return {state:'idle'};
      await guard('start');
      // EN: Lost start reply means no send; durable recovery will mark uncertain if needed.
      // PT: Perda da resposta de início impede envio; recuperação durável marca incerto se necessário.
      const job=await queue.start(ctx,station,reserved.id,reserved.token);
      let outcome='uncertain',transportId=null;
      try{
        await guard('start');
        const bytes=render(job);
        if(!Buffer.isBuffer(bytes)||bytes.length<5||bytes.length>256*1024||bytes[0]!==27||bytes[1]!==64||!bytes.subarray(-3).equals(Buffer.from([29,86,1])))fail();
        const row=await store.get(job.id);await guard('start');
        if(job.id!==reserved.id||job.token!==reserved.token||!row||row.state!=='sending'||row.station!==station||row.token!==job.token||row.leaseUntil!==job.leaseUntil||
          row.company!==ctx.company||row.unit!==ctx.unit||row.labUnit!==ctx.labUnit||row.hash!==queueHash(row.payload)||JSON.stringify(stationJob(row))!==JSON.stringify(job)||!Number.isSafeInteger(job.leaseUntil)||job.leaseUntil-now()<15000)fail();
        const result=await transport.send({id:job.id,bytes,deadline:Math.min(job.leaseUntil-3000,now()+12000)});
        if(result?.state!=='accepted'||!Number.isSafeInteger(result.jobId)||result.jobId<1||result.jobId>0xffffffff)fail();
        transportId=result.jobId;outcome='accepted';
      }catch{stop();}
      // EN: Never retry transmission or settlement on an ambiguous response. Existing lease recovery applies.
      // PT: Nunca repetir transmissão ou liquidação com resposta ambígua. Aplica-se recuperação de lease existente.
      const result=await queue.settle(ctx,station,job.id,job.token,outcome);
      if(result?.state!==outcome)fail();
      return {id:job.id,via:job.via,state:outcome,transportId};
    }).catch(e=>{stop();throw e;}).finally(()=>{active=null;});
    return active;
  }
  return Object.freeze({cycle,stop,get stopped(){return stopped;}});
}
