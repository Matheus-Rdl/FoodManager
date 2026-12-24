/* ERP COMPANY — FOODMANAGER
 * @file integration/pdvTabletLab.js
 * @module PDV QA
 * @layer Test
 * @description EN: Restricted static tablet lab / PT: Laboratório estático restrito do tablet
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Restricted static tablet lab / Laboratório estático restrito do tablet
 */
import {createServer} from 'node:http'
import {networkInterfaces,tmpdir} from 'node:os'
import {isIPv4} from 'node:net'
import {mkdtemp,readdir,readFile,rm,lstat} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'

const privateIPv4=ip=>isIPv4(ip)&&(ip.startsWith('10.')||ip.startsWith('192.168.')||/^172\.(1[6-9]|2\d|3[01])\./.test(ip))
const number=ip=>ip.split('.').reduce((n,v)=>(n*256+Number(v))>>>0,0)
export function parseOptions(args,interfaces=networkInterfaces()){
  if(args.length!==4&&args.length!==6)throw Error('Use --host IPV4_PC --tablet IPV4_TABLET [--port 8085].')
  const opts={};for(let i=0;i<args.length;i+=2){const key=args[i];if(!['--host','--tablet','--port'].includes(key)||Object.hasOwn(opts,key))throw Error('Argumento inválido.');opts[key]=args[i+1]}
  const host=opts['--host'],tablet=opts['--tablet'],port=Number(opts['--port']??8085)
  if(!privateIPv4(host)||!privateIPv4(tablet)||host===tablet||!Number.isInteger(port)||port<1024||port>65535)throw Error('Exige dois IPv4 privados distintos e porta válida.')
  const iface=Object.values(interfaces).flat().find(x=>x&&!x.internal&&x.family==='IPv4'&&x.address===host)
  if(!iface||!isIPv4(iface.netmask))throw Error('IP do computador não pertence a uma interface local ativa.')
  const mask=number(iface.netmask),network=(number(host)&mask)>>>0,broadcast=(network|~mask)>>>0
  if(mask===0||((number(tablet)&mask)>>>0)!==network||[network,broadcast].includes(number(tablet)))throw Error('Tablet deve estar na mesma sub-rede privada.')
  return {host,tablet,port}
}
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'}
// EN: Only built HTML and hashed JS/CSS assets, never arbitrary files. PT: Somente HTML compilado e JS/CSS gerados, nunca arquivos arbitrários.
export async function loadAssets(root){
  const assets=new Map(),html=join(root,'pdv-tablet.html'),dir=join(root,'assets')
  if(!(await lstat(html)).isFile()||!(await lstat(dir)).isDirectory())throw Error('Build tablet inválido.')
  assets.set('/',{type:types['.html'],body:await readFile(html)})
  for(const entry of await readdir(dir,{withFileTypes:true})){
    if(!entry.isFile()||!/^[A-Za-z0-9_-]+\.(js|css)$/.test(entry.name))throw Error('Arquivo inesperado no build tablet.')
    const ext=entry.name.slice(entry.name.lastIndexOf('.'));assets.set('/assets/'+entry.name,{type:types[ext],body:await readFile(join(dir,entry.name))})
  }
  if(![...assets.keys()].some(k=>k.endsWith('.js'))||![...assets.keys()].some(k=>k.endsWith('.css')))throw Error('Build incompleto.')
  return assets
}
export function createTabletServer({host,tablet,port},assets){
  const headers={'Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'none'; img-src 'self' data:; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",'X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()'}
  const server=createServer({requestTimeout:10000,headersTimeout:5000,maxHeaderSize:8192},(req,res)=>{
    const reply=(status,body,type='text/plain; charset=utf-8')=>{res.writeHead(status,{...headers,'Content-Type':type,'Content-Length':Buffer.byteLength(body)});res.end(req.method==='HEAD'?undefined:body)}
    if(![host,tablet].includes(req.socket.remoteAddress)||req.headers.host!==`${host}:${server.address()?.port??port}`)return reply(403,'Acesso não autorizado.')
    if(!['GET','HEAD'].includes(req.method))return reply(405,'Método não permitido.')
    const asset=assets.get(req.url);if(!asset)return reply(404,'Não encontrado.')
    reply(200,asset.body,asset.type)
  });server.on('upgrade',(_req,socket)=>socket.destroy());return server
}
async function main(){
  const options=parseOptions(process.argv.slice(2)),root=await mkdtemp(join(tmpdir(),'foodmanager-pdv-tablet-'))
  const frontend=fileURLToPath(new URL('../../frontend/',import.meta.url)),vite=join(frontend,'node_modules','vite','bin','vite.js')
  let server,child,stopping=false
  const cleanup=async()=>{if(stopping)return;stopping=true;if(child){child.kill();await new Promise(resolve=>child.once('close',resolve))}if(server){server.close();server.closeAllConnections();}await rm(root,{recursive:true,force:true})}
  const stop=()=>{cleanup().catch(()=>{process.exitCode=1})}
  process.once('SIGINT',stop);process.once('SIGTERM',stop)
  try{
    // EN: Build in a fresh temporary folder; never serve the project directory. PT: Compilar em pasta temporária nova, nunca servir a pasta do projeto.
    await new Promise((resolve,reject)=>{child=spawn(process.execPath,[vite,'build','--config','vite.tablet.config.mjs','--mode','qa-pdv-tablet','--outDir',root],{cwd:frontend,stdio:'inherit',windowsHide:true});child.once('error',reject);child.once('close',code=>{child=null;code===0?resolve():reject(Error('Build tablet não concluído.'))})})
    if(stopping)return
    server=createTabletServer(options,await loadAssets(root));if(stopping)return
    await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(options.port,options.host,resolve)})
    console.log(`QA VISUAL TABLET: http://${options.host}:${options.port}/`)
    console.log('Somente dados fictícios; sem API ou login. Ctrl+C encerra o servidor. Remova eventual regra temporária de firewall.')
  }catch(error){if(!stopping){console.error(error.message);process.exitCode=1}await cleanup()}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
