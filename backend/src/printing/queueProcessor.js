/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueProcessor.js
 * @module Printing
 * @layer Application
 * @description EN: Serial reconciliation with dispatch disabled / PT: Conciliação serial com envio bloqueado
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic laboratory only — no transport
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Safe automatic reconciliation / Conciliação automática segura
 */
import {setTimeout as delay} from 'node:timers/promises';
import {queueEnabled,queueScope} from './queueModel.js';

// EN: This processor deliberately cannot reserve, sign, send or settle jobs. A separate approved
// transport must be proven before any dispatch can be wired. PT: Este processador deliberadamente
// não reserva, assina, envia ou liquida tarefas. O transporte aprovado precisa ser comprovado antes.
export function createQueueProcessor({scope,worker,queue,intervalMs=1000}={}) {
  if(!queueEnabled(scope)||typeof worker!=='string'||!(/^[A-Za-z0-9_-]{1,128}$/).test(worker)||
     typeof queue?.recover!=='function'||typeof queue?.reconcile!=='function'||
     !Number.isSafeInteger(intervalMs)||intervalMs<250||intervalMs>60000)throw Error('Processador de fila recusado.');
  const bound=Object.freeze(queueScope(scope)),abort=new AbortController();
  let stopped=false,active=null,looping=false;
  const stop=()=>{stopped=true;abort.abort();};
  function cycle(){
    if(stopped)return Promise.reject(Error('Processador encerrado.'));
    if(active)return active;
    active=Promise.resolve().then(async()=>{
      // EN: A stopped worker cannot begin more phases; already-started DB work must finish under
      // its own live authorization. PT: Um worker parado não começa novas fases; trabalho já iniciado
      // no banco precisa terminar sob sua própria autorização vigente.
      if(stopped)return {recovered:0,events:0,jobs:0,dispatch:'blocked'};
      const recovered=await queue.recover(bound,worker);
      if(stopped)return {recovered,events:0,jobs:0,dispatch:'blocked'};
      const {events,jobs}=await queue.reconcile(bound,worker);
      return {recovered,events,jobs,dispatch:'blocked'};
    }).catch(e=>{stop();throw e;}).finally(()=>{active=null;});
    return active;
  }
  async function run({onCycle=()=>{}}={}){
    if(stopped||looping||active||typeof onCycle!=='function')throw Error('Processador indisponível.');
    looping=true;
    try{
      while(!stopped){
        const result=await cycle();
        if(stopped)break;
        await onCycle(result);
        if(!stopped){try{await delay(intervalMs,undefined,{signal:abort.signal});}catch(e){if(!stopped||e.name!=='AbortError')throw e;}}
      }
    }finally{looping=false;stop();}
  }
  return Object.freeze({cycle,run,stop,get stopped(){return stopped;}});
}
