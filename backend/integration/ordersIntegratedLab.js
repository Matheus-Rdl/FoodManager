/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersIntegratedLab.js
 * @module Orders QA
 * @layer Test
 * @description EN: Two authenticated devices in synthetic lab / PT: Dois dispositivos autenticados no laboratório sintético
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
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
export async function buildOrdersLab(){
  const root=await mkdtemp(join(tmpdir(),'foodmanager-orders-integrated-'));
  try{const frontend=fileURLToPath(new URL('../../frontend/',import.meta.url));await new Promise((resolve,reject)=>{const child=spawn(process.execPath,[join(frontend,'node_modules','vite','bin','vite.js'),'build','--mode','qa-orders-integrated','--outDir',root],{cwd:frontend,stdio:'inherit',windowsHide:true});child.once('error',reject);child.once('close',code=>code===0?resolve():reject(Error('Build QA de Pedidos não concluído.')))});return root;}
  catch(e){await rm(root,{recursive:true,force:true});throw e;}
}
export async function seedOrdersLab(api,scope){await seedQaProducts(api,scope);await seedQaExtras(api,scope);await seedQaMenu(api,scope);const cash=await api.get('/api/v1/cash/current');if(cash.status!=='closed')throw Error('Expediente sintético inesperado.');await api.post('/api/v1/cash/open',{revision:cash.revision});}
export async function authorizeSecondBrowser(a,b,owner,operator){
  await b.assertAnonymous();const pending=await b.post('/api/v1/auth/devices/request',{username:owner.username,password:owner.password});
  if(pending.state!=='pending')throw Error('Solicitação do segundo navegador não confirmada.');
  await a.post('/api/v1/auth/devices/approve',{id:pending.id,confirm:true,name:'Tablet QA simulado',purpose:'Pedidos',expiresAt:null});
  const session=await b.post('/api/v1/auth/login',{username:operator.username,password:operator.password});
  const scope=await a.get('/api/v1/auth/session');if(session.company!==scope.company||session.unit!==scope.unit||session.username!==operator.username)throw Error('Escopo do segundo navegador divergente.');return pending.id;
}
async function main(){
  if(!process.stdout.isTTY)throw Error('Terminal interativo obrigatório.');
  const options=parseOrdersGatewayOptions(process.argv.slice(2)),tls=options?await readGatewayTls(options):null;
  let root,lab,browser,gateway,phase='Verificar Playwright',stopped=false,finish;
  const wait=new Promise(resolve=>{finish=resolve}),stop=()=>{stopped=true;finish()};process.once('SIGINT',stop);process.once('SIGTERM',stop);
  try{
    const {chromium}=await import('playwright');phase='Compilar QA de Pedidos';root=await buildOrdersLab();if(stopped)return;
    phase='Iniciar MongoDB sintético e servidor local';lab=await startLab(root);if(stopped)return;
    phase='Abrir sessões autenticadas';browser=await chromium.launch({headless:false});browser.once('disconnected',stop);
    const pc=await browser.newContext({viewport:{width:1366,height:768}}),a=createLabApi(pc.request,lab.origin),owner=lab.accounts[0],operator=lab.accounts[8];
    const scope=await loginLabOwner(a,owner,lab.code);await seedOrdersLab(a,scope);if(stopped)return;
    const page=await pc.newPage();page.once('close',stop);await page.goto(lab.origin+'/vendas');await page.getByRole('button',{name:/^Pedidos/}).waitFor({timeout:30000});
    if(options){
      phase='Iniciar HTTPS restrito ao tablet';gateway=createOrdersGateway(options,tls,lab.origin);await new Promise((resolve,reject)=>{gateway.once('error',reject);gateway.listen(options.port,options.host,resolve)});
      console.log(`TABLET QA HTTPS: https://${options.host}:${options.port}/vendas`);
      console.log('Abra somente se o navegador validar o certificado; solicite acesso e aprove pelo menu Navegadores no PC. Use exclusivamente a conta fictícia abaixo.');
      console.log(`Usuário QA: ${owner.username} | Senha temporária QA: ${owner.password}`);
      console.log('Não compartilhe nem registre essas credenciais. A autorização do navegador permanece obrigatória.');
    }else{
      const tablet=await browser.newContext({viewport:{width:800,height:1280},hasTouch:true}),b=createLabApi(tablet.request,lab.origin);
      await authorizeSecondBrowser(a,b,owner,operator);const second=await tablet.newPage();await second.goto(lab.origin+'/vendas');await second.getByRole('button',{name:/^Pedidos/}).click({timeout:30000});
      console.log('Duas janelas independentes autenticadas: PC (proprietário QA) e tablet simulado (recepção QA).');
    }
    console.log('QA integrado: pedidos persistidos na mesma unidade sintética. Pagamentos, impressão e produção bloqueados.');
    console.log('Ctrl+C encerra e limpa apenas os dados sintéticos desta execução.');await wait;
  }catch(e){if(!stopped){console.error('Falha no laboratório: '+phase+'.');process.exitCode=1;}}
  finally{process.removeListener('SIGINT',stop);process.removeListener('SIGTERM',stop);if(gateway){gateway.close();gateway.closeAllConnections();}try{await browser?.close()}finally{try{await lab?.close()}finally{if(root)await rm(root,{recursive:true,force:true})}}}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)try{await main()}catch(e){console.error('Não foi possível iniciar o QA integrado. Confira parâmetros, certificado confiável e ambiente de teste.');process.exitCode=1}
