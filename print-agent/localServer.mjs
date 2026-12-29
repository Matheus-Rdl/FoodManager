/* ERP COMPANY — FOODMANAGER
 * @file print-agent/localServer.mjs
 * @module Print Agent
 * @layer Infrastructure
 * @description EN: Local interface bridge / PT: Ponte local da interface
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic laboratory; optional desktop physical authorization
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Desktop physical QA consolidation / Consolidação QA físico desktop
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Local interface bridge / Ponte local da interface
 */
import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
const host='127.0.0.1';
const assets={'/':['index.html','text/html; charset=utf-8'],'/app.css':['app.css','text/css; charset=utf-8'],'/app.js':['app.js','text/javascript; charset=utf-8']};
async function readBody(req){if(req.headers['content-type']!=='application/json'||req.headers['transfer-encoding']||!/^\d{1,3}$/.test(req.headers['content-length']??'')||Number(req.headers['content-length'])>512)throw Error();let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>512)throw Error();chunks.push(c);}if(n!==Number(req.headers['content-length']))throw Error();const d=JSON.parse(Buffer.concat(chunks));if(!d||typeof d!=='object'||Array.isArray(d))throw Error();return d;}
export async function startLocalUi(runtime){
  const key=randomBytes(32).toString('base64url');let closing=false,origin;
  const files=Object.fromEntries(await Promise.all(Object.entries(assets).map(async([route,[file,type]])=>[route,{data:await readFile(new URL('./ui/'+file,import.meta.url)),type}])));
  const server=createServer({maxHeaderSize:4096,requestTimeout:5000,headersTimeout:5000},async(req,res)=>{
    const send=(code,data,type='application/json; charset=utf-8')=>{if(res.destroyed)return;res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",Connection:'close'});res.end(Buffer.isBuffer(data)?data:JSON.stringify(data));};
    try{
      if(closing||req.socket.remoteAddress!==host||req.headers.host!==origin.slice(7)||req.headers.origin&&req.headers.origin!==origin||req.headers['sec-fetch-site']==='cross-site')return send(403,{error:'denied'});
      if(req.method==='GET'&&Object.hasOwn(files,req.url))return send(200,files[req.url].data,files[req.url].type);
      const token=req.headers['x-agent-ui'];if(typeof token!=='string'||token.length!==key.length||Buffer.byteLength(token)!==key.length||!timingSafeEqual(Buffer.from(token),Buffer.from(key)))return send(403,{error:'denied'});
      if(req.method==='GET'&&req.url==='/api/state')return send(200,runtime.snapshot());
      if(req.method!=='POST'||req.headers.origin!==origin)return send(403,{error:'denied'});
      const d=await readBody(req);if(closing)throw Error();const keys=Object.keys(d);
      if(req.url==='/api/connect'&&keys.length===2&&keys.includes('origin')&&keys.includes('code'))await runtime.connect(d.origin,d.code);
      else if(req.url==='/api/physical'&&typeof runtime.activatePhysical==='function'&&keys.length===2&&keys.includes('key')&&keys.includes('confirmation'))await runtime.activatePhysical(d.key,d.confirmation);
      else if(req.url==='/api/pause'&&!keys.length)runtime.pause();
      else if(req.url==='/api/resume'&&!keys.length)runtime.resume();
      else if(req.url==='/api/configure'&&keys.length===1&&keys[0]==='intervalMs')runtime.configure(d.intervalMs);
      else if(req.url==='/api/diagnose'&&!keys.length)await runtime.diagnose();
      else return send(404,{error:'denied'});
      return send(200,runtime.snapshot());
    }catch{return send(409,{error:'Operação não confirmada. Confira a situação; não repita envio.'});}
  });server.maxConnections=16;server.setTimeout(20000,s=>s.destroy());await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,host,resolve);});origin=`http://${host}:${server.address().port}`;
  let done;function close(){if(done)return done;closing=true;done=Promise.all([runtime.close(),new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})]);return done;}
  return Object.freeze({origin,url:origin+'/#'+key,close});
}
