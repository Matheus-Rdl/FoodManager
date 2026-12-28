/* ERP COMPANY — FOODMANAGER
 * @file integration/nativePrintingLab.js
 * @module Printing QA
 * @layer Test
 * @description EN: Explicit bounded physical laboratory / PT: Laboratório físico explícito e delimitado
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic laboratory only; no production or public print endpoint
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Smaller independent proof budget / Limite menor para prova independente
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Controlled physical QA / QA físico controlado
 */
export const physicalConfirmation='IMPRIMIR QA';
export const physicalBudget=6;
export function parsePrintingLabArgs(args){
  const mode=args[0]==='--printing-native'?'native':args[0]==='--printing-simulated'?'simulated':'off';
  const gateway=mode==='off'?args:args.slice(1);
  if(gateway.some(a=>a==='--printing-native'||a==='--printing-simulated'))throw Error('Modo de impressão duplicado ou fora de posição.');
  return {mode,gateway};
}
// EN: No fallback or retry; count attempts BEFORE invocation. PT: Sem fallback ou repetição; contar tentativas ANTES da chamada.
export function boundedPhysicalTransport(transport,{confirmation,platform=process.platform,budget=physicalBudget}={}){
  if(!Number.isSafeInteger(budget)||budget<1||budget>physicalBudget||platform!=='win32'||confirmation!==physicalConfirmation||typeof transport?.probe!=='function'||typeof transport?.send!=='function')throw Error('Prova física não autorizada.');
  const seen=new Set();let attempts=0,accepted=0,stopped=false,active=false;
  return Object.freeze({
    get attempts(){return attempts;},get accepted(){return accepted;},get exhausted(){return attempts>=budget;},
    stop(){stopped=true;},
    async probe(){if(stopped||active||attempts>=budget)return false;active=true;try{return !stopped&&await transport.probe()===true&&!stopped;}catch{return false;}finally{active=false;}},
    async send(request){
      if(stopped||active||attempts>=budget||typeof request?.id!=='string'||!request.id||seen.has(request.id))throw Error('Limite ou duplicidade da prova física.');
      seen.add(request.id);attempts++;active=true;
      try{const receipt=await transport.send(request);if(receipt?.state!=='accepted'||!Number.isSafeInteger(receipt.jobId)||receipt.jobId<1||receipt.jobId>0xffffffff)throw Error('Resultado incerto.');accepted++;return receipt;}
      catch(e){stopped=true;throw e;}finally{active=false;}
    }
  });
}
// EN: Counts only; never log payload, credentials or raw bytes. PT: Somente contagens; sem conteúdo, credenciais ou bytes.
export function summarizePhysicalJobs(rows){
  const counts={};
  for(const row of rows){if(!['original','change','cancel'].includes(row.event)||!['kitchen','customer'].includes(row.via)||!['pending','reserved','sending','accepted','failed','uncertain','cancelled'].includes(row.state))throw Error('Estado inesperado na prova física.');const key=[row.event,row.via,row.state].join(':');counts[key]=(counts[key]??0)+1;}
  return counts;
}
