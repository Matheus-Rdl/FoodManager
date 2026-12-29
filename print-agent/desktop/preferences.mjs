/* ERP COMPANY — FOODMANAGER
 * @file print-agent/desktop/preferences.mjs
 * @module Print Agent Desktop
 * @layer Infrastructure
 * @description EN: Local non-secret preferences / PT: Preferências locais sem segredos
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope QA only; no persistent credentials
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Desktop preferences / Preferências desktop
 */
import fs from 'node:fs';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
export const defaultPreferences=Object.freeze({schema:1,intervalMs:1000});
export const validInterval=n=>Number.isSafeInteger(n)&&n>=250&&n<=10000;
function valid(value){return value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).sort().join(',')==='intervalMs,schema'&&value.schema===1&&validInterval(value.intervalMs);}
export function readPreferences(file){
  try{const stat=fs.lstatSync(file);if(!stat.isFile()||stat.isSymbolicLink()||stat.size>256)throw Error();const value=JSON.parse(fs.readFileSync(file,'utf8'));if(!valid(value))throw Error();return {value,warning:false};}
  catch(e){return {value:{...defaultPreferences},warning:e.code!=='ENOENT'};}
}
export function savePreferences(file,value){
  if(!valid(value))throw Error('Preferência inválida.');
  const dir=path.dirname(file);fs.mkdirSync(dir,{recursive:true});
  if(fs.lstatSync(dir).isSymbolicLink())throw Error('Diretório inválido.');
  try{const stat=fs.lstatSync(file);if(!stat.isFile()||stat.isSymbolicLink())throw Error('Arquivo inválido.');}catch(e){if(e.code!=='ENOENT')throw e;}
  const tmp=path.join(dir,'.prefs-'+randomBytes(12).toString('hex')+'.tmp');
  let fd,created=false;try{fd=fs.openSync(tmp,'wx',0o600);created=true;fs.writeFileSync(fd,JSON.stringify(value)+'\n');fs.fsyncSync(fd);fs.closeSync(fd);fd=undefined;fs.renameSync(tmp,file);created=false;}
  finally{if(fd!==undefined)fs.closeSync(fd);if(created)fs.unlinkSync(tmp);}
}
// EN: Only the interval is durable; pairing code, session and origin stay in memory.
// PT: Só o intervalo é durável; código, sessão e endereço ficam em memória.
export function withPreferences(runtime,file){return Object.freeze({...runtime,configure(n){const old=runtime.snapshot().intervalMs;const result=runtime.configure(n);try{savePreferences(file,{schema:1,intervalMs:n});}catch(e){runtime.configure(old);throw e;}return result;}});}
