/* ERP COMPANY — FOODMANAGER
 * @file src/printing/agentStatusClient.js
 * @module Printing
 * @layer Infrastructure
 * @description EN: Independent read-only agent client / PT: Cliente independente do agente somente leitura
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Loopback synthetic laboratory; no database access or dispatch
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Independent status client / Cliente de status independente
 */
import {request} from 'node:http';
const fail=()=>Error('Conexão ou resposta do agente não confirmada.');
const validSecret=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{32,64}$/.test(s);
const states=['pending','reserved','sending','accepted','failed','uncertain','cancelled'];
// EN: Only literal loopback, no redirects, proxy, remote addresses or arbitrary methods.
// PT: Somente loopback literal, sem redirecionamento, proxy, endereço remoto ou método arbitrário.
export function createAgentStatusClient(origin){
  if(typeof origin!=='string'||!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(origin))throw fail();
  const port=Number(origin.split(':').at(-1));if(port>65535)throw fail();
  let token=null,activated=false,busy=false;
  function call(path,body=null){
    return new Promise((resolve,reject)=>{
      const raw=body?JSON.stringify(body):null;
      const req=request({hostname:'127.0.0.1',port,path,method:raw?'POST':'GET',agent:false,headers:{Accept:'application/json',...(raw?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(raw)}:{}),...(token?{Authorization:'Bearer '+token}:{})}},res=>{
        if(res.statusCode!==200||!res.headers['content-type']?.startsWith('application/json')){res.destroy();return reject(fail());}
        let n=0;const chunks=[];res.on('data',chunk=>{n+=chunk.length;if(n>2048){res.destroy();reject(fail());}else chunks.push(chunk);});res.on('error',()=>reject(fail()));res.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch{reject(fail());}});
      });
      const timer=setTimeout(()=>req.destroy(fail()),6000);req.on('close',()=>clearTimeout(timer));req.on('error',()=>reject(fail()));req.end(raw);
    });
  }
  async function exclusive(fn){if(busy)throw fail();busy=true;try{return await fn();}finally{busy=false;}}
  return Object.freeze({async activate(code){return exclusive(async()=>{if(activated||!validSecret(code))throw fail();const data=await call('/v1/activate',{code});if(Object.keys(data).length!==1||!validSecret(data.token)||data.token.length!==43)throw fail();token=data.token;activated=true;});},async status(){return exclusive(async()=>{if(!token)throw fail();const d=await call('/v1/status');if(d?.mode!=='synthetic-read-only'||d.dispatchEnabled!==false||d.company!=='alpha'||!/^lab_[a-f0-9]{24}$/.test(d.unit)||!/^station-[a-f0-9]{24}$/.test(d.station)||Object.keys(d.counts??{}).length!==states.length||!states.every(s=>Number.isSafeInteger(d.counts[s])&&d.counts[s]>=0&&d.counts[s]<=1000)||states.reduce((n,s)=>n+d.counts[s],0)>1000)throw fail();return {mode:d.mode,station:d.station,company:d.company,unit:d.unit,counts:Object.fromEntries(states.map(s=>[s,d.counts[s]])),dispatchEnabled:false};});}});
}
