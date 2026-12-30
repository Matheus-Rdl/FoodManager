/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/deliveryApi.js
 * @module Delivery
 * @layer Service
 * @description EN: Same-origin persistent delivery API / PT: API persistente do Delivery na mesma origem
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Validated API client / Cliente de API validado
 */
const root='/api/v1/delivery/regions'
const rev=v=>Number.isSafeInteger(v)&&v>=0
const cents=v=>rev(v)&&v<=999999999
const id=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const region=r=>r&&id(r.id)&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=120&&typeof r.sub==='string'&&r.sub.length<=120&&cents(r.feeCents)&&typeof r.active==='boolean'
const minimum=m=>m&&typeof m.enabled==='boolean'&&cents(m.cents)&&(!m.enabled||m.cents>0)
const history=h=>h&&rev(h.revision)&&Number.isSafeInteger(h.at)&&typeof h.actor==='string'&&typeof h.operator==='string'&& (h.type==='minimum'?minimum(h.from)&&minimum(h.to):id(h.id)&&region(h.to)&&h.to.id===h.id&&(h.type==='create'?h.from===null:h.type==='edit'&&region(h.from)&&h.from.id===h.id))
export function validateDelivery(s){
  if(!s||!rev(s.regionRevision)||!rev(s.minimumRevision)||!['read','create','edit','status','define','fee','minimum'].every(k=>typeof s.rights?.[k]==='boolean')||!s.rights.read||!Array.isArray(s.regions)||!s.regions.every(region)||new Set(s.regions.map(r=>r.id)).size!==s.regions.length||!minimum(s.minimum)||!Array.isArray(s.history)||s.history.length>100||!s.history.every(history))throw Error('Resposta do Delivery inválida.')
  return s
}
export function createDeliveryApi(send=globalThis.fetch){
  async function request(path,body,signal){
    const response=await send(root+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
    if(response.status!==200)throw Object.assign(Error('Operação não confirmada.'),{status:response.status})
    const payload=await response.json()
    if(payload?.success!==true)throw Error('Resposta não confirmada.')
    return validateDelivery(payload.data)
  }
  return {read:signal=>request('',undefined,signal),save:(body,signal)=>request('',body,signal),minimum:(body,signal)=>request('/minimum',body,signal)}
}
export function deliveryError(err,mutation=false){
  if(err.status===401)return 'Sessão encerrada. Entre novamente.'
  if(err.status===403)return 'Acesso recusado. Consulte novamente seus acessos.'
  if(err.status===409)return 'Outra alteração foi registrada. Atualize e confira os dados antes de salvar novamente.'
  if(err.status===422)return 'Dados ou confirmação inválidos. Consulte novamente e revise os campos.'
  return mutation?'Resultado da gravação não confirmado. Consulte novamente e confira o cadastro antes de repetir.':'Não foi possível consultar o Delivery. Tente novamente.'
}
