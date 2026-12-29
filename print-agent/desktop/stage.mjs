/* ERP COMPANY — FOODMANAGER
 * @file print-agent/desktop/stage.mjs
 * @module Print Agent Desktop
 * @layer Build
 * @description EN: Explicit packaging allowlist / PT: Lista explícita de empacotamento
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.3.0
 * @status Development
 * @scope Local QA build; no publication or secrets
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.3.0 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.2.0 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Build allowlist / Lista de empacotamento
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
export const sourceRoot=path.resolve(here,'../..');
export const allowlist=Object.freeze(Object.fromEntries([
  ...['runtime.mjs','localServer.mjs','ui/index.html','ui/app.css','ui/app.js'].map(k=>['print-agent/'+k,'print-agent/'+k]),
  ...['agentDispatch.js','agentStatusClient.js','agentMonitor.js','queueModel.js','windowsSpooler.js','windowsSpooler.ps1'].map(k=>['backend/src/printing/'+k,'backend/src/printing/'+k]),
  ['backend/integration/nativePrintingLab.js','backend/integration/nativePrintingLab.js'],
  ...['main.mjs','lifecycle.mjs','preferences.mjs','physicalMode.mjs'].map(k=>['desktop/'+k,'print-agent/desktop/'+k]),
  ['desktop/icon.ico','print-agent/desktop/build/icon.ico']
]));
const marker='foodmanager-qa-stage-v1\n';
export const generated=Object.freeze({'package.json':JSON.stringify({name:'foodmanager-print-agent-qa',productName:'FoodManager Print Agent QA',version:'0.3.0',description:'FoodManager Print Agent — laboratório simulado e físico autorizado',author:'Matheus Rodrigues',private:true,type:'module',main:'desktop/main.mjs'},null,2)+'\n','backend/package.json':'{"type":"module","private":true}\n','.fm-stage':marker});
export function stage(root,target){
  root=fs.realpathSync(root);target=path.resolve(target);const parent=path.dirname(target);if(fs.realpathSync(parent)!==parent&&process.platform!=='win32')throw Error('Diretório de estágio inválido.');
  if(fs.existsSync(target)){const s=fs.lstatSync(target);if(!s.isDirectory()||s.isSymbolicLink())throw Error('Destino não regular.');const found=fs.lstatSync(path.join(target,'.fm-stage'));if(!found.isFile()||found.isSymbolicLink()||fs.readFileSync(path.join(target,'.fm-stage'),'utf8')!==marker)throw Error('Estágio sem marca válida.');const expected=new Set([...Object.keys(allowlist),...Object.keys(generated)]);
    function verify(dir,prefix=''){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const k=prefix+entry.name;if(entry.isDirectory()&&[...expected].some(x=>x.startsWith(k+'/')))verify(path.join(dir,entry.name),k+'/');else if(!entry.isFile()||!expected.has(k))throw Error('Conteúdo inesperado no estágio: '+k);}}
    verify(target);fs.rmSync(target,{recursive:true});}
  fs.mkdirSync(target);fs.writeFileSync(path.join(target,'.fm-stage'),marker,{flag:'wx'});
  for(const [dest,src] of Object.entries(allowlist)){const from=path.join(root,src);const real=fs.realpathSync(from);if(!fs.lstatSync(from).isFile()||path.relative(root,real)!==src.split('/').join(path.sep))throw Error('Origem não regular: '+src);const to=path.join(target,dest);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);}
  for(const [dest,content] of Object.entries(generated)){if(dest==='.fm-stage')continue;const to=path.join(target,dest);fs.mkdirSync(path.dirname(to),{recursive:true});fs.writeFileSync(to,content,{flag:'wx'});}
  return Object.keys(allowlist).length+Object.keys(generated).length;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){console.log('STAGE QA: '+stage(sourceRoot,path.join(here,'.stage'))+' arquivos; sem backend comercial ou segredos.');}
