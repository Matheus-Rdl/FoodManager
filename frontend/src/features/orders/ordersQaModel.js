/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/ordersQaModel.js
 * @module Pedidos
 * @layer Domain
 * @description EN: Isolated adapter for existing PDV laboratory / PT: Adaptador isolado do laboratório PDV
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | INIT | Orders UI / Interface de Pedidos
 */
import {initialState,transition,visibleOrders,total,paid,unit,rights,canOperate} from '../pdv/previewModel.js'
import {inQueue,nextAction} from './ordersView.js'

// EN: Fixtures and transitions never call the commercial API. PT: Exemplos e transições não chamam a API comercial.
function fixture(s,id,at,stage,mode='viagem',isPaid=false){
  const p=s.products[(id-37)%5],line={id:1,productId:p.id,name:p.name,price:p.priceCents,qty:1,extras:[],removal:'',note:''}
  return {id,mode,customer:{name:id===39?'':`Cliente QA ${id}`},note:'',lines:[line],payments:isPaid?[{method:'Pix',amount:line.price}]:[],prep:stage,confirmedAt:at}
}
export function initialOrdersQa(device,now){
  const s=initialState(device)
  const specs=[['Entregue','salao',false,50],['Pronto','viagem',true,46],['Aguardando preparo','salao',true,42],['Pronto','delivery',false,37],['Em preparação','viagem',true,24],['Aguardando preparo','salao',false,8]]
  return {...s,orders:specs.map(([stage,mode,pay,mins],i)=>fixture(s,37+i,now-mins*60000,stage,mode,pay)),nextOrder:43}
}
export function projectOrders(s){
  const r=rights(s.role)
  return visibleOrders(s).map(o=>({id:o.id,number:o.id,mode:o.mode,customer:r.details?o.customer.name:'',stage:o.prep==='Entregue'?'Concluído':o.prep,confirmedAt:o.confirmedAt??0,settled:paid(o)===total(o),payment:paid(o)===total(o)?'Pago':paid(o)>0?'Parcial':'Pendente',totalCents:r.pay?total(o):null,items:o.lines.map(l=>({id:l.id,name:l.name,qty:l.qty,extras:l.extras,removal:l.removal,note:l.note,totalCents:r.pay?unit(l)*l.qty:null})),note:o.note,canEdit:r.details&&paid(o)===0&&inQueue({stage:o.prep}),canPay:r.pay&&paid(o)<total(o),freshAt:o.freshAt??0}))
}
export function ordersQaTransition(s,a){
  if(a.type==='reset')return initialOrdersQa(a.device,a.now)
  if(a.type==='qa-arrival'){
    if(!canOperate(s)||s.scenario!=='open'||s.orders.length>=500)return s
    const mode=['salao','viagem','delivery'].includes(a.mode)?a.mode:'viagem';if(mode==='delivery'&&!rights(s.role).delivery)return s
    const o=fixture(s,s.nextOrder,a.now,'Aguardando preparo',mode)
    return {...s,nextOrder:s.nextOrder+1,orders:[...s.orders,{...o,freshAt:a.now}]}
  }
  if(a.type==='qa-stage'||a.type==='qa-edit'){
    if(!canOperate(s)||s.scenario==='conflict')return s
    const o=projectOrders(s).find(x=>x.id===a.id)
    if(!o)return s
    if(a.type==='qa-stage'){
      const allowed=nextAction(o)?.stage===a.stage||o.stage==='Aguardando preparo'&&a.stage==='Pronto'
      if(!allowed||!rights(s.role).details)return s
      return {...s,orders:s.orders.map(x=>x.id===o.id?{...x,prep:a.stage==='Concluído'?'Entregue':a.stage}:x)}
    }
    if(!o.canEdit||typeof a.reason!=='string'||!a.reason.trim()||!Array.isArray(a.quantities)||a.quantities.length!==o.items.length||a.quantities.some(n=>!Number.isSafeInteger(n)||n<1||n>99))return s
    return {...s,orders:s.orders.map(x=>x.id===o.id?{...x,lines:x.lines.map((l,i)=>({...l,qty:a.quantities[i]})),qaEditReason:a.reason.trim().slice(0,500)}:x)}
  }
  const next=transition(s,a)
  if(a.type==='confirm'&&next.orders.length>s.orders.length)return {...next,orders:next.orders.map(o=>o.id===s.nextOrder?{...o,prep:'Aguardando preparo',confirmedAt:a.now,freshAt:a.now}:o)}
  return next
}
