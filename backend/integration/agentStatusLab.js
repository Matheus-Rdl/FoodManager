/* ERP COMPANY — FOODMANAGER
 * @file integration/agentStatusLab.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Explicit simulated or physical lab / PT: Laboratório simulado ou físico explícito
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Synthetic database; physical opt-in; no production
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Controlled physical agent lab / Laboratório físico controlado
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Explicit simulated agent lab / Laboratório explícito de agente simulado
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Agent channel proof / Prova de canal do agente
 */
import {startLab} from './lab27.js';
import {randomUUID,randomBytes} from 'node:crypto';
import {capturePrintEvent,makePrintJobs} from '../src/printing/queueModel.js';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
import {createAgentDispatchController} from '../src/printing/agentDispatch.js';
import {createQueueProcessor} from '../src/printing/queueProcessor.js';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
let lab,api,processor,closing=false,finish;const wait=new Promise(r=>{finish=r;});const stop=()=>{closing=true;finish();};
process.once('SIGINT',stop);process.once('SIGTERM',stop);
try{
  if(!process.stdout.isTTY||!process.stdin.isTTY)throw Error('Terminal interativo obrigatório.');
  const args=process.argv.slice(2),simulate=args.length===1&&args[0]==='--simulate-dispatch',physical=args.length===1&&args[0]==='--physical-dispatch';
  if(args.length&&!simulate&&!physical||physical&&process.platform!=='win32')throw Error('Modo inválido ou Windows obrigatório.');
  const physicalKey=physical?randomBytes(32).toString('base64url'):undefined;
  lab=await startLab(null,{printingQa:true});
  if(!closing){
    const h=lab.printing,store=h.printStore();let dispatchFactory;
    if(simulate||physical){
      // EN: Two synthetic tasks only; no commercial orders. PT: Duas tarefas sintéticas somente; sem pedidos comerciais.
      const row={...h.printScope,id:randomUUID(),number:27,date:'2026-12-28',shift:'qa41',mode:'takeaway',customerName:'QA',note:'',totalCents:1200,lines:[{id:'qa',productId:'qa',code:'001',name:'Pastel',productKind:'prepared',qty:1,baseCents:1200,extras:[],lineCents:1200}]};
      const intent=capturePrintEvent(row,{event:'original',revision:0,at:Date.now(),actor:'qa41'});
      const jobs=makePrintJobs(row,intent);
      for(const job of jobs)await store.put(job,async()=>{if(closing)throw Error('Encerrado.');});
      processor=createQueueProcessor({scope:h.printScope,worker:'qa-worker',queue:h.printHarness(Date.now)});
      const timestamp=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
      dispatchFactory=({identity,now,expires})=>createAgentDispatchController({identity,now,expires,queue:h.agentQueue(identity),store,render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:timestamp.format(j.payload.at)}),reconcile:()=>processor.cycle(),...(physical?{physicalJobs:jobs.map(j=>({id:j._id,via:j.via}))}:{})});
    }
    api=await startAgentStatusServer({scope:h.printScope,inspect:h.inspectPrintJobs,dispatchFactory,physicalKey});
    console.log(physical?'QA41.5.4: despacho FÍSICO autorizado somente no agente; duas tarefas sintéticas, servidor sem acesso ao spooler.':simulate?'QA41.5.3: despacho SIMULADO, duas tarefas sintéticas; nenhum acesso ao spooler.':'QA41.5 AGENTE: API local de leitura; nenhuma impressão.');
    console.log('Endereço do agente: '+api.origin);
    console.log('Código temporário de vínculo (use apenas no segundo terminal; NÃO ENVIE NO CHAT): '+api.activation);
    if(physical)console.log('Chave de prova física (somente no terminal do agente; NÃO ENVIE NO CHAT): '+physicalKey);
    console.log('Sessão de até 15 minutos. Ctrl+C revoga e encerra o laboratório sintético.');
    const timer=setTimeout(stop,15*60*1000);try{await wait;}finally{clearTimeout(timer);}
  }
}catch{console.error('QA41.5: falha no laboratório de leitura; confira ambiente sintético.');process.exitCode=1;}
finally{processor?.stop();try{await api?.close();if(processor&&lab?.printing){const rows=await lab.printing.inspectPrintJobs();console.log((process.argv.includes('--physical-dispatch')?'QA41.5.4':'QA41.5.3')+' MONGODB FINAL: '+JSON.stringify(rows.map(({via,state})=>({via,state}))));}}finally{await lab?.close();}process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
