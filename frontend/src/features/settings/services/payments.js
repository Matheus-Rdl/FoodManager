/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/services/payments.js
 * @module Catalogs
 * @layer Service
 * @description EN: Payment methods and terminals / PT: Meios de pagamento e maquininhas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 */

export const methods = { cash:'Dinheiro', pix:'Pix', credit:'Crédito', debit:'Débito' }
export const channels = { dineIn:'Salão', takeaway:'Viagem', delivery:'Delivery' }
export const uses = { counter:'Balcão', delivery:'Delivery' }
export const accepted = { credit:methods.credit, debit:methods.debit }
export const describe = (list,labels) => list.map(key=>labels[key]).join(' · ')

// EN: Preserve financial types and exclude server metadata. PT: Somente campos editáveis no envio.
export function paymentDraft(row, method) {
  const base = method ? { method, name:methods[method], position:Object.keys(methods).indexOf(method)+1,
    channels:Object.keys(channels), active:true } : { name:'', code:'', operator:'', model:'', serial:'',
    notes:'', accepted:['credit','debit'], uses:['counter'], active:true }
  return row ? Object.fromEntries(Object.keys(base).map(k=>[k,row[k]])) : base
}
export function compatibleChannels(row, available) {
  return available.filter(({channel,methods})=>row.active &&
    row.uses.includes(channel==='delivery'?'delivery':'counter') &&
    row.accepted.some(m=>methods.includes(m))).map(item=>item.channel)
}
export function paymentRows(entries) {
  return Object.keys(methods).map(method=>entries.find(e=>e.method===method) ??
    { ...paymentDraft(null,method), active:false }).sort((a,b)=>a.position-b.position)
}
export async function requestCatalog(kind, payload, signal = AbortSignal.timeout(12000)) {
  const res = await fetch('/api/v1/catalogs/'+kind, { credentials:'same-origin', cache:'no-store',
    redirect:'error', signal, ...(payload ? { method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(payload) } : {}) })
  if (!res.ok) throw Object.assign(new Error('catalog'),{status:res.status})
  return (await res.json()).data
}
