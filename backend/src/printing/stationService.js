/* ERP COMPANY — FOODMANAGER
 * @file src/printing/stationService.js
 * @module Printing
 * @layer Application
 * @description EN: Local station identity and restricted QZ signing / PT: Identidade local e assinatura QZ restrita
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic laboratory only
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Restricted station / Estação restrita
 */
import {createHash,createPrivateKey,randomBytes,timingSafeEqual,X509Certificate,sign} from 'node:crypto';
import {queueEnabled,queueScope} from './queueModel.js';
const fail=()=>{throw new Error('Operação da estação recusada.');};
const hash=s=>createHash('sha256').update(s).digest('hex');
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&timingSafeEqual(Buffer.from(hash(a),'hex'),Buffer.from(hash(b),'hex'));
export const printerName='ELGIN i9 FULL 2(USB)';
export function certificateSigner(certificate,privateKey,now=Date.now){
  const cert=new X509Certificate(certificate),key=createPrivateKey(privateKey);
  const valid=()=>{const t=now();if(key.asymmetricKeyType!=='rsa'||key.asymmetricKeyDetails.modulusLength<2048||!cert.checkPrivateKey(key)||!Number.isFinite(t)||t<Date.parse(cert.validFrom)||t>=Date.parse(cert.validTo))fail();};
  valid();return {certificate,signMessage(raw){valid();return sign('RSA-SHA512',Buffer.from(hash(raw),'ascii'),key).toString('base64');}};
}
const actions=new Set(['reserve','start','settle','inspect','recover']);
// EN: Single local session, no implicit operator grants; secrets are held in memory only.
// PT: Sessão local única, sem direito implícito de operador; segredos somente em memória.
export function createStationIdentity({scope,now=Date.now,lifetime=15*60*1000}){
  if(!queueEnabled(scope)||!Number.isSafeInteger(lifetime)||lifetime<1000||lifetime>15*60*1000)fail();
  const bound=Object.freeze(queueScope(scope)),station='station-'+randomBytes(12).toString('hex'),expires=now()+lifetime;
  let activation=randomBytes(24).toString('base64url'),session=null,revoked=false;
  const active=()=>!revoked&&now()<expires&&session!==null;
  const authenticate=token=>{if(!active()||!equal(token,session))fail();};
  return {station,scope:bound,get activation(){return activation;},activate(code){if(revoked||now()>=expires||!activation||!equal(code,activation))fail();activation=null;session=randomBytes(32).toString('base64url');return session;},authenticate,authorize:async(ctx,action,id)=>active()&&id===station&&actions.has(action)&&ctx.company===bound.company&&ctx.unit===bound.unit&&ctx.labUnit===bound.labUnit,revoke(){revoked=true;activation=null;session=null;}};
}
// EN: The only permitted QZ call is one exact RAW print, constructed from server-side bytes.
// PT: Única chamada QZ permitida: impressão RAW exata, construída com bytes do servidor.
export function qzParams(bytes,id){
  if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>256*1024||typeof id!=='string'||!id||id.length>1024)fail();
  return {printer:{name:printerName},options:{copies:1,jobName:'FoodManager-QA40-'+hash(id).slice(0,16),forceRaw:true},data:[{type:'raw',format:'command',flavor:'base64',data:bytes.toString('base64')}]};
}
export function createStationController({identity,queue,store,render,signer,now=Date.now}){
  let busy=false,ticket=null,consumed=false;
  const guard=token=>identity.authenticate(token);
  async function exclusive(fn){if(busy)fail();busy=true;try{return await fn();}finally{busy=false;}}
  const ctx=identity.scope,station=identity.station;
  return {
    async prepare(token){guard(token);return exclusive(async()=>{guard(token);if(ticket||consumed)fail();consumed=true;const job=await queue.reserve(ctx,station);if(!job)fail();const started=await queue.start(ctx,station,job.id,job.token);guard(token);const params=qzParams(render(started),started.id);ticket={id:started.id,token:started.token,params,expires:Math.min(started.leaseUntil,now()+20000),signed:false};return {params:structuredClone(params),expires:ticket.expires};});},
    async signature(token,raw){guard(token);return exclusive(async()=>{guard(token);if(!ticket||ticket.signed||now()>=ticket.expires||typeof raw!=='string'||raw.length>400000)fail();let msg;try{msg=JSON.parse(raw);}catch{fail();}const timestamp=msg?.timestamp;if(!Number.isSafeInteger(timestamp)||Math.abs(now()-timestamp)>5000||raw!==JSON.stringify({call:'print',params:ticket.params,timestamp}))fail();const job=await store.get(ticket.id);guard(token);if(!job||job.state!=='sending'||job.station!==station||job.token!==ticket.token||job.leaseUntil<=now()||now()>=ticket.expires||Math.abs(now()-timestamp)>5000)fail();ticket.signed=true;return signer.signMessage(raw);});},
    async settle(token,outcome){guard(token);return exclusive(async()=>{guard(token);if(!ticket||!['accepted','uncertain'].includes(outcome)||outcome==='accepted'&&!ticket.signed)fail();const result=await queue.settle(ctx,station,ticket.id,ticket.token,outcome);ticket=null;return result;});},
    revoke(token){guard(token);identity.revoke();}
  };
}
