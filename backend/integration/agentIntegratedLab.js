/* ERP COMPANY — FOODMANAGER
 * @file integration/agentIntegratedLab.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Independent simulated order agent channel / PT: Canal simulado independente de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic loopback only; no physical transport
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Integrated agent proof / Prova integrada do agente
 */
import {createQueueProcessor} from '../src/printing/queueProcessor.js';
import {createAgentDispatchController} from '../src/printing/agentDispatch.js';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
import {summarizePhysicalJobs} from './nativePrintingLab.js';
// EN: Reconcile independently of the agent/browser. Rotation explicitly revokes the old channel first.
// PT: Conciliar independentemente do agente/navegador. Rotação revoga primeiro o canal antigo.
export async function startIntegratedAgentLab(h,{intervalMs=1000,onFailure=()=>{}}={}){
  const processor=createQueueProcessor({scope:h.printScope,worker:'qa-worker',queue:h.printHarness(Date.now),intervalMs});
  const timestamp=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
  let server,closed=false,failed=false,rotating=null,closePromise;
  const reconciliation=processor.run().catch(()=>{failed=true;onFailure();});
  async function rotate(){
    if(closed||failed||rotating)throw Error('Canal integrado indisponível.');
    rotating=(async()=>{
      await server?.close();if(closed||failed)throw Error('Canal encerrado.');
      server=await startAgentStatusServer({scope:h.printScope,inspect:h.inspectPrintJobs,integrated:true,dispatchFactory:({identity,now,expires})=>createAgentDispatchController({identity,now,expires,queue:h.agentQueue(identity),store:h.printStore(),render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:timestamp.format(j.payload.at)}),reconcile:async()=>{
        if(closed||failed)throw Error('Conciliação indisponível.');
        await processor.cycle();const rows=await h.inspectPrintJobs();
        if(closed||failed||rows.length>1000||rows.some(r=>['uncertain','sending','reserved'].includes(r.state)))throw Error('Resultado incerto; bloquear novos envios.');
      }})});
      if(closed||failed){await server.close();throw Error('Canal encerrado.');}
      return {origin:server.origin,activation:server.activation};
    })();try{return await rotating;}finally{rotating=null;}
  }
  function close(){if(closePromise)return closePromise;closed=true;closePromise=(async()=>{await rotating?.catch(()=>{});await server?.close();processor.stop();await reconciliation;})();return closePromise;}
  try{const connection=await rotate();return Object.freeze({connection,rotate,close,async summary(){return summarizePhysicalJobs(await h.inspectPrintJobs());}});}catch(e){await close();throw e;}
}
