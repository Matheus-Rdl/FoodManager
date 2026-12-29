/* ERP COMPANY — FOODMANAGER
 * @file src/printing/agentStatusServer.js
 * @module Printing
 * @layer Infrastructure
 * @description EN: Local agent channel / PT: Canal local do agente
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.7
 * @status Development
 * @scope Synthetic loopback; explicit physical laboratory only
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.7 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-29 | 0.1.6 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-28 | 0.1.5 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.4 | Matheus Rodrigues | FEAT | Limited monitor / Monitor delimitado
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FEAT | Integrated simulated agent / Agente simulado integrado
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Authenticated physical mode / Modo físico autenticado
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Opt-in simulated dispatch / Despacho simulado explícito
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Read-only agent channel / Canal de agente somente leitura
 */
import {createServer} from 'node:http';
import {projectMonitorRows} from './agentMonitor.js';
import {physicalMode,simulatedMode,integratedMode,integratedPhysicalMode,physicalProof,validPhysicalKey} from './agentDispatch.js';
import {createStationIdentity} from './stationService.js';
const states=['pending','reserved','sending','accepted','failed','uncertain','cancelled'];
const host='127.0.0.1';
const refusal=()=>Error('Solicitação do agente recusada.');
const validSecret=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{32,64}$/.test(s);
async function body(req){
  if(req.headers['content-type']!=='application/json'||req.headers['transfer-encoding']||!/^\d{1,3}$/.test(req.headers['content-length']??'')||Number(req.headers['content-length'])>256)throw refusal();
  let size=0;const parts=[];for await(const chunk of req){size+=chunk.length;if(size>256)throw refusal();parts.push(chunk);}
  if(size!==Number(req.headers['content-length']))throw refusal();
  const data=JSON.parse(Buffer.concat(parts).toString('utf8'));
  if(!data||typeof data!=='object'||Array.isArray(data))throw refusal();return data;
}
// EN: Separate opt-in loopback listener; never mount in the normal app. Dispatch only by explicit factory.
// PT: Listener loopback separado e explícito; nunca montar no app normal. Despacho somente por fábrica explícita.
export async function startAgentStatusServer({scope,inspect,now=Date.now,lifetime=15*60*1000,dispatchFactory,physicalKey,integrated=false,integratedPhysical=false,physicalLedger}={}){
  const physical=physicalKey!==undefined,finalPhysical=physicalLedger!==undefined;if(finalPhysical&&(!integratedPhysical||!(physicalLedger instanceof Set)||physicalLedger.size>6))throw refusal();if(typeof integratedPhysical!=='boolean'||integratedPhysical&&(!integrated||!physical)||typeof integrated!=='boolean'||integrated&&(physical&&!integratedPhysical||typeof dispatchFactory!=='function')||typeof inspect!=='function'||physical&&(!validPhysicalKey(physicalKey)||typeof dispatchFactory!=='function'))throw refusal();
  const identity=createStationIdentity({scope,now,lifetime});
  const expires=now()+lifetime;
  const context={company:identity.scope.company,unit:identity.scope.unit,station:identity.station};
  const sign=(kind,value)=>physical?{...value,proof:physicalProof(physicalKey,kind,context,value)}:value;
  if(dispatchFactory!==undefined&&typeof dispatchFactory!=='function')throw refusal();
  const dispatch=dispatchFactory?.({identity,now,expires});
  if(dispatchFactory&&(!dispatch||typeof dispatch.next!=='function'||typeof dispatch.settle!=='function'))throw refusal();
  let closing=false,active=false,failedAttempts=0,drain=Promise.resolve();
  const server=createServer({maxHeaderSize:4096,requestTimeout:5000,headersTimeout:5000,keepAliveTimeout:1000},async(req,res)=>{
    const reply=(status,data)=>{if(res.destroyed)return;const text=JSON.stringify(data);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Connection':'close'});res.end(text);};
    try{
      if(closing||req.socket.remoteAddress!==host||req.headers.host!==`${host}:${server.address().port}`||req.headers.origin||req.headers['sec-fetch-site'])return reply(403,{error:'denied'});
      if(active)return reply(409,{error:'busy'});
      active=true;let done;drain=new Promise(resolve=>{done=resolve;});
      try{
        if(req.method==='POST'&&req.url==='/v1/activate'){
          if(failedAttempts>=5)return reply(403,{error:'denied'});
          try{const data=await body(req);if(Object.keys(data).length!==1||!validSecret(data.code))throw refusal();const code=data.code;if(closing)throw refusal();const token=identity.activate(code);return reply(200,{token});}catch{failedAttempts++;return reply(403,{error:'denied'});}
        }
        const statusRoute=req.method==='GET'&&req.url==='/v1/status';
        const monitorRoute=integrated&&req.method==='GET'&&req.url==='/v1/monitor';
        const dispatchRoute=dispatch&&req.method==='POST'&&['/v1/dispatch/next','/v1/dispatch/settle'].includes(req.url);
        if(!statusRoute&&!monitorRoute&&!dispatchRoute)return reply(404,{error:'not_found'});
        if((statusRoute||monitorRoute)&&(req.headers['transfer-encoding']||Number(req.headers['content-length']??0)!==0))return reply(403,{error:'denied'});
        const token=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization??'')?.[1];
        if(!validSecret(token))return reply(403,{error:'denied'});
        try{identity.authenticate(token);}catch{return reply(403,{error:'denied'});}
        if(dispatchRoute){
          const data=await body(req);identity.authenticate(token);
          if(closing)throw refusal();
          let result;
          if(req.url==='/v1/dispatch/next'){
            if(Object.keys(data).length!==0)throw refusal();
            result=await dispatch.next(token);
          }else{
            if(Object.keys(data).length!==2||!validSecret(data.ticket)||!['accepted','uncertain'].includes(data.outcome))throw refusal();
            result=await dispatch.settle(token,data.ticket,data.outcome);
          }
          if(closing)throw refusal();identity.authenticate(token);return reply(200,sign(req.url.endsWith('/next')?'next':'settle',result));
        }
        const rows=await inspect();
        if(closing)return reply(403,{error:'denied'});
        try{identity.authenticate(token);}catch{return reply(403,{error:'denied'});}
        if(!Array.isArray(rows)||rows.length>1000)throw refusal();
        const allowed=integrated&&(finalPhysical||!physical&&rows.some(r=>r.state==='resolved'))?[...states,'resolved']:states;
        const counts=Object.fromEntries(allowed.map(s=>[s,0]));
        for(const row of rows){if(!allowed.includes(row?.state))throw refusal();counts[row.state]++;}
        if(monitorRoute)return reply(200,sign('monitor',{...context,mode:integratedPhysical?integratedPhysicalMode:integratedMode,counts,...(finalPhysical?{physicalAttempts:physicalLedger.size}:{}),rows:projectMonitorRows(rows)}));
        return reply(200,sign('status',{mode:dispatch?(integratedPhysical?integratedPhysicalMode:physical?physicalMode:integrated?integratedMode:simulatedMode):'synthetic-read-only',...context,counts,dispatchEnabled:!!dispatch,...(finalPhysical?{physicalAttempts:physicalLedger.size}:{})}));
      }finally{active=false;done();}
    }catch{return reply(503,{error:'unavailable'});}
  });
  server.maxConnections=8;server.setTimeout(8000,s=>s.destroy());
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,host,()=>{server.removeListener('error',reject);resolve();});});
  const origin=`http://${host}:${server.address().port}`;
  let closePromise;
  function close(){if(closePromise)return closePromise;closing=true;identity.revoke();closePromise=new Promise(resolve=>{server.close(()=>resolve());server.closeAllConnections();}).then(()=>drain);return closePromise;}
  return Object.freeze({origin,get activation(){return identity.activation;},close});
}
