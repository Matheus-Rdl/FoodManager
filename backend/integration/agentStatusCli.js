/* ERP COMPANY — FOODMANAGER
 * @file integration/agentStatusCli.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Independent local proof / PT: Prova independente local
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope Synthetic proof; explicit physical Windows mode only
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Opt-in physical CLI / CLI físico explícito
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Explicit simulated agent cycle / Ciclo simulado explícito do agente
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Independent agent diagnostic / Diagnóstico independente do agente
 */
import {createInterface} from 'node:readline';
import {Writable} from 'node:stream';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
import {createAgentDispatch,physicalCounts,verifyPhysicalProof,validPhysicalKey} from '../src/printing/agentDispatch.js';
import {createWindowsSpooler} from '../src/printing/windowsSpooler.js';
import {boundedPhysicalTransport,physicalConfirmation} from './nativePrintingLab.js';
// EN: Hidden input, never pass credentials through argv or persist them.
// PT: Entrada oculta; nunca transmitir credenciais por argumentos ou persistir.
function secret(label='Código de vínculo (entrada oculta): '){
  if(!process.stdin.isTTY||!process.stdout.isTTY)throw Error('Terminal interativo obrigatório.');
  return new Promise((resolve,reject)=>{const sink=new Writable({write(_c,_e,done){done();}}),prior=!!process.stdin.isRaw;
    const rl=createInterface({input:process.stdin,output:sink,terminal:true,historySize:0});let done=false,timer;
    const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);rl.line='';rl.close();if(!!process.stdin.isRaw!==prior)process.stdin.setRawMode(prior);sink.end();process.stdout.write('\n');err?reject(err):resolve(value);};
    rl.once('line',line=>finish(null,line));rl.once('SIGINT',()=>finish(Error('Cancelado.')));rl.once('close',()=>finish(Error('Encerrado.')));timer=setTimeout(()=>finish(Error('Tempo esgotado.')),120000);process.stdout.write(label);
  });
}
try{
  const simulate=process.argv.length===4&&process.argv[3]==='--simulate-dispatch';
  const integrated=process.argv.length===4&&process.argv[3]==='--integrated-simulated';
  const physical=process.argv.length===4&&process.argv[3]==='--physical-dispatch';
  if(process.argv.length!==3&&!simulate&&!physical&&!integrated||physical&&process.platform!=='win32')throw Error('Modo inválido ou Windows obrigatório.');
  const client=createAgentStatusClient(process.argv[2],{allowPhysical:physical,allowIntegrated:integrated});await client.activate(await secret());
  const status=await client.status();console.log('QA41.5: vínculo local autorizado; leitura da fila confirmada.');
  console.log('QA41.5: '+JSON.stringify(physical?{mode:status.mode,counts:status.counts,dispatchEnabled:status.dispatchEnabled}:status));
  if(physical){
    const physicalKey=await secret('Chave de prova física (entrada oculta): ');
    if(!validPhysicalKey(physicalKey)||!physicalCounts(status,0)||!verifyPhysicalProof(physicalKey,'status',status,status))throw Error('Servidor físico não confirmado.');
    const confirmation=await secret('Para imprimir duas vias QA na Elgin USB, digite IMPRIMIR QA (entrada oculta): ');
    if(confirmation!==physicalConfirmation)throw Error('Prova física cancelada.');
    const transport=boundedPhysicalTransport(createWindowsSpooler({enableDispatch:true}),{confirmation,budget:2});
    const agent=createAgentDispatch({client,transport,physicalKey});let stop=false;
    const halt=()=>{stop=true;agent.stop();transport.stop();};process.once('SIGINT',halt);process.once('SIGTERM',halt);
    try{
      for(const via of ['kitchen','customer']){
        if(stop)throw Error('Prova interrompida.');
        const result=await agent.cycle();console.log('QA41.5.4 FÍSICO: '+JSON.stringify({state:result.state,via:result.via,nativeJobId:result.nativeJobId}));
        if(result.state!=='accepted'||result.via!==via)throw Error('Prova interrompida; não repetir.');
        // EN: Allow spooler drain and physical observation before reserving the other copy.
        // PT: Permitir esvaziamento da fila e observação física antes de reservar a outra via.
        if(via==='kitchen'&&await secret('Confira a via de produção e a fila vazia; digite CONTINUAR QA (entrada oculta): ')!=='CONTINUAR QA')throw Error('Segunda via cancelada.');
      }
      const final=await client.status();if(stop||!physicalCounts(final,2)||final.station!==status.station||final.unit!==status.unit||!verifyPhysicalProof(physicalKey,'status',final,final)||transport.attempts!==2||transport.accepted!==2)throw Error('Critérios físicos de transporte não confirmados.');
      console.log('QA41.5.4 FINAL: '+JSON.stringify(final.counts));console.log('Aceite do spooler somente; conferir duas vias físicas, sem repetir em caso de dúvida.');
    }finally{halt();process.removeListener('SIGINT',halt);process.removeListener('SIGTERM',halt);}
  }else if(integrated){
    if(status.mode!=='synthetic-dispatch-integrated'||!status.dispatchEnabled)throw Error('Servidor integrado simulado obrigatório.');
    let sequence=0;const agent=createAgentDispatch({client,integrated:true,transport:{probe:async()=>true,send:async()=>({state:'accepted',jobId:++sequence})}});
    const halt=()=>agent.stop();process.once('SIGINT',halt);process.once('SIGTERM',halt);
    console.log('QA41.5.5: aguardando pedidos; somente simulação, sem spooler. Ctrl+C encerra o agente.');
    try{await agent.run({onCycle:result=>{if(result.state!=='idle')console.log('QA41.5.5 SIMULADO: '+JSON.stringify({state:result.state,via:result.via}));if(result.state==='uncertain')throw Error('Resultado incerto.');}});}
    finally{halt();process.removeListener('SIGINT',halt);process.removeListener('SIGTERM',halt);console.log('QA41.5.5: agente encerrado; '+sequence+' aceitações simuladas de transporte.');}
  }else if(simulate){
    if(status.mode!=='synthetic-dispatch-simulated'||!status.dispatchEnabled)throw Error('Servidor sem despacho simulado.');
    let sequence=0;const agent=createAgentDispatch({client,transport:{probe:async()=>true,send:async()=>({state:'accepted',jobId:++sequence})}});
    let stop=false;const halt=()=>{stop=true;agent.stop();};process.once('SIGINT',halt);process.once('SIGTERM',halt);
    try{
      // EN: Bounded proof; no repeated send and no physical adapter. PT: Prova delimitada; sem reenvio nem adaptador físico.
      for(let i=0;i<6&&!stop;i++){const result=await agent.cycle();console.log('QA41.5.3 SIMULADO: '+JSON.stringify({state:result.state,via:result.via}));if(result.state==='idle')break;if(result.state!=='accepted')throw Error('Prova interrompida.');}
      if(!stop){const final=await client.status();console.log('QA41.5.3 FINAL: '+JSON.stringify(final.counts));if(sequence!==2||final.counts.accepted!==2||final.counts.pending!==0||final.counts.sending!==0||final.counts.uncertain!==0||final.counts.failed!==0||final.counts.reserved!==0||final.counts.cancelled!==0)throw Error('Critérios de duas vias não confirmados.');}
    }finally{agent.stop();process.removeListener('SIGINT',halt);process.removeListener('SIGTERM',halt);}
  }else{
  if(status.dispatchEnabled)throw Error('Use o modo de leitura com servidor de leitura.');
  const ready=process.platform==='win32'&&await createWindowsSpooler().probe();
  console.log('QA41.5: diagnóstico nativo '+(ready?'disponível':'indisponível ou ocupado')+'; sem envio.');
  console.log('QA41.5: zero comandos de impressão, nenhum acesso direto ao MongoDB pelo agente.');
  }
}catch{console.error('QA41.5: vínculo, diagnóstico ou despacho não confirmado. Não repetir envio; conferir estados da fila antes de novo vínculo.');process.exitCode=1;}
