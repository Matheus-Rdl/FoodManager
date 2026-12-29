/* ERP COMPANY — FOODMANAGER
 * @file integration/agentIntegratedLab.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Independent simulated order agent channel / PT: Canal simulado independente de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.4
 * @status Development
 * @scope Synthetic loopback only; no physical transport
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Integrated agent proof / Prova integrada do agente
 */
import {randomBytes} from 'node:crypto';
import {createQueueProcessor} from '../src/printing/queueProcessor.js';
import {createAgentDispatchController,integratedPhysicalBudget} from '../src/printing/agentDispatch.js';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
import {resolvedAttempt} from '../src/printing/queueModel.js';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
import {summarizePhysicalJobs} from './nativePrintingLab.js';
// EN: Reconcile independently of the agent/browser. Rotation explicitly revokes the old channel first.
// PT: Conciliar independentemente do agente/navegador. Rotação revoga primeiro o canal antigo.
export async function startIntegratedAgentLab(h,{intervalMs=1000,onFailure=()=>{},physical=false,finalPhysical=false}={}){
  if(typeof physical!=='boolean'||typeof finalPhysical!=='boolean'||finalPhysical&&!physical)throw Error('Modo inválido.');
  const ledger=finalPhysical?new Set():undefined;
  const manual=!physical||finalPhysical;
  const processor=createQueueProcessor({scope:h.printScope,worker:'qa-worker',queue:h.printHarness(Date.now,manual),intervalMs});
  const timestamp=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
  let server,closed=false,failed=false,rotating=null,injecting=null,closePromise,injections=0;
  const reconciliation=processor.run().catch(()=>{failed=true;onFailure();});
  const inspect=async()=>{const rows=await h.inspectPrintJobs();return physical&&!finalPhysical?rows:rows.map(r=>resolvedAttempt(r)?{...r,state:'resolved'}:r);};
  async function rotate(){
    if(closed||failed||rotating||injecting||physical&&server&&!finalPhysical)throw Error('Canal integrado indisponível.');
    rotating=(async()=>{
      await server?.close();if(closed||failed)throw Error('Canal encerrado.');
      if(finalPhysical){await processor.cycle();const rows=await inspect();if(rows.length>1000||ledger.size>=integratedPhysicalBudget||rows.some(r=>['uncertain','failed','reserved','sending'].includes(r.state)))throw Error('Conferência pendente ou limite atingido.');}
      const physicalKey=physical?randomBytes(32).toString('base64url'):undefined;
      server=await startAgentStatusServer({scope:h.printScope,inspect,integrated:true,integratedPhysical:physical,physicalKey,physicalLedger:ledger,dispatchFactory:({identity,now,expires})=>createAgentDispatchController({identity,now,expires,integratedPhysical:physical,manualSimulation:!physical,physicalLedger:ledger,queue:h.agentQueue(identity,manual),store:h.printStore(),render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:timestamp.format(j.payload.at)}),reconcile:async()=>{
        if(closed||failed)throw Error('Conciliação indisponível.');
        await processor.cycle();const rows=await inspect();
        if(closed||failed||rows.length>1000||physical&&((finalPhysical?ledger.size:rows.filter(r=>r.state==='accepted').length)>=integratedPhysicalBudget||rows.some(r=>r.state==='failed'))||rows.some(r=>['uncertain','sending','reserved'].includes(r.state)))throw Error('Resultado incerto; bloquear novos envios.');
      }})});
      if(closed||failed){await server.close();throw Error('Canal encerrado.');}
      return {origin:server.origin,activation:server.activation,...(physical?{physicalKey}:{})};
    })();try{return await rotating;}finally{rotating=null;}
  }
  async function injectQaOutcome(outcome){
    if(physical||closed||failed||rotating||injecting||injections>=6||!['failed','uncertain'].includes(outcome))throw Error('Injeção QA recusada.');
    injecting=(async()=>{
      // EN: Revoke the channel and drain before synthetic failure; no bytes are rendered or sent.
      // PT: Revogar e drenar canal antes da falha sintética; nenhum byte renderizado ou enviado.
      await server?.close();if(closed||failed)throw Error('Canal encerrado.');
      await processor.cycle();const rows=await inspect();if(rows.length>1000||rows.some(r=>['reserved','sending','uncertain'].includes(r.state))||!rows.some(r=>r.state==='pending'))throw Error('Fila indisponível para injeção QA.');
      const q=h.printHarness(Date.now,true),ctx=h.printScope,worker='qa-worker',reserved=await q.reserve(ctx,worker);if(!reserved)throw Error('Tarefa indisponível.');injections++;
      await q.start(ctx,worker,reserved.id,reserved.token);const result=await q.settle(ctx,worker,reserved.id,reserved.token,outcome);return {state:result.state,via:result.via};
    })();try{return await injecting;}finally{injecting=null;}
  }
  function close(){if(closePromise)return closePromise;closed=true;closePromise=(async()=>{await rotating?.catch(()=>{});await injecting?.catch(()=>{});await server?.close();processor.stop();await reconciliation;})();return closePromise;}
  try{const connection=await rotate();return Object.freeze({connection,rotate,injectQaOutcome,close,async summary(){const rows=await h.inspectPrintJobs();if(physical&&!finalPhysical)return summarizePhysicalJobs(rows);const result={};for(const row of rows){const key=[row.event,row.via,row.state].join(':');result[key]=(result[key]??0)+1;}return finalPhysical?{released:ledger.size,jobs:result}:result;}});}catch(e){await close();throw e;}
}
