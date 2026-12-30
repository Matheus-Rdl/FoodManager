/* ERP COMPANY — FOODMANAGER
 * @file integration/deliveryHttpTransport.js
 * @module Delivery
 * @layer Tests
 * @description EN: Fresh local HTTP connections for restart QA / PT: Conexões HTTP locais novas para QA de reinício
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | FIX | Isolate HTTP sockets / Isolar conexões HTTP
 */
import {request as httpRequest} from 'node:http';

const routes=new Set(['/api/v1/auth/login','/api/v1/auth/logout','/api/v1/auth/devices/activate','/api/v1/delivery/regions','/api/v1/delivery/regions/minimum']);

// EN: New TCP socket per request, no redirect or replay. Preserve cookies across server generations.
// PT: Nova conexão TCP por requisição, sem redirecionamento ou repetição. Preservar cookies entre reinícios.
export function deliveryHttpClient(origin,{diagnostic=()=>{}}={}){
  const base=new URL(origin);
  if(base.origin!==origin||base.protocol!=='http:'||base.hostname!=='127.0.0.1'||!base.port)throw new Error('QA loopback origin required');
  const cookies=new Map();let sequence=0;
  return async(path,options={})=>{
    if(!routes.has(path))throw new Error('QA HTTP route refused');
    const method=options.method??'GET';
    if(!['GET','POST'].includes(method))throw new Error('QA HTTP method refused');
    const label=`HTTP #${++sequence} ${method} ${path}`;
    const headers=new Headers(options.headers);
    headers.set('origin',origin);headers.set('connection','close');
    headers.set('cookie',[...cookies].map(([k,v])=>k+'='+v).join('; '));
    if(options.body!==undefined)headers.set('content-length',String(Buffer.byteLength(options.body)));
    const deadline=AbortSignal.timeout(30000),signal=options.signal?AbortSignal.any([deadline,options.signal]):deadline;
    let response;
    try{
      response=await new Promise((resolve,reject)=>{
        const req=httpRequest(new URL(path,base),{method,headers:Object.fromEntries(headers),agent:false,signal},res=>{
          const chunks=[];
          res.on('data',chunk=>chunks.push(chunk));
          res.once('error',reject);
          res.once('close',()=>{if(!res.complete)reject(Object.assign(new Error('Incomplete HTTP response'),{code:'ECONNRESET'}))});
          res.once('end',()=>{
            try{
              const responseHeaders=new Headers();
              for(let i=0;i<res.rawHeaders.length;i+=2)responseHeaders.append(res.rawHeaders[i],res.rawHeaders[i+1]);
              const status=res.statusCode;
              if(status>=300&&status<400)throw Object.assign(new Error('Redirect refused'),{code:'REDIRECT'});
              const data=[204,205,304].includes(status)?null:Buffer.concat(chunks);
              resolve(new Response(data,{status,headers:responseHeaders}));
            }catch(error){reject(error)}
          });
        });
        req.once('error',reject);req.end(options.body);
      });
    }catch(error){
      const code=error?.code??error?.name??'UNKNOWN';
      const message=`${label}: transport failed (${/^[A-Za-z0-9_]+$/.test(code)?code:'UNKNOWN'})`;
      diagnostic(message);throw new Error(message);
    }
    for(const raw of response.headers.getSetCookie()){
      const pair=raw.split(';')[0],at=pair.indexOf('=');
      if(at<=0)continue;
      const k=pair.slice(0,at),v=pair.slice(at+1);
      if(v)cookies.set(k,v);else cookies.delete(k);
    }
    return response;
  };
}
