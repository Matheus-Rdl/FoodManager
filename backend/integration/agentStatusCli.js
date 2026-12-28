/* ERP COMPANY — FOODMANAGER
 * @file integration/agentStatusCli.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Independent local simulated proof / PT: Prova independente simulada local
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic proof; no direct database access or physical send
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Explicit simulated agent cycle / Ciclo simulado explícito do agente
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Independent agent diagnostic / Diagnóstico independente do agente
 */
import {createInterface} from 'node:readline';
import {Writable} from 'node:stream';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
import {createAgentDispatch} from '../src/printing/agentDispatch.js';
import {createWindowsSpooler} from '../src/printing/windowsSpooler.js';
// EN: Hidden input, never pass credentials through argv or persist them.
// PT: Entrada oculta; nunca transmitir credenciais por argumentos ou persistir.
function secret(){
  if(!process.stdin.isTTY||!process.stdout.isTTY)throw Error('Terminal interativo obrigatório.');
  return new Promise((resolve,reject)=>{const sink=new Writable({write(_c,_e,done){done();}}),prior=!!process.stdin.isRaw;
    const rl=createInterface({input:process.stdin,output:sink,terminal:true,historySize:0});let done=false,timer;
    const finish=(err,value)=>{if(done)return;done=true;clearTimeout(timer);rl.line='';rl.close();if(!!process.stdin.isRaw!==prior)process.stdin.setRawMode(prior);sink.end();process.stdout.write('\n');err?reject(err):resolve(value);};
    rl.once('line',line=>finish(null,line));rl.once('SIGINT',()=>finish(Error('Cancelado.')));rl.once('close',()=>finish(Error('Encerrado.')));timer=setTimeout(()=>finish(Error('Tempo esgotado.')),120000);process.stdout.write('Código de vínculo (entrada oculta): ');
  });
}
try{
  const simulate=process.argv.length===4&&process.argv[3]==='--simulate-dispatch';
  if(process.argv.length!==3&&!simulate)throw Error('Informe o endereço local e, opcionalmente, --simulate-dispatch.');
  const client=createAgentStatusClient(process.argv[2]);await client.activate(await secret());
  const status=await client.status();console.log('QA41.5: vínculo local autorizado; leitura da fila confirmada.');
  console.log('QA41.5: '+JSON.stringify(status));
  if(simulate){
    if(!status.dispatchEnabled)throw Error('Servidor sem despacho simulado.');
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
}catch{console.error('QA41.5: vínculo ou diagnóstico não confirmado.');process.exitCode=1;}
