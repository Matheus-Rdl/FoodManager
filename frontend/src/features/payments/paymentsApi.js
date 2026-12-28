/* ERP COMPANY — FOODMANAGER
 * @file src/features/payments/paymentsApi.js
 * @module Payments
 * @layer Service
 * @description EN: Authenticated financial transport / PT: Transporte financeiro autenticado
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 */
import {projectOrder} from '../orders/ordersApi.js'
const root='/api/v1/orders',types=['cash','pix','credit','debit'],actions=['receive','correct','refund','discount','cancel','edit']
const id=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const cents=v=>Number.isSafeInteger(v)&&v>=0
const text=v=>typeof v==='string'&&v.length<=500
const check=v=>{if(!v)throw Error('Resposta financeira não confirmada.')}
export function validateFinancial(v,orderId){
 const o=projectOrder(v);check(o.id===orderId&&o.canViewPayment&&cents(v.subtotalCents)&&cents(v.discountCents)&&v.discountCents<=v.subtotalCents&&v.totalCents===(v.state==='cancelled'?0:v.subtotalCents-v.discountCents)&&v.balanceCents===v.totalCents-v.receivedCents&&v.lines.reduce((n,l)=>n+l.lineCents,0)===v.subtotalCents&&actions.every(k=>typeof v.financialRights?.[k]==='boolean')&&Array.isArray(v.receipts)&&Array.isArray(v.ledger)&&Array.isArray(v.financialHistory)&&Array.isArray(v.refunds)&&Array.isArray(v.ownOperations)&&v.ownOperations.every(r=>id(r.operationId)&&cents(r.revision)&&r.revision<=v.revision)&&['pix','mixed','fixed','percent','courtesy'].every(k=>typeof v.financialCapabilities?.[k]==='boolean'))
 check(v.receipts.every(r=>id(r.id)&&id(r.methodId)&&types.includes(r.method)&&text(r.methodName)&&cents(r.amountCents)&&r.amountCents>0&&cents(r.refundedCents)&&r.refundedCents<=r.amountCents&&(r.terminalId===null||id(r.terminalId)))&&new Set(v.receipts.map(r=>r.id)).size===v.receipts.length&&v.receipts.reduce((n,r)=>n+r.amountCents-r.refundedCents,0)===v.receivedCents)
 check(v.lines.every(l=>id(l.productId)&&cents(l.baseCents)&&cents(l.unitCents)&&l.unitCents*l.qty===l.lineCents&&l.extras.every(e=>cents(e.priceCents))))
 check(v.ledger.every(e=>id(e.id)&&['receive','correct','refund'].includes(e.kind)&&cents(e.amountCents)&&e.amountCents>0&&Number.isSafeInteger(e.at))&&v.financialHistory.every(h=>typeof h.action==='string'&&h.action.startsWith('finance.')&&cents(h.revision)&&cents(h.at)))
 return v
}
export function validateOptions(v){check(v&&Array.isArray(v.methods)&&Array.isArray(v.terminals)&&v.methods.every(m=>id(m.id)&&types.includes(m.method)&&text(m.name))&&v.terminals.every(t=>id(t.id)&&text(t.name)&&text(t.code)&&Array.isArray(t.accepted)&&t.accepted.every(m=>['credit','debit'].includes(m)))&&new Set(v.methods.map(m=>m.id)).size===v.methods.length&&new Set(v.terminals.map(t=>t.id)).size===v.terminals.length);return v}
export function makeCommand(order,action,input,uuid=()=>crypto.randomUUID()){check(id(order.id)&&cents(order.revision)&&actions.includes(action)&&order.financialRights[action]===true);return {operationId:uuid(),expectedRevision:order.revision,action,input:structuredClone(input)}}
export function validateSummary(v){check(v?.preview===true&&typeof v.shift==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&['orders','salesCents','netCents','pendingCents','refundPendingCents'].every(k=>cents(v[k]))&&Array.isArray(v.methods)&&v.methods.every(m=>types.includes(m.method)&&cents(m.receivedCents)&&cents(m.refundedCents)&&m.netCents===m.receivedCents-m.refundedCents&&cents(m.netCents))&&v.methods.reduce((n,m)=>n+m.netCents,0)===v.netCents);return v}
export function createPaymentsApi(send=(...args)=>fetch(...args)){
 async function request(path,body,signal){const res=await send(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});if(res.status!==200)throw Object.assign(Error('Operação financeira não confirmada.'),{status:res.status});const p=await res.json();check(p?.success===true);return p.data}
 const path=(orderId,suffix)=>{check(id(orderId));return root+'/'+orderId+'/'+suffix}
 return {detail:async(orderId,signal)=>validateFinancial(await request(path(orderId,'financial'),undefined,signal),orderId),options:async(orderId,signal)=>validateOptions(await request(path(orderId,'payment-options'),undefined,signal)),summary:async signal=>validateSummary(await request('/api/v1/cash/receipts/current',undefined,signal)),
  async command(orderId,body,signal){check(id(body.operationId)&&cents(body.expectedRevision)&&actions.includes(body.action));const p=await request(path(orderId,'financial'),body,signal);const order=validateFinancial(p.order,orderId);check(p.appliedRevision===body.expectedRevision+1&&order.revision>=p.appliedRevision);return order},
  async preview(orderId,body,signal){check(body.action==='edit');const p=await request(path(orderId,'financial/preview'),body,signal);check(p.revision===body.expectedRevision&&cents(p.menuRevision)&&cents(p.subtotalCents)&&cents(p.totalCents)&&Number.isSafeInteger(p.balanceCents));return p}
 }
}
// EN: Commands refer only to original line IDs; new lines are added last. PT: Comandos referem IDs originais; novos itens são incluídos ao final.
export function buildEditInput(original,rows,note,reason){
 check(text(note)&&text(reason)&&reason.trim()&&Array.isArray(rows)&&rows.length>0&&rows.length<=100)
 const remove=[],change=[],personal=[],add=[];const seen=new Set()
 for(const row of rows){check(Number.isSafeInteger(row.qty)&&row.qty>0&&row.qty<=999);if(row.lineId){const l=original.lines.find(l=>l.id===row.lineId);check(l&&!seen.has(l.id));seen.add(l.id);if(row.qty!==l.qty)change.push({action:row.qty>l.qty?'increase':'decrease',input:{lineId:l.id,qty:Math.abs(row.qty-l.qty)}});if(row.custom){check(row.qty===l.qty&&row.custom.qty<=l.qty);personal.push({action:'personalize',input:{lineId:l.id,...row.custom}})}}else{check(id(row.productId));add.push({action:'add',input:{productId:row.productId,qty:row.qty,extras:row.extras??[],removal:row.removal??'',note:row.note??''}})}}
 for(const l of original.lines)if(!seen.has(l.id))remove.push({action:'remove',input:{lineId:l.id}})
 // EN: One personalization at a time avoids merged line IDs invalidating a later command. PT: Uma personalização por vez evita perder IDs por agrupamento.
 check(personal.length<=1);const commands=[...remove,...change,...personal,...add];check(commands.length<=100&&(commands.length>0||note.trim()!==original.note));return {commands,note:note.trim(),reason:reason.trim()}
}
// EN: Only explicit QA profile, never viewport or permission. PT: Perfil QA explícito, nunca resolução ou permissão.
export function deviceProfile(host,stored){return stored==='tablet'||host!=='127.0.0.1'&&host!=='localhost'&&host!=='[::1]'?'tablet':'desktop'}

// EN: Reconcile only own durable operation identity; advanced CAS revision prevents a late write.
// PT: Conciliar somente identidade própria durável; revisão CAS avançada impede gravação tardia.
export function reconcileOperation(detail,pending){
 if(!pending)return 'none';if(detail.ownOperations.some(r=>r.operationId===pending.operationId&&r.revision===pending.expectedRevision+1))return 'applied';if(detail.ownOperations.some(r=>r.operationId===pending.operationId))return 'unknown';return detail.revision>pending.expectedRevision?'conflict':'unknown';
}
