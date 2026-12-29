/* ERP COMPANY — FOODMANAGER
 * @file print-agent/lab.mjs
 * @module Print Agent QA
 * @layer Test
 * @description EN: Local interface laboratory / PT: Laboratório da interface local
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic laboratory; simulated dispatch only
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Local interface laboratory / Laboratório da interface local
 */
import {createRuntime} from './runtime.mjs';import {startLocalUi} from './localServer.mjs';
const ui=await startLocalUi(createRuntime());
console.log('QA41.5.6: abra o endereço local abaixo no navegador deste computador. NÃO COMPARTILHE o endereço completo.');
console.log(ui.url);console.log('Somente simulação. Fechar a janela não encerra o agente; Ctrl+C encerra com segurança.');
let stopping=false;async function stop(){if(stopping)return;stopping=true;await ui.close();process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);console.log('QA41.5.6: agente encerrado.');}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
