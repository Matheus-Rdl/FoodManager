/* ERP COMPANY — FOODMANAGER
 * @file src/printing/windowsSpooler.js
 * @module Printing
 * @layer Infrastructure
 * @description EN: Fixed local Windows RAW adapter / PT: Adaptador RAW Windows local fixo
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic laboratory only; dispatch disabled by default
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Native spooler adapter / Adaptador spooler nativo
 */
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {win32} from 'node:path';
import {fileURLToPath} from 'node:url';
const helper=fileURLToPath(new URL('./windowsSpooler.ps1',import.meta.url));
const max=256*1024;
const reject=()=>{throw Error('Transporte nativo indisponível ou incerto.');};
// EN: Fixed executable and script, no shell, no payload on command line or logs.
// PT: Executável e script fixos, sem shell, sem conteúdo em linha de comando ou logs.
export function createWindowsSpooler({enableDispatch=false,platform=process.platform,systemRoot=process.env.SystemRoot,spawnProcess=spawn,now=Date.now}={}){
  if(platform!=='win32'||typeof systemRoot!=='string'||! /^[A-Za-z]:\\[^\r\n]+$/.test(systemRoot)||typeof spawnProcess!=='function')reject();
  const executable=win32.join(systemRoot,'System32','WindowsPowerShell','v1.0','powershell.exe');
  // EN: Do not pass backend database secrets to the helper. PT: Não repassar segredos do banco ao processo filho.
  const env={SystemRoot:systemRoot,WINDIR:systemRoot,Path:win32.join(systemRoot,'System32')};
  for(const k of ['TEMP','TMP','USERPROFILE','LOCALAPPDATA','APPDATA','SystemDrive','ProgramFiles','ProgramFiles(x86)','ProgramW6432','ProgramData'])if(process.env[k])env[k]=process.env[k];
  function invoke(mode,{bytes,id,deadline}={}){
    const timeout=mode==='Probe'?15000:Math.min(12000,deadline-now());
    if(!Number.isSafeInteger(timeout)||timeout<1000)reject();
    const args=['-NoLogo','-NoProfile','-NonInteractive','-File',helper,'-Mode',mode];
    if(mode==='Send')args.push('-JobName','FoodManager-QA41-'+createHash('sha256').update(id).digest('hex').slice(0,24),'-Deadline',String(deadline));
    return new Promise((resolve,rejectPromise)=>{
      let child,finished=false,out='',errorBytes=0,timer;
      const finish=(ok,value)=>{if(finished)return;finished=true;clearTimeout(timer);if(!ok){try{child?.kill();}catch{}rejectPromise(Error('Resposta nativa não confirmada.'));}else resolve(value);};
      try{child=spawnProcess(executable,args,{shell:false,windowsHide:true,env,stdio:['pipe','pipe','pipe']});}catch{return finish(false);}
      timer=setTimeout(()=>finish(false),timeout);
      child.on('error',()=>finish(false));child.stdin.on('error',()=>finish(false));
      child.stdout.on('data',c=>{out+=c.toString('utf8');if(out.length>512)finish(false);});
      child.stderr.on('data',c=>{errorBytes+=c.length;if(errorBytes>512)finish(false);});
      child.on('close',code=>{if(code!==0||errorBytes||finished)return finish(false);const text=out.trim();if(mode==='Probe')return text==='FM41_READY'?finish(true,true):finish(false);const m=/^FM41_ACCEPTED ([1-9][0-9]{0,9})$/.exec(text),n=Number(m?.[1]);return m&&n<=0xffffffff?finish(true,{state:'accepted',jobId:n}):finish(false);});
      child.stdin.end(bytes);
    });
  }
  let inFlight=false;
  const probe=async()=>{if(inFlight)return false;inFlight=true;try{return await invoke('Probe');}catch{return false;}finally{inFlight=false;}};
  const send=async({id,bytes,deadline}={})=>{if(!enableDispatch||inFlight||typeof id!=='string'||!id||id.length>1024||!Buffer.isBuffer(bytes)||bytes.length<5||bytes.length>max||bytes[0]!==27||bytes[1]!==64||!bytes.subarray(-3).equals(Buffer.from([29,86,1]))||!Number.isSafeInteger(deadline)||deadline-now()>12000)reject();inFlight=true;try{return await invoke('Send',{id,bytes,deadline});}finally{inFlight=false;}};
  return Object.freeze({probe,send});
}
