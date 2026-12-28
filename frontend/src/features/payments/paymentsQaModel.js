/* ERP COMPANY — FOODMANAGER
 * @file src/features/payments/paymentsQaModel.js
 * @module Pagamentos
 * @layer Domain
 * @description EN: Synthetic payment ledger and permissions / PT: Registro e permissões de pagamentos fictícios
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 */
import {initialOrdersQa,ordersQaTransition,projectOrders} from '../orders/ordersQaModel.js'
import {total,rights,visibleOrders,methods,available,badLine,snapshots} from '../pdv/previewModel.js'
export const terminals=['MQ-01','MQ-02','MQ-03','MQ-04']
export const due=o=>o.prep==='Cancelado'?0:Math.max(0,total(o)-(o.discount??0))
export const net=o=>o.payments.reduce((n,p)=>n+p.amount,0)-(o.refunds??[]).reduce((n,p)=>n+p.amount,0)
export const balance=o=>due(o)-net(o)
export const status=o=>balance(o)<0?'Devolução pendente':o.prep==='Cancelado'?'Regularizado':balance(o)===0?'Pago':net(o)>0?'Parcial':'Pendente'
export const refundLeft=(o,id)=>o.payments.find(p=>p.id===id)?.amount-(o.refunds??[]).filter(p=>p.receiptId===id).reduce((n,p)=>n+p.amount,0)
const manager=s=>['owner','manager'].includes(s.role)
const open=s=>s.scenario==='open'&&!s.unknown
export function permissions(s,o){const active=o.prep!=='Cancelado',pay=rights(s.role).pay,owner=manager(s),unpaid=o.payments.length===0;return {view:pay,receive:open(s)&&pay&&active&&balance(o)>0,correct:open(s)&&pay&&active,edit:open(s)&&pay&&active&&(o.prep!=='Entregue'&&o.prep!=='Pronto'||owner),discount:open(s)&&owner&&active,refund:open(s)&&owner&&balance(o)<0,cancel:open(s)&&active&&(owner||unpaid&&((o.prep==='Aguardando preparo'&&pay)||(o.prep==='Em preparação'&&s.role==='supervisor')))}}
const normalize=o=>({...o,payments:o.payments.map((p,i)=>({...p,id:p.id??i+1})),refunds:o.refunds??[],audit:o.audit??[],discount:o.discount??0})
export const initialPaymentsQa=(device,now)=>{const s=initialOrdersQa(device,now);return {...s,orders:s.orders.map(normalize)}}
export function projectPayments(s){return projectOrders(s).map(row=>{const o=s.orders.find(x=>x.id===row.id),p=permissions(s,o);return {...row,settled:balance(o)===0,payment:status(o),totalCents:p.view?due(o):null,discountCents:p.view?o.discount:null,canEdit:p.edit,canPay:p.receive,canViewPayment:p.view,financialActions:p}})}
const positive=n=>Number.isSafeInteger(n)&&n>0
const reason=a=>typeof a.reason==='string'&&a.reason.trim().length>0&&a.reason.trim().length<=500
const card=m=>['Crédito','Débito'].includes(m)
const validMethod=(a,amount)=>methods.includes(a.method)&&(a.method==='Dinheiro'?Number.isSafeInteger(a.tendered)&&a.tendered>=amount:a.checked===true&&(!card(a.method)||terminals.includes(a.terminal)))
const entry=(a,amount)=>({method:a.method,amount,tendered:a.method==='Dinheiro'?a.tendered:null,terminal:card(a.method)?a.terminal:null})
const record=(s,o,next,a,kind)=>({...s,orders:s.orders.map(x=>x.id===o.id?{...next,audit:[...o.audit,{kind,role:s.role,at:a.now,reason:a.reason?.trim()??'',before:{total:due(o),received:net(o),stage:o.prep,payments:o.payments,lines:o.lines,note:o.note},after:{total:due(next),received:net(next),stage:next.prep,payments:next.payments,lines:next.lines,note:next.note}}]}:x),notice:'Operação fictícia registrada.'})
// EN: Resolve edit intents against snapshots and catalog, never arbitrary input prices.
// PT: Resolver intenções de edição pelos snapshots e catálogo, nunca preços informados.
// EN: Resolve one line without modifying drafts or trusting input prices. PT: Resolver item sem alterar rascunhos ou confiar em preços informados.
export function resolveEditLine(s,o,item,nextId=0){
 if(!item||!Number.isSafeInteger(item.qty)||item.qty<1||item.qty>99)return null
 const old=item.id!==undefined?o.lines.find(l=>l.id===item.id):null
 if(item.id!==undefined&&!old)return null
 const p=s.products.find(p=>p.id===(old?.productId??item.productId))
 if(!old&&(!available(p)||!Number.isSafeInteger(p.priceCents)||p.priceCents<0))return null
 if(old&&item.qty>old.qty&&badLine(s,old))return null
 const custom=item.custom
 if(custom!==undefined){
  if(!p||!custom||typeof custom!=='object'||!custom.extras||typeof custom.extras!=='object'||Array.isArray(custom.extras)||typeof custom.removal!=='string'||custom.removal.length>500||typeof custom.note!=='string'||custom.note.length>500)return null
  if(Object.values(custom.extras).some(q=>!Number.isSafeInteger(q)||q<0||q>999))return null
  const extras=snapshots(s,p,custom.extras,old?.extras);if(!extras)return null
  if(extras.some(e=>!Number.isSafeInteger(e.price)||e.price<0)||old&&item.qty>old.qty&&extras.some(e=>!available(s.extras.find(x=>x.id===e.id))))return null
  return {...(old??{id:nextId,productId:p.id,name:p.name,price:p.priceCents}),qty:item.qty,extras,removal:custom.removal.trim(),note:custom.note.trim()}
 }
 return old?{...old,qty:item.qty}:{id:nextId,productId:p.id,name:p.name,price:p.priceCents,qty:item.qty,extras:[],removal:'',note:''}
}
export function resolveOrderEdit(s,o,items,note){
 if(!Array.isArray(items)||!items.length||items.length>500||typeof note!=='string'||note.length>500)return null
 const seen=new Set(),lines=[];let nextId=Math.max(0,...o.lines.map(l=>l.id))+1
 for(const item of items){
  if(!item||item.id!==undefined&&seen.has(item.id))return null
  const line=resolveEditLine(s,o,item,nextId);if(!line)return null
  if(item.id!==undefined)seen.add(item.id);else nextId++
  lines.push(line)
 }
 const candidate={...o,lines,note:note.trim()};const gross=total(candidate)
 return Number.isSafeInteger(gross)&&gross>=(o.discount??0)?candidate:null
}
// EN: This reducer is deliberately disconnected from the API. PT: Redutor deliberadamente desconectado da API.
export function paymentsQaTransition(s,a){
 if(a.type==='reset')return initialPaymentsQa(a.device,a.now)
 if(!a.type.startsWith('fin-')){
  if(['pay','qa-edit','prep'].includes(a.type))return s
  const next=ordersQaTransition(s,a);return next===s?s:{...next,orders:next.orders.map(o=>o.audit?o:normalize(o))}
 }
 const o=visibleOrders(s).find(x=>x.id===a.id);if(!o)return s
 const p=permissions(s,o),r=o.payments.find(x=>x.id===a.receiptId);let next
 switch(a.type){
 case 'fin-receive':if(!p.receive||!positive(a.amount)||a.amount>balance(o)||!validMethod(a,a.amount))return s;next={...o,payments:[...o.payments,{...entry(a,a.amount),id:Math.max(0,...o.payments.map(x=>x.id))+1}]};break
 case 'fin-correct':if(!p.correct||!r||!reason(a)||refundLeft(o,r.id)!==r.amount||!validMethod(a,r.amount)||a.method===r.method&&(!card(a.method)||a.terminal===r.terminal))return s;next={...o,payments:o.payments.map(x=>x.id===r.id?{...r,...entry(a,r.amount)}:x)};break
 case 'fin-edit':{if(!p.edit||!reason(a))return s;const items=a.items??(Array.isArray(a.quantities)&&a.quantities.length===o.lines.length?o.lines.map((l,i)=>({id:l.id,qty:a.quantities[i]})):null);next=resolveOrderEdit(s,o,items,a.note??o.note??'');if(!next)return s;break}
 case 'fin-discount':if(!p.discount||!reason(a)||!Number.isSafeInteger(a.amount)||a.amount<0||a.amount>total(o))return s;next={...o,discount:a.amount};break
 case 'fin-cancel':if(!p.cancel||!reason(a))return s;next={...o,prep:'Cancelado'};break
 case 'fin-refund':if(!p.refund||!r||!reason(a)||a.checked!==true||!positive(a.amount)||a.amount>Math.min(-balance(o),refundLeft(o,r.id)))return s;next={...o,refunds:[...o.refunds,{receiptId:r.id,method:r.method,amount:a.amount,role:s.role,reason:a.reason.trim()}]};break
 default:return s
 }
 return record(s,o,next,a,a.type)
}
