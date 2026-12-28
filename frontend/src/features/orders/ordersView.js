/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/ordersView.js
 * @module Pedidos
 * @layer Domain
 * @description EN: Order presentation selectors / PT: Seletores de apresentação dos pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FIX | Refund pending differs from unpaid / Devolução pendente distinta de não pago
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | INIT | Orders UI / Interface de Pedidos
 */
export const stages=['Aguardando preparo','Em preparação','Pronto','Concluído','Cancelado']
export const modalities={salao:'Salão',viagem:'Viagem',delivery:'Delivery'}
// EN: Device role is a presentation preference, not authorization. PT: Perfil operacional é preferência visual, não autorização.
export const defaultModalities=device=>device==='tablet'?['delivery']:['salao','viagem']
export const scopeModalities=(rows,selected)=>selected===undefined?rows:rows.filter(o=>selected.includes(o.mode))
export const numberLabel=id=>'#'+String(id).padStart(3,'0')
export const inQueue=o=>stages.slice(0,2).includes(o.stage)
export const isActive=o=>!['Concluído','Cancelado'].includes(o.stage)||!o.settled
export const waiting=(o,now)=>Math.max(0,Math.floor((now-o.confirmedAt)/60000))
const unpaid=o=>!o.settled&&o.payment!=='Devolução pendente'
export const metrics=rows=>{const a=rows.filter(isActive);return {active:a.length,prep:a.filter(inQueue).length,ready:a.filter(o=>o.stage==='Pronto').length,unpaid:a.filter(unpaid).length}}
export function selectOrders(rows,{tab='active',metric='active',query='',mode='',stage='',payment='',sort='old'}={},now=0){
  const q=query.trim().toLocaleLowerCase('pt-BR')
  return rows.filter(o=>(tab==='history'?!isActive(o):isActive(o))&&
    (tab==='history'||metric==='active'||metric==='prep'&&inQueue(o)||metric==='ready'&&o.stage==='Pronto'||metric==='unpaid'&&unpaid(o))&&
    (!q||`${numberLabel(o.number)} ${o.customer??''}`.toLocaleLowerCase('pt-BR').includes(q))&&(!mode||o.mode===mode)&&(!stage||o.stage===stage)&&(!payment||o.payment===payment))
    .sort((a,b)=>sort==='new'?b.confirmedAt-a.confirmedAt||b.number-a.number:sort==='wait'?((inQueue(b)?waiting(b,now):0)-(inQueue(a)?waiting(a,now):0))||a.number-b.number:sort==='stage'?stages.indexOf(a.stage)-stages.indexOf(b.stage)||a.number-b.number:a.confirmedAt-b.confirmedAt||a.number-b.number)
}
export const nextAction=o=>o.stage==='Aguardando preparo'?{stage:'Em preparação',label:'Iniciar preparo'}:o.stage==='Em preparação'?{stage:'Pronto',label:'Marcar como pronto'}:o.stage==='Pronto'&&o.mode!=='delivery'?{stage:'Concluído',label:o.mode==='viagem'?'Confirmar retirada':'Confirmar atendimento'}:null
