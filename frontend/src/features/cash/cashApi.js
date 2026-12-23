/* ERP COMPANY — FOODMANAGER
 * @file src/features/cash/cashApi.js
 * @module Cash
 * @layer Service
 * @description EN: Validated cash API / PT: API validada do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Validated cash API / API validada do Caixa
 */
const root='/api/v1/cash'
const text=v=>typeof v==='string'&&v.length>0
const revision=v=>Number.isSafeInteger(v)&&v>=0
const date=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)
const time=v=>typeof v==='string'&&/^\d{2}:\d{2}$/.test(v)
export function validateCash(s){
  if(!s||!revision(s.revision)||!['closed','open','checking'].includes(s.status)||![s.unit,s.operator].every(text)||!date(s.serverDate)||!time(s.serverTime)||typeof s.previousPending!=='boolean'||!['open','request','detail'].every(k=>typeof s.rights?.[k]==='boolean')||s.total!==null||s.payment!==null||
    (s.status!=='closed'&&(s.rights.open||s.rights.request||s.pending!==null))||(s.detail!==null&&(!s.rights.detail||s.status==='closed'||![s.detail.id,s.detail.openedBy].every(text)||!date(s.detail.date)||!time(s.detail.time)))||
    (s.pending!==null&&(!s.rights.detail||s.status!=='closed'||!text(s.pending.by)||!time(s.pending.time)))|| (s.rights.request&&s.pending!==null))throw new Error('Resposta do Caixa inválida.')
  return s
}
export function createCashApi(send=globalThis.fetch){
  async function request(path,method,body,signal){
    const response=await send(root+path,{method,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
    if(response.status!==200)throw Object.assign(new Error('Operação não confirmada.'),{status:response.status})
    const payload=await response.json();if(payload?.success!==true)throw new Error('Resposta não confirmada.')
    return validateCash(payload.data)
  }
  return {read:signal=>request('/current','GET',undefined,signal),change:(action,value,signal)=>{if(!['open','request'].includes(action)||!revision(value))throw new Error('Operação inválida.');return request(action==='open'?'/open':'/requests','POST',{revision:value},signal)}}
}
