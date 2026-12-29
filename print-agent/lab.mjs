/* ERP COMPANY — FOODMANAGER
 * @file print-agent/lab.mjs
 * @module Print Agent QA
 * @layer Test
 * @description EN: Local interface laboratory / PT: Laboratório da interface local
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic laboratory; explicit bounded physical integration; no production
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Local interface laboratory / Laboratório da interface local
 */
import {createRuntime} from './runtime.mjs';import {startLocalUi} from './localServer.mjs';
import {readHiddenPassword} from '../backend/integration/printingStationPki.js';
import {physicalConfirmation} from '../backend/integration/nativePrintingLab.js';
const args=process.argv.slice(2),physical=args.length===1&&args[0]==='--physical';
if(args.length&&!physical||physical&&process.platform!=='win32')throw Error('Modo inválido ou Windows obrigatório.');
let options={};
if(physical){
  const key=await readHiddenPassword({label:'Chave de prova física (entrada oculta): '});
  try{const confirmation=await readHiddenPassword({label:'Até seis vias fictícias na Elgin USB; confira papel e fila. Digite IMPRIMIR QA: '});try{if(confirmation.toString()!==physicalConfirmation)throw Error('Não autorizado.');options={physicalKey:key.toString(),confirmation:physicalConfirmation,onPhysicalResult:r=>console.log('QA41.5.7.1 FÍSICO: '+JSON.stringify(r)+'; aceite não confirma papel.')};}finally{confirmation.fill(0);}}finally{key.fill(0);}
}
const ui=await startLocalUi(createRuntime(options));
console.log('QA41.5.7.1: abra o endereço local abaixo no navegador deste computador. NÃO COMPARTILHE o endereço completo.');
console.log(ui.url);console.log((physical?'QA físico limitado a seis tentativas; aceite do spooler não confirma papel. ':'Somente simulação. ')+'Fechar a janela não encerra o agente; Ctrl+C encerra com segurança.');
let stopping=false;async function stop(){if(stopping)return;stopping=true;await ui.close();process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);console.log('QA41.5.7.1: agente encerrado.');}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
