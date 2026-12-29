/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersIntegratedLab.js
 * @module Orders QA
 * @layer Test
 * @description EN: Two authenticated devices in synthetic lab / PT: Dois dispositivos autenticados no laboratório sintético
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.8
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.8 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.1.7 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-28 | 0.1.6 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.5 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado
 * @history 2026-12-28 | 0.1.4 | Matheus Rodrigues | TEST | Bounded native physical lab / Laboratório físico nativo delimitado
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | TEST | Explicit simulated print worker / Worker de impressão simulado explícito
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FIX | Scoped navigation and safe startup diagnostics / Navegação delimitada e diagnóstico seguro de inicialização
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 */
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline/promises';
import {createWindowsSpooler} from '../src/printing/windowsSpooler.js';
import {parsePrintingLabArgs,boundedPhysicalTransport,physicalConfirmation,physicalBudget,summarizePhysicalJobs} from './nativePrintingLab.js';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {seedQaProducts,seedQaExtras,seedQaMenu} from './qaProductFixtures.js';
import {parseOrdersGatewayOptions,readGatewayTls,createOrdersGateway} from './ordersGateway.js';
import {createIntegratedPrintWorker} from '../src/printing/integratedWorker.js';
import {startIntegratedAgentLab} from './agentIntegratedLab.js';
import {createInterface as createLineInterface} from 'node:readline';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
export async function buildOrdersLab(){
  const root=await mkdtemp(join(tmpdir(),'foodmanager-orders-integrated-'));
  try{const frontend=fileURLToPath(new URL('../../frontend/',import.meta.url));await new Promise((resolve,reject)=>{const child=spawn(process.execPath,[join(frontend,'node_modules','vite','bin','vite.js'),'build','--mode','qa-orders-integrated','--outDir',root],{cwd:frontend,stdio:'inherit',windowsHide:true});child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error('Build QA de Pedidos não concluído.')))});return root;}
  catch(e){await rm(root,{recursive:true,force:true});throw e;}
}
export async function seedOrdersLab(api,scope){await seedQaProducts(api,scope);await seedQaExtras(api,scope);await seedQaMenu(api,scope);const payments='/api/v1/catalogs/payments',terminals='/api/v1/catalogs/terminals';for(const [i,[method,name]] of [['cash','Dinheiro'],['pix','Pix'],['credit','Crédito'],['debit','Débito']].entries()){const config=await api.get(payments);if(!config.entries.some(x=>x.method===method))await api.post(payments,{id:null,revision:config.revision,value:{method,name,active:true,position:i+1,channels:['dineIn','takeaway','delivery']}});}const equipment=await api.get(terminals);if(!equipment.entries.some(x=>x.code==='MQ-QA'))await api.post(terminals,{id:null,revision:equipment.revision,value:{name:'Maquininha QA',active:true,code:'MQ-QA',operator:'QA',model:'',serial:'',notes:'',accepted:['credit','debit'],uses:['counter','delivery']}});const cash=await api.get('/api/v1/cash/current');if(cash.status!=='closed')throw Error('Expediente sintético inesperado.');await api.post('/api/v1/cash/open',{revision:cash.revision});}
export async function authorizeSecondBrowser(a,b,owner,operator){
  await b.assertAnonymous();const pending=await b.post('/api/v1/auth/devices/request',{username:owner.username,password:owner.password});
  if(pending.state!=='pending')throw Error('Solicitação do segundo navegador não confirmada.');
  await a.post('/api/v1/auth/devices/approve',{id:pending.id,confirm:true,name:'Tablet QA simulado',purpose:'Pedidos',expiresAt:null});
  const session=await b.post('/api/v1/auth/login',{username:operator.username,password:operator.password});
  const scope=await a.get('/api/v1/auth/session');if(session.company!==scope.company||session.unit!==scope.unit||session.username!==operator.username)throw Error('Escopo do segundo navegador divergente.');return pending.id;
}
async function main(){
  if(!process.stdout.isTTY)throw Error('Terminal interativo obrigatório.');
  const args=process.argv.slice(2),finalPhysical=args.length===1&&args[0]==='--printing-agent-final-physical',agentPhysical=finalPhysical||args.length===1&&args[0]==='--printing-agent-integrated-physical',agentMode=agentPhysical||args.length===1&&args[0]==='--printing-agent-integrated';
  if(!agentMode&&args.some(a=>['--printing-agent-integrated','--printing-agent-integrated-physical','--printing-agent-final-physical'].includes(a)))throw Error('Modo integrado exclusivo.');
  const {mode,gateway:gatewayArgs}=parsePrintingLabArgs(agentMode?[]:args),simulate=mode==='simulated',native=mode==='native';
  const options=parseOrdersGatewayOptions(gatewayArgs),tls=options?await readGatewayTls(options):null;
  let physical;
  if(agentPhysical&&process.platform!=='win32')throw Error('Windows obrigatório.');
  if(native){
    if(process.platform!=='win32'||!process.stdin.isTTY)throw Error('Prova física exige Windows e terminal interativo.');
    const rl=createInterface({input:process.stdin,output:process.stdout});let confirmation;
    try{confirmation=await rl.question('QA FICTÍCIO: até '+physicalBudget+' envios à ELGIN i9 FULL 2(USB), USB001. Confira papel e fila vazia. Digite '+physicalConfirmation+' para autorizar: ');}finally{rl.close();}
    if(confirmation!==physicalConfirmation)throw Error('Prova não autorizada.');
    physical=boundedPhysicalTransport(createWindowsSpooler({enableDispatch:true}),{confirmation});
    if(!await physical.probe())throw Error('Impressora indisponível; nenhuma tarefa enviada.');
  }
  let root,lab,browser,gateway,printWorker,printRun,agentLab,agentInput,phase='Verificar Playwright',stopped=false,finish;
  const wait=new Promise(resolve=>{finish=resolve}),stop=()=>{stopped=true;physical?.stop();printWorker?.stop();finish()};process.once('SIGINT',stop);process.once('SIGTERM',stop);
  try{
    const {chromium}=await import('playwright');phase='Compilar QA de Pedidos';root=await buildOrdersLab();if(stopped)return;
    phase='Iniciar MongoDB sintético e servidor local';lab=await startLab(root,{printingQa:simulate||native||agentMode});if(stopped)return;
    phase='Abrir Chromium com interface';browser=await chromium.launch({headless:false});if(!agentMode)browser.once('disconnected',stop);
    phase='Preparar contexto do computador';
    const pc=await browser.newContext({viewport:{width:1366,height:768}}),a=createLabApi(pc.request,lab.origin),owner=lab.accounts[0],operator=lab.accounts[8];
    phase='Autenticar proprietário QA';const scope=await loginLabOwner(a,owner,lab.code);
    phase='Preparar produtos, meios de pagamento e Caixa QA';await seedOrdersLab(a,scope);if(stopped)return;
    // EN: Only the PDV header, not the global navigation. PT: Somente o cabeçalho do PDV, não a navegação global.
    const nav=p=>p.locator('.pdv-header').getByRole('button',{name:/^Pedidos/});
    phase='Carregar PDV no computador';
    const page=await pc.newPage();if(!agentMode)page.once('close',stop);await page.goto(lab.origin+'/vendas');await nav(page).waitFor({state:'visible',timeout:30000});
    if(options){
      phase='Iniciar HTTPS restrito ao tablet';gateway=createOrdersGateway(options,tls,lab.origin);await new Promise((resolve,reject)=>{gateway.once('error',reject);gateway.listen(options.port,options.host,resolve)});
      console.log(`TABLET QA HTTPS: https://${options.host}:${options.port}/vendas`);
      console.log('Abra somente se o navegador validar o certificado; solicite acesso e aprove pelo menu Navegadores no PC. Use exclusivamente a conta fictícia abaixo.');
      console.log(`Usuário QA: ${owner.username} | Senha temporária QA: ${owner.password}`);
      console.log('Não compartilhe nem registre essas credenciais. A autorização do navegador permanece obrigatória.');
    }else{
      phase='Preparar contexto do tablet';const tablet=await browser.newContext({viewport:{width:800,height:1280},hasTouch:true}),b=createLabApi(tablet.request,lab.origin);await tablet.addInitScript(()=>{window.__fmQaDeviceProfile='tablet'});
      phase='Autorizar e autenticar recepção QA';await authorizeSecondBrowser(a,b,owner,operator);
      phase='Carregar Central de Pedidos no tablet';const second=await tablet.newPage();await second.goto(lab.origin+'/vendas');await nav(second).click({timeout:30000});await second.getByRole('region',{name:'Central de Pedidos'}).waitFor({timeout:30000});
      console.log('Duas janelas independentes autenticadas: PC (proprietário QA) e tablet simulado (recepção QA).');
    }
    if(agentMode){
      phase='Iniciar canal independente';
      agentLab=await startIntegratedAgentLab(lab.printing,{physical:agentPhysical,finalPhysical,onFailure:()=>{console.error('QA41.5.5: conciliação interrompida; sem reenvio.');process.exitCode=1;stop();}});
      const announce=({origin,activation,physicalKey})=>{console.log('Endereço do agente: '+origin);console.log('Código temporário de vínculo (NÃO ENVIE NO CHAT): '+activation);if(physicalKey)console.log('Chave de prova física (SOMENTE terminal do agente; NÃO ENVIE NO CHAT): '+physicalKey);};
      announce(agentLab.connection);
      if(finalPhysical)console.log('QA42.5: canal físico fictício; até seis liberações no servidor, inclusive entre sessões. Encerre o agente anterior e confira a fila antes de VINCULAR. Sem injeção sintética. Ctrl+C encerra.');
      else if(agentPhysical)console.log('QA41.5.7.1: canal físico sintético, até seis tentativas, sem rotação de vínculo; somente agente possui spooler. Ctrl+C encerra.');
      else console.log('QA41.5.5: somente simulação. Agente continua sem navegador; sessão até 15 minutos. Digite VINCULAR após encerrar o agente anterior. Para QA42.4, encerre o agente, crie uma tarefa pendente e use SIMULAR INCERTEZA ou SIMULAR FALHA (até seis injeções, sem papel); depois confira no pedido e vincule nova sessão. Ctrl+C encerra.');
      if(!agentPhysical||finalPhysical)agentInput=createLineInterface({input:process.stdin,output:process.stdout,terminal:false});
      agentInput?.on('line',async line=>{if(stopped)return;const command=line.trim();if(command==='VINCULAR'){try{announce(await agentLab.rotate());}catch{console.error('QA41.5.5: novo vínculo não autorizado.');}}else if(!agentPhysical&&['SIMULAR INCERTEZA','SIMULAR FALHA'].includes(command)){try{const result=await agentLab.injectQaOutcome(command==='SIMULAR INCERTEZA'?'uncertain':'failed');console.log('QA42.4: resultado sintético '+result.state+' · '+result.via+'; nenhum envio físico. Confira no pedido. VINCULAR cria nova sessão.');}catch{console.error('QA42.4: injeção não confirmada; confira a fila antes de nova intervenção.');}}});
    }
    if(simulate||native){
      const harness=lab.printing;let sequence=0,lastState='';const timestamp=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
      const label=native?'QA41 FÍSICO':'QA41 SIMULADO';
      const transport=native?physical:{probe:async()=>true,send:async()=>({state:'accepted',jobId:++sequence})};
      printWorker=createIntegratedPrintWorker({scope:harness.printScope,worker:'qa-worker',station:'qa-pc',queue:harness.printHarness(Date.now),store:harness.printStore(),authorize:harness.printAuthorize,render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:timestamp.format(j.payload.at)}),transport});
      async function summary(){console.log(label+' MONGODB: '+JSON.stringify(summarizePhysicalJobs(await harness.inspectPrintJobs())));}
      printRun=printWorker.run({onCycle:async({dispatch})=>{
        if(dispatch.state==='accepted'){
          console.log(label+': '+dispatch.via+' aceita'+(native?' pelo spooler; ID '+dispatch.transportId+'; não confirma papel.':'; sem papel.'));
          if(native){await summary();if(physical.exhausted){printWorker.stop();physical.stop();console.log(label+': limite de seis tentativas atingido; nenhuma nova transmissão. Confira os papéis e encerre com Ctrl+C.');}}
        }else if(dispatch.state==='uncertain'){
          console.error(label+': resultado incerto; worker encerrado. Não repita a solicitação.');process.exitCode=1;
          if(native){physical.stop();await summary();}else stop();
        }else if(native&&dispatch.state==='unavailable'&&lastState!=='unavailable')console.log(label+': impressora indisponível/ocupada; sem reserva.');
        lastState=dispatch.state;
      }}).catch(()=>{console.error(label+': worker interrompido, sem reenvio; encerre após conferir a fila e o papel.');process.exitCode=1;if(native){physical.stop();printWorker.stop();}else stop();});
      console.log(native?'QA41 FÍSICO: somente unidade sintética nova, até seis tentativas; sem QZ, sem fallback.':'QA41 SIMULADO: print_jobs_v1 registra aceitação SIMULADA; nenhum acesso ao spooler.');
    }
    console.log('QA integrado: pedidos persistidos na mesma unidade sintética. Pagamentos fictícios; Delivery e produção bloqueados.'+(native||agentPhysical?' Impressão física de laboratório autorizada sob confirmação.':' Impressão física bloqueada.'));
    console.log('Compass: foodmanager_test_alpha / orders_v1'+(simulate||native||agentMode?' e print_jobs_v1':''));
    console.log('Filter: '+JSON.stringify({company:scope.company,unit:scope.unit,labUnit:scope.unit}));
    console.log('Ctrl+C encerra e limpa apenas os dados sintéticos desta execução.');await wait;
  }catch(e){if(!stopped){// EN: Do not disclose exception messages, credentials or request contents. PT: Não expor mensagens de exceção, credenciais ou conteúdo de requisições.
    const category=e?.name==='TimeoutError'?'tempo limite excedido':e?.name==='AssertionError'?'verificação não satisfeita':'falha de inicialização ou contrato';
    console.error('Falha no laboratório: '+phase+' ('+category+').');
    if(phase==='Abrir Chromium com interface')console.error('Confira se o Chromium com interface do Playwright está instalado neste Windows.');
    process.exitCode=1;}}
  finally{agentInput?.close();if(agentLab){try{await agentLab.close();console.log('QA41.5.5 MONGODB FINAL: '+JSON.stringify(await agentLab.summary()));}catch{console.error('QA41.5.5: resumo indisponível.');process.exitCode=1;}}physical?.stop();printWorker?.stop();await printRun;if(native&&lab?.printing){try{console.log('QA41 FÍSICO FINAL: '+JSON.stringify({attempts:physical.attempts,accepted:physical.accepted,jobs:summarizePhysicalJobs(await lab.printing.inspectPrintJobs())}));}catch{console.error('QA41: resumo MongoDB indisponível; homologação incompleta.');process.exitCode=1;}}process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);if(gateway){gateway.close();gateway.closeAllConnections();}try{await browser?.close()}finally{try{await lab?.close()}finally{if(root)await rm(root,{recursive:true,force:true})}}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)try{await main()}catch(e){console.error('Não foi possível iniciar o QA integrado. Confira parâmetros, certificado confiável e ambiente de teste.');process.exitCode=1}
