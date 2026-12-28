/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersIntegratedLab.js
 * @module Orders QA
 * @layer Test
 * @description EN: Two authenticated devices in synthetic lab / PT: Dois dispositivos autenticados no laboratório sintético
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | TEST | Explicit simulated print worker / Worker de impressão simulado explícito
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FIX | Scoped navigation and safe startup diagnostics / Navegação delimitada e diagnóstico seguro de inicialização
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Shared order lab / Laboratório compartilhado de pedidos
 */
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {startLab} from './lab27.js';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {seedQaProducts,seedQaExtras,seedQaMenu} from './qaProductFixtures.js';
import {parseOrdersGatewayOptions,readGatewayTls,createOrdersGateway} from './ordersGateway.js';
import {createIntegratedPrintWorker} from '../src/printing/integratedWorker.js';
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
  const args=process.argv.slice(2),simulate=args[0]==='--printing-simulated';
  const options=parseOrdersGatewayOptions(simulate?args.slice(1):args),tls=options?await readGatewayTls(options):null;
  let root,lab,browser,gateway,printWorker,printRun,phase='Verificar Playwright',stopped=false,finish;
  const wait=new Promise(resolve=>{finish=resolve}),stop=()=>{stopped=true;finish()};process.once('SIGINT',stop);process.once('SIGTERM',stop);
  try{
    const {chromium}=await import('playwright');phase='Compilar QA de Pedidos';root=await buildOrdersLab();if(stopped)return;
    phase='Iniciar MongoDB sintético e servidor local';lab=await startLab(root,{printingQa:simulate});if(stopped)return;
    phase='Abrir Chromium com interface';browser=await chromium.launch({headless:false});browser.once('disconnected',stop);
    phase='Preparar contexto do computador';
    const pc=await browser.newContext({viewport:{width:1366,height:768}}),a=createLabApi(pc.request,lab.origin),owner=lab.accounts[0],operator=lab.accounts[8];
    phase='Autenticar proprietário QA';const scope=await loginLabOwner(a,owner,lab.code);
    phase='Preparar produtos, meios de pagamento e Caixa QA';await seedOrdersLab(a,scope);if(stopped)return;
    // EN: Only the PDV header, not the global navigation. PT: Somente o cabeçalho do PDV, não a navegação global.
    const nav=p=>p.locator('.pdv-header').getByRole('button',{name:/^Pedidos/});
    phase='Carregar PDV no computador';
    const page=await pc.newPage();page.once('close',stop);await page.goto(lab.origin+'/vendas');await nav(page).waitFor({state:'visible',timeout:30000});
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
    if(simulate){
      const harness=lab.printing;let sequence=0;const timestamp=new Intl.DateTimeFormat('pt-BR',{timeZone:'America/Sao_Paulo',dateStyle:'short',timeStyle:'short'});
      printWorker=createIntegratedPrintWorker({scope:harness.printScope,worker:'qa-worker',station:'qa-pc',queue:harness.printHarness(Date.now),store:harness.printStore(),authorize:harness.printAuthorize,render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:timestamp.format(j.payload.at)}),transport:{probe:async()=>true,send:async()=>({state:'accepted',jobId:++sequence})}});
      printRun=printWorker.run({onCycle:({dispatch})=>{if(dispatch.state==='accepted')console.log('QA41 SIMULADO: '+dispatch.via+' aceita; sem papel.');else if(dispatch.state==='uncertain'){console.error('QA41 SIMULADO: resultado incerto; worker encerrado.');process.exitCode=1;stop();}}}).catch(()=>{console.error('QA41 SIMULADO: worker interrompido, sem reenvio.');process.exitCode=1;stop();});
      console.log('QA41 SIMULADO: print_jobs_v1 registra aceitação SIMULADA; nenhum acesso ao spooler.');
    }
    console.log('QA integrado: pedidos persistidos na mesma unidade sintética. Pagamentos persistentes fictícios; impressão física, Delivery e produção bloqueados.');
    console.log('Compass: foodmanager_test_alpha / orders_v1');
    console.log('Filter: '+JSON.stringify({company:scope.company,unit:scope.unit,labUnit:scope.unit}));
    console.log('Ctrl+C encerra e limpa apenas os dados sintéticos desta execução.');await wait;
  }catch(e){if(!stopped){// EN: Do not disclose exception messages, credentials or request contents. PT: Não expor mensagens de exceção, credenciais ou conteúdo de requisições.
    const category=e?.name==='TimeoutError'?'tempo limite excedido':e?.name==='AssertionError'?'verificação não satisfeita':'falha de inicialização ou contrato';
    console.error('Falha no laboratório: '+phase+' ('+category+').');
    if(phase==='Abrir Chromium com interface')console.error('Confira se o Chromium com interface do Playwright está instalado neste Windows.');
    process.exitCode=1;}}
  finally{printWorker?.stop();await printRun;process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);if(gateway){gateway.close();gateway.closeAllConnections();}try{await browser?.close()}finally{try{await lab?.close()}finally{if(root)await rm(root,{recursive:true,force:true})}}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)try{await main()}catch(e){console.error('Não foi possível iniciar o QA integrado. Confira parâmetros, certificado confiável e ambiente de teste.');process.exitCode=1}
