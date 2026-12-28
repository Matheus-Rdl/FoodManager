/* ERP COMPANY — FOODMANAGER
 * @file integration/agentStatusCli.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Independent local status proof / PT: Prova independente de estado local
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Read-only synthetic proof; no direct database access
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Independent agent diagnostic / Diagnóstico independente do agente
 */
import {createInterface} from 'node:readline';
import {Writable} from 'node:stream';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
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
  if(process.argv.length!==3)throw Error('Informe somente o endereço local do laboratório.');
  const client=createAgentStatusClient(process.argv[2]);await client.activate(await secret());
  const status=await client.status();console.log('QA41.5: vínculo local autorizado; leitura da fila confirmada.');
  console.log('QA41.5: '+JSON.stringify(status));
  const ready=process.platform==='win32'&&await createWindowsSpooler().probe();
  console.log('QA41.5: diagnóstico nativo '+(ready?'disponível':'indisponível ou ocupado')+'; sem envio.');
  console.log('QA41.5: zero comandos de impressão, nenhum acesso direto ao MongoDB pelo agente.');
}catch{console.error('QA41.5: vínculo ou diagnóstico não confirmado.');process.exitCode=1;}
