/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersGateway.js
 * @module Orders QA
 * @layer Test
 * @description EN: Restricted TLS bridge for synthetic tablet lab / PT: Ponte TLS restrita do laboratório sintético tablet
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Restricted TLS-only bridge / Ponte restrita exclusivamente TLS
 */
import {createServer} from 'node:https';
import {request} from 'node:http';
import {X509Certificate,createPrivateKey} from 'node:crypto';
import {readFile,realpath,stat} from 'node:fs/promises';
import {isAbsolute,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseOptions} from './pdvTabletLab.js';
import {labOrigin} from './qaLabFixtures.js';
const projectRoot=fileURLToPath(new URL('../../',import.meta.url));
const uuid='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const idPath=part=>new RegExp('^'+part.replaceAll(':id',uuid)+'$');
const getRoutes=[/^\/api\/v1\/auth\/(session|pages\/(overview|sales))$/,/^\/api\/v1\/cash\/current$/,/^\/api\/v1\/products\/menu$/,/^\/api\/v1\/orders\/current\/(0|[1-9]\d{0,15})$/,idPath('/api/v1/orders/confirmation/:id'),idPath('/api/v1/orders/:id'),idPath('/api/v1/orders/:id/financial'),idPath('/api/v1/orders/:id/payment-options'),idPath('/api/v1/orders/:id/printing'),/^\/api\/v1\/cash\/receipts\/current$/, idPath('/api/v1/pdv/workspaces/:id'),idPath('/api/v1/pdv/workspaces/creation/:id'),idPath('/api/v1/pdv/workspaces/:id/operations/:id')];
const postRoutes=[/^\/api\/v1\/auth\/(login|activity|logout|devices\/request)$/,/^\/api\/v1\/pdv\/workspaces$/,/^\/api\/v1\/orders\/confirm$/,idPath('/api/v1/pdv/workspaces/:id/commands'),idPath('/api/v1/orders/:id/commands'),idPath('/api/v1/orders/:id/financial'),idPath('/api/v1/orders/:id/financial/preview'),idPath('/api/v1/orders/:id/printing'),idPath('/api/v1/orders/:id/printing/recovery')];
const assets=/^\/assets\/[A-Za-z0-9_.-]+\.(js|css|woff2?|svg|png|webp)$/;
export function parseOrdersGatewayOptions(args,interfaces){
  if(!args.length)return null;
  if(args.length%2)throw Error('Parâmetros TLS incompletos.');
  const net=[],credentials={};for(let i=0;i<args.length;i+=2){const k=args[i],v=args[i+1];if(['--cert','--key'].includes(k)){if(Object.hasOwn(credentials,k)||!v)throw Error('Certificado/chave inválidos.');credentials[k]=v;}else net.push(k,v);}
  if(!credentials['--cert']||!credentials['--key'])throw Error('Tablet integrado exige certificado HTTPS confiável e chave privada local.');
  return {...parseOptions(net,interfaces),certPath:credentials['--cert'],keyPath:credentials['--key']};
}
export async function readGatewayTls(options){
  const root=await realpath(projectRoot);
  async function outside(p){const full=await realpath(p),rel=relative(root,full);if(rel===''||(!rel.startsWith('..'+sep)&&rel!=='..'&&!isAbsolute(rel)))throw Error('Mantenha material TLS fora do repositório.');if(!(await stat(full)).isFile())throw Error('Material TLS inválido.');return readFile(full);}
  const cert=await outside(options.certPath),key=await outside(options.keyPath);const leaf=new X509Certificate(cert),privateKey=createPrivateKey(key),time=Date.now();
  if(!leaf.checkIP(options.host)||!leaf.checkPrivateKey(privateKey)||!(time>=Date.parse(leaf.validFrom)&&time<Date.parse(leaf.validTo)))throw Error('Certificado deve estar válido, corresponder ao IP privado e à chave.');
  return {cert,key};
}
// EN: Validate the actual socket, Host and Origin before changing any upstream header.
// PT: Validar socket real, Host e Origin antes de mudar qualquer cabeçalho de encaminhamento.
export function gatewayPolicy(req,{host,tablet,port}){
  const h=req.headers,origin=`https://${host}:${port}`,target=req.url,method=req.method,api=typeof target==='string'&&target.startsWith('/api/v1/');
  if(![host,tablet].includes(req.socket.remoteAddress)||h.host!==`${host}:${port}`||!req.socket.encrypted)return 403;
  if(Object.keys(h).some(k=>k==='forwarded'||k.startsWith('x-forwarded-')||k==='upgrade'))return 403;
  if(h.origin!==undefined&&h.origin!==origin||method==='POST'&&h.origin!==origin)return 403;
  if(h['sec-fetch-site']&&!(api?['same-origin']:['same-origin','none']).includes(h['sec-fetch-site']))return 403;
  if(typeof target!=='string'||target.length>300||!/^\/[A-Za-z0-9/_.-]*$/.test(target)||target.includes('..')||target.includes('//'))return 404;
  if(!['GET','HEAD','POST'].includes(method))return 405;
  if(api){if(method==='HEAD')return 405;if(!(method==='GET'?getRoutes:postRoutes).some(r=>r.test(target)))return 404;}
  else if(method==='POST'||!['/','/vendas','/foodmanager.svg'].includes(target)&&!assets.test(target))return 404;
  const length=h['content-length'];if(h['transfer-encoding']||length!==undefined&&(!/^\d+$/.test(length)||Number(length)>65536))return 413;
  if(method!=='POST'&&Number(length)>0)return 400;
  if(Number(length)>0&&h['content-type']!=='application/json')return 415;
  return 200;
}
const reply=(res,status)=>{if(!res.headersSent)res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"});res.end(JSON.stringify({status}));};
export function createOrdersGateway(options,tls,origin){
  const upstream=new URL(labOrigin(origin));const allowedCookies=new Set(['fm_session_'+upstream.port,'fm_device_'+upstream.port]);
  const server=createServer({...tls,minVersion:'TLSv1.2',requestTimeout:20000,headersTimeout:5000,maxHeaderSize:8192},(req,res)=>{
    const actual={...options,port:server.address()?.port??options.port};const status=gatewayPolicy(req,actual);if(status!==200){req.resume();return reply(res,status);}
    const headers={host:upstream.host,connection:'close'};
    for(const name of ['content-type','content-length','sec-fetch-site','accept'])if(req.headers[name]!==undefined)headers[name]=req.headers[name];
    if(req.headers.origin!==undefined)headers.origin=upstream.origin;
    const cookies=(req.headers.cookie??'').split(';').map(x=>x.trim()).filter(x=>allowedCookies.has(x.split('=')[0]));if(cookies.length)headers.cookie=cookies.join('; ');
    const out=request({hostname:'127.0.0.1',port:Number(upstream.port),method:req.method,path:req.url,headers,agent:false,timeout:20000},remote=>{
      if((remote.statusCode>=300&&remote.statusCode<400)||remote.headers.location){remote.resume();return reply(res,503);}
      const response={};for(const k of ['content-type','content-length','content-security-policy','x-content-type-options','x-frame-options','referrer-policy','cross-origin-resource-policy','x-request-id'])if(remote.headers[k]!==undefined)response[k]=remote.headers[k];
      const setCookies=(remote.headers['set-cookie']??[]).filter(x=>allowedCookies.has(x.split('=')[0])).map(x=>/;\s*secure(?:;|$)/i.test(x)?x:x+'; Secure');if(setCookies.length)response['set-cookie']=setCookies;
      response['cache-control']='no-store';res.writeHead(remote.statusCode??503,response);remote.on('error',()=>res.destroy());remote.pipe(res);
    });
    out.on('timeout',()=>out.destroy());out.on('error',()=>{if(res.headersSent)res.destroy();else reply(res,503)});req.on('aborted',()=>out.destroy());res.on('close',()=>{if(!res.writableFinished)out.destroy()});req.pipe(out);
  });
  server.on('upgrade',(_req,socket)=>socket.destroy());server.maxConnections=32;return server;
}
