/* ERP COMPANY — FOODMANAGER
 * @file src/printing/integratedWorker.js
 * @module Printing
 * @layer Application
 * @description EN: Explicit synthetic serial worker / PT: Worker serial sintético explícito
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic lab; transport injected; no application startup
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Serial integrated worker / Worker integrado serial
 */
import {setTimeout as delay} from 'node:timers/promises';
import {createQueueProcessor} from './queueProcessor.js';
import {createNativeDispatcher} from './nativeDispatcher.js';
import {queueEnabled} from './queueModel.js';

// EN: Explicit lifecycle. No default transport; stop waits for in-flight work to finish.
// PT: Ciclo de vida explícito. Sem transporte padrão; parada aguarda trabalho já iniciado.
export function createIntegratedPrintWorker({scope,worker,station,queue,store,authorize,render,transport,intervalMs=1000,now=Date.now}={}){
  if(!queueEnabled(scope)||worker===station||typeof authorize!=='function')throw Error('Worker integrado recusado.');
  const reconciliation=createQueueProcessor({scope,worker,queue,intervalMs});
  const dispatcher=createNativeDispatcher({scope,station,queue,store,authorize,render,transport,now});
  const abort=new AbortController();let stopped=false,active=null,looping=false;
  const stop=()=>{stopped=true;reconciliation.stop();dispatcher.stop();abort.abort();};
  function cycle(){
    if(stopped)return Promise.reject(Error('Worker encerrado.'));
    if(active)return active;
    active=Promise.resolve().then(async()=>{
      const reconciled=await reconciliation.cycle();
      if(stopped)return {reconciled,dispatch:{state:'stopped'}};
      const dispatch=await dispatcher.cycle();
      if(dispatcher.stopped)stop();
      return {reconciled,dispatch};
    }).catch(e=>{stop();throw e;}).finally(()=>{active=null;});
    return active;
  }
  async function run({onCycle=()=>{}}={}){
    if(stopped||active||looping||typeof onCycle!=='function')throw Error('Worker indisponível.');
    looping=true;
    try{while(!stopped){const result=await cycle();await onCycle(result);if(!stopped){try{await delay(intervalMs,undefined,{signal:abort.signal});}catch(e){if(!stopped||e.name!=='AbortError')throw e;}}}}
    finally{looping=false;stop();}
  }
  return Object.freeze({cycle,run,stop,get stopped(){return stopped;}});
}
