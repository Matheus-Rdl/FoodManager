/* ERP COMPANY — FOODMANAGER
 * @file integration/agentStatusLab.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Explicit read-only agent lab / PT: Laboratório explícito do agente somente leitura
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic database; no print or production
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Agent channel proof / Prova de canal do agente
 */
import {startLab} from './lab27.js';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
let lab,api,closing=false,finish;const wait=new Promise(r=>{finish=r;});const stop=()=>{closing=true;finish();};
process.once('SIGINT',stop);process.once('SIGTERM',stop);
try{
  if(!process.stdout.isTTY||!process.stdin.isTTY)throw Error('Terminal interativo obrigatório.');
  lab=await startLab(null,{printingQa:true});
  if(!closing){
    api=await startAgentStatusServer({scope:lab.printing.printScope,inspect:lab.printing.inspectPrintJobs});
    console.log('QA41.5 AGENTE: API local de leitura; nenhuma impressão.');
    console.log('Endereço do agente: '+api.origin);
    console.log('Código temporário de vínculo (use apenas no segundo terminal; NÃO ENVIE NO CHAT): '+api.activation);
    console.log('Sessão de até 15 minutos. Ctrl+C revoga e encerra o laboratório sintético.');
    const timer=setTimeout(stop,15*60*1000);try{await wait;}finally{clearTimeout(timer);}
  }
}catch{console.error('QA41.5: falha no laboratório de leitura; confira ambiente sintético.');process.exitCode=1;}
finally{try{await api?.close();}finally{await lab?.close();}process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);}
