/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/ordersApi.js
 * @module Orders
 * @layer Service
 * @description EN: Validated order transport / PT: Transporte validado de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FIX | Project server cancellation right / Projetar direito de cancelamento do servidor
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Persistent order API / API de pedidos persistentes
 */
const root='/api/v1/orders'
const id=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const int=v=>Number.isSafeInteger(v)&&v>=0
const text=v=>typeof v==='string'&&v.length<=500
const check=v=>{if(!v)throw new Error('Resposta de Pedidos não confirmada.')}
const states={awaiting:'Aguardando preparo',preparing:'Em preparação',ready:'Pronto',completed:'Concluído',cancelled:'Cancelado'}
const modes={dineIn:'salao',takeaway:'viagem',delivery:'delivery'}
const payments={unpaid:'Pendente',partial:'Parcial',paid:'Pago',refundPending:'Devolução pendente'}
const actions={'Em preparação':'start',Pronto:'ready','Concluído':'complete'}
const own=(o,k)=>Object.hasOwn(o,k)
export const orderAction=stage=>actions[stage]
export function projectOrder(o){
  check(o&&id(o.id)&&int(o.number)&&o.number>0&&typeof o.shift==='string'&&o.shift.length>0&&/^\d{4}-\d{2}-\d{2}$/.test(o.date)&&own(modes,o.mode)&&own(states,o.state)&&own(payments,o.payment)&&int(o.revision)&&int(o.createdAt)&&int(o.updatedAt)&&o.updatedAt>=o.createdAt&&text(o.customerName)&&text(o.note??'')&&typeof o.active==='boolean'&&o.active===(!['completed','cancelled'].includes(o.state)||o.payment!=='paid')&&Array.isArray(o.lines)&&o.lines.length>0&&o.lines.length<=100&&['start','ready','complete'].every(k=>typeof o.rights?.[k]==='boolean'))
  const financial=own(o,'totalCents'),discount=o.discountCents??0;check(!financial||int(o.totalCents)&&int(o.receivedCents)&&int(discount)&&(o.payment==='refundPending'?o.receivedCents>o.totalCents:o.payment==='paid'?o.receivedCents===o.totalCents:o.payment==='partial'?o.receivedCents>0&&o.receivedCents<o.totalCents:o.receivedCents===0&&o.totalCents>0));check(o.paymentAccess!==true||financial)
  const items=o.lines.map(l=>{check(l&&id(l.id)&&int(l.qty)&&l.qty>0&&text(l.name)&&text(l.note)&&text(l.removal)&&Array.isArray(l.extras)&&(!financial||int(l.lineCents)));return {id:l.id,qty:l.qty,name:l.name,note:l.note,removal:l.removal,totalCents:financial?l.lineCents:null,extras:l.extras.map(e=>{check(e&&id(e.id)&&int(e.qty)&&e.qty>0&&text(e.name));return {id:e.id,qty:e.qty,name:e.name}})}})
  check(new Set(items.map(l=>l.id)).size===items.length&&(!financial||(o.state==='cancelled'?o.totalCents===0:items.reduce((sum,l)=>sum+l.totalCents,0)-discount===o.totalCents)))
  return {id:o.id,number:o.number,shift:o.shift,date:o.date,mode:modes[o.mode],stage:states[o.state],payment:(o.state==='cancelled'||financial&&o.totalCents===0)&&o.payment==='paid'?'Regularizado':payments[o.payment],settled:o.payment==='paid',confirmedAt:o.createdAt,revision:o.revision,customer:o.customerName,note:o.note??'',items,totalCents:financial?o.totalCents:null,rights:{start:o.rights.start,ready:o.rights.ready,complete:o.rights.complete},canEdit:o.financialEdit===true&&o.paymentAccess===true,canPay:false,canViewPayment:o.paymentAccess===true,financialActions:{cancel:o.paymentAccess===true&&o.financialCancel===true&&o.state!=='cancelled'},freshAt:0}
}
export function createOrdersApi(send=(...args)=>fetch(...args)){
  async function request(path,method,body,signal,status=200){
    const response=await send(root+path,{method,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
    if(response.status!==status)throw Object.assign(new Error('Operação de Pedidos não confirmada.'),{status:response.status})
    const p=await response.json();check(p?.success===true);return p.data
  }
  return {
    async list(signal){
      let cursor=0,shift,date,serverNow;const rows=[],ids=new Set()
      // EN: Bounded pagination, reject partial/inconsistent snapshots. PT: Paginação limitada, recusar projeção parcial ou divergente.
      for(let page=0;page<200;page++){
        const p=await request('/current/'+cursor,'GET',undefined,signal);check(p&&typeof p.shift==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&Array.isArray(p.orders)&&p.orders.length<=50&&int(p.serverNow))
        serverNow=p.serverNow;if(page===0){shift=p.shift;date=p.date}check(p.shift===shift&&p.date===date)
        for(const raw of p.orders){const o=projectOrder(raw);check(o.shift===shift&&o.date===date&&o.number>cursor&&!ids.has(o.id));ids.add(o.id);rows.push(o);cursor=o.number}
        if(p.next===null)return {shift,date,serverNow,orders:rows}
        check(p.orders.length===50&&p.next===cursor)
      }
      throw Error('Limite de consulta excedido; atualização não confirmada.')
    },
    async confirm(b,signal){check(b&&id(b.workspaceId)&&id(b.draftId)&&id(b.operationId)&&int(b.expectedRevision)&&text(b.customerName)&&b.customerName.length<=128&&(!own(b,'note')||text(b.note)));const o=projectOrder((await request('/confirm','POST',{workspaceId:b.workspaceId,draftId:b.draftId,operationId:b.operationId,expectedRevision:b.expectedRevision,customerName:b.customerName,...(b.note?{note:b.note}:{})},signal,201)).order);check(o.id===b.draftId);return o},
    async receipt(draftId,signal){check(id(draftId));const o=projectOrder(await request('/confirmation/'+draftId,'GET',undefined,signal));check(o.id===draftId);return o},
    async command(o,stage,operationId,signal){const action=orderAction(stage);check(id(o.id)&&int(o.revision)&&id(operationId)&&action&&o.rights[action]);const data=await request('/'+o.id+'/commands','POST',{operationId,expectedRevision:o.revision,action},signal);const result=projectOrder(data.order);check(result.id===o.id&&int(data.appliedRevision)&&data.appliedRevision===o.revision+1&&result.revision>=data.appliedRevision);return result}
  }
}
