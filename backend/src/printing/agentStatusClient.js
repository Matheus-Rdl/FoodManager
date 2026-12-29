/* ERP COMPANY — FOODMANAGER
 * @file src/printing/agentStatusClient.js
 * @module Printing
 * @layer Infrastructure
 * @description EN: Independent agent client / PT: Cliente independente do agente
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.7
 * @status Development
 * @scope Synthetic loopback; physical opt-in; no direct database access
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.7 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.1.6 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-28 | 0.1.5 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.4 | Matheus Rodrigues | FEAT | Limited monitor / Monitor delimitado
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Separate physical mode / Modo físico separado
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bound simulated dispatch calls / Chamadas delimitadas de despacho simulado
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Independent status client / Cliente de status independente
 */
import {physicalMode,integratedMode,integratedPhysicalMode,validPhysicalKey,verifyPhysicalProof} from './agentDispatch.js';
import {request} from 'node:http';
import {validateMonitor} from './agentMonitor.js';
const fail=()=>Error('Conexão ou resposta do agente não confirmada.');
const validSecret=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{32,64}$/.test(s);
const baseStates=['pending','reserved','sending','accepted','failed','uncertain','cancelled'];
// EN: Only literal loopback, no redirects, proxy, remote addresses or arbitrary methods.
// PT: Somente loopback literal, sem redirecionamento, proxy, endereço remoto ou método arbitrário.
export function createAgentStatusClient(origin,{allowPhysical=false,allowIntegrated=false,integratedPhysicalKey}={}){
  const physicalIntegrated=integratedPhysicalKey!==undefined;
  if(physicalIntegrated&&(!validPhysicalKey(integratedPhysicalKey)||!allowIntegrated||allowPhysical)||allowPhysical&&allowIntegrated||typeof origin!=='string'||!/^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(origin))throw fail();
  const port=Number(origin.split(':').at(-1));if(port>65535)throw fail();
  let token=null,activated=false,busy=false,dispatchAllowed=false;
  function call(path,body=null,maxResponse=2048){
    return new Promise((resolve,reject)=>{
      const raw=body?JSON.stringify(body):null;
      const req=request({hostname:'127.0.0.1',port,path,method:raw?'POST':'GET',agent:false,headers:{Accept:'application/json',...(raw?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(raw)}:{}),...(token?{Authorization:'Bearer '+token}:{})}},res=>{
        if(res.statusCode!==200||!res.headers['content-type']?.startsWith('application/json')){res.destroy();return reject(fail());}
        let n=0;const chunks=[];res.on('data',chunk=>{n+=chunk.length;if(n>maxResponse){res.destroy();reject(fail());}else chunks.push(chunk);});res.on('error',()=>reject(fail()));res.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch{reject(fail());}});
      });
      const timer=setTimeout(()=>req.destroy(fail()),6000);req.on('close',()=>clearTimeout(timer));req.on('error',()=>reject(fail()));req.end(raw);
    });
  }
  async function exclusive(fn){if(busy)throw fail();busy=true;try{return await fn();}finally{busy=false;}}
  return Object.freeze({async activate(code){return exclusive(async()=>{if(activated||!validSecret(code))throw fail();const data=await call('/v1/activate',{code});if(Object.keys(data).length!==1||!validSecret(data.token)||data.token.length!==43)throw fail();token=data.token;activated=true;});},async status(){return exclusive(async()=>{if(!token)throw fail();const d=await call('/v1/status');const finalPhysical=physicalIntegrated&&d?.mode===integratedPhysicalMode&&Object.hasOwn(d,'physicalAttempts');if(finalPhysical&&(!Number.isSafeInteger(d.physicalAttempts)||d.physicalAttempts<0||d.physicalAttempts>6||!Object.hasOwn(d.counts??{},'resolved')))throw fail();const states=(finalPhysical||allowIntegrated&&!physicalIntegrated&&d?.mode===integratedMode)&&Object.hasOwn(d.counts??{},'resolved')?[...baseStates,'resolved']:baseStates;if(physicalIntegrated&&(d?.mode!==integratedPhysicalMode||!verifyPhysicalProof(integratedPhysicalKey,'status',d,d)))throw fail();if(!((d?.mode==='synthetic-read-only'&&d.dispatchEnabled===false)||(d?.mode==='synthetic-dispatch-simulated'&&d.dispatchEnabled===true)||(allowIntegrated===true&&d?.mode===integratedMode&&d.dispatchEnabled===true)||(physicalIntegrated&&d?.mode===integratedPhysicalMode&&d.dispatchEnabled===true)||(allowPhysical===true&&d?.mode===physicalMode&&d.dispatchEnabled===true&&/^[a-f0-9]{64}$/.test(d.proof??'')))||d.company!=='alpha'||!/^lab_[a-f0-9]{24}$/.test(d.unit)||!/^station-[a-f0-9]{24}$/.test(d.station)||Object.keys(d.counts??{}).length!==states.length||!states.every(s=>Number.isSafeInteger(d.counts[s])&&d.counts[s]>=0&&d.counts[s]<=1000)||states.reduce((n,s)=>n+d.counts[s],0)>1000)throw fail();dispatchAllowed=d.dispatchEnabled;return {mode:d.mode,station:d.station,company:d.company,unit:d.unit,counts:Object.fromEntries(states.map(s=>[s,d.counts[s]])),dispatchEnabled:d.dispatchEnabled,...(finalPhysical?{physicalAttempts:d.physicalAttempts}:{}),...([physicalMode,integratedPhysicalMode].includes(d.mode)?{proof:d.proof}:{})};});},
    async monitor(){return exclusive(async()=>{if(!allowIntegrated||!token)throw fail();const d=await call('/v1/monitor',null,320000);if(physicalIntegrated){if(d?.mode!==integratedPhysicalMode||!verifyPhysicalProof(integratedPhysicalKey,'monitor',d,d))throw fail();const {proof,...data}=d;return validateMonitor(data,integratedPhysicalMode);}return validateMonitor(d);});},
    async next(){return exclusive(async()=>{if(!token||!dispatchAllowed)throw fail();return call('/v1/dispatch/next',{},360000);});},
    async settle(ticket,outcome){return exclusive(async()=>{if(!token||!dispatchAllowed||!validSecret(ticket)||!['accepted','uncertain'].includes(outcome))throw fail();return call('/v1/dispatch/settle',{ticket,outcome});});}
  });
}
