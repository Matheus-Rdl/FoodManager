/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/ordersApi.js
 * @module Orders
 * @layer Service
 * @description EN: Validated order transport / PT: Transporte validado de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.4
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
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
  return {id:o.id,number:o.number,shift:o.shift,date:o.date,mode:modes[o.mode],stage:states[o.state],payment:(o.state==='cancelled'||financial&&o.totalCents===0)&&o.payment==='paid'?'Regularizado':payments[o.payment],settled:o.payment==='paid',confirmedAt:o.createdAt,revision:o.revision,customer:o.customerName,note:o.note??'',items,totalCents:financial?o.totalCents:null,rights:{start:o.rights.start,ready:o.rights.ready,complete:o.rights.complete},canEdit:o.financialEdit===true&&o.paymentAccess===true,canPay:false,printingAccess:o.printingAccess===true,canViewPayment:o.paymentAccess===true,financialActions:{cancel:o.paymentAccess===true&&o.financialCancel===true&&o.state!=='cancelled'},freshAt:0}
}
const printEvents=['original','change','cancel'],printVias=['kitchen','customer'],printStates=['pendingIntegration','pending','reserved','sending','accepted','failed','uncertain','cancelled'];
const eventValid=r=>r&&printEvents.includes(r.event)&&int(r.eventRevision);
const validResolution=j=>j.resolution===undefined||['failed','uncertain'].includes(j.state)&&['found','missing'].includes(j.resolution);
const validDecision=r=>r.decision===undefined?r.targetOperationId===undefined:['found','missing','unknown'].includes(r.decision)&&(r.targetOperationId===null||id(r.targetOperationId))&&r.items?.length===1&&r.items[0]?.kind===(r.decision==='missing'?'recovery':'conference')&&(r.decision==='found'?['pendingIntegration','confirmedFound'].includes(r.items[0].state):r.decision==='unknown'?['failed','uncertain'].includes(r.items[0].state):printStates.includes(r.items[0].state));
const validManual=r=>eventValid(r)&&id(r.operationId)&&int(r.at)&&typeof r.actor==='string'&&(r.reason===undefined||text(r.reason))&&Array.isArray(r.items)&&r.items.length>0&&r.items.length<=2&&new Set(r.items.map(i=>i.via)).size===r.items.length&&r.items.every(i=>printVias.includes(i.via)&&['firstManual','reprint','recovery','conference'].includes(i.kind)&&(printStates.includes(i.state)||i.kind==='conference'&&i.state==='confirmedFound')&&validResolution(i))&&validDecision(r)&&((r.decision!==undefined)||r.items.every(i=>['firstManual','reprint'].includes(i.kind)));
export function projectPrinting(p,orderId){check(p&&p.orderId===orderId&&int(p.orderRevision)&&typeof p.canRequest==='boolean'&&typeof p.canRecover==='boolean'&&typeof p.canCustomer==='boolean'&&Array.isArray(p.automatic)&&p.automatic.length<=200&&p.automatic.every(j=>eventValid(j)&&printVias.includes(j.via)&&printStates.includes(j.state)&&int(j.attempts)&&int(j.createdAt)&&validResolution(j))&&Array.isArray(p.outbox)&&p.outbox.every(j=>eventValid(j)&&Array.isArray(j.vias)&&j.vias.every(v=>printVias.includes(v)))&&Array.isArray(p.manual)&&p.manual.length<=100&&p.manual.every(validManual)&&new Set(p.manual.map(r=>r.operationId)).size===p.manual.length);check(p.canCustomer||!p.automatic.some(j=>j.via==='customer')&&!p.manual.some(r=>r.items.some(i=>i.via==='customer'))&&!p.outbox.some(j=>j.vias.includes('customer')));return p}
// EN: Eligibility is only a UI hint; the server rechecks all rights and durable states.
// PT: Elegibilidade é apenas indicação visual; servidor revalida direitos e estados duráveis.
export function printingChoices(p){
  const key=r=>JSON.stringify([r.event,r.eventRevision]),events=new Map();for(const r of [...p.automatic,...p.outbox,...p.manual])events.set(key(r),{event:r.event,eventRevision:r.eventRevision});
  return [...events.values()].sort((a,b)=>b.eventRevision-a.eventRevision).map(e=>({...e,vias:printVias.filter(v=>v==='kitchen'||p.canCustomer).map(v=>{
    const auto=p.automatic.find(j=>key(j)===key(e)&&j.via===v),last=p.manual.filter(j=>key(j)===key(e)&&j.items.some(i=>i.via===v&&i.kind!=='conference')).at(-1),pending=p.outbox.some(j=>key(j)===key(e)),attempt=last?.items.find(i=>i.via===v)??auto;
    const targetOperationId=last?.operationId??null;
    const conferencePending=p.manual.some(r=>key(r)===key(e)&&r.decision==='found'&&r.targetOperationId===targetOperationId&&r.items.some(i=>i.via===v&&i.state==='pendingIntegration'));
    const state=conferencePending?'pendingIntegration':attempt?.resolution==='found'?'confirmedFound':attempt?.state??(pending?'pendingIntegration':'notRequested');
    const first=v==='customer'&&e.event!=='original'&&p.automatic.some(j=>key(j)===key(e)&&j.via==='kitchen');
    return {via:v,state,enabled:p.canRequest&&!pending&&(state==='accepted'||state==='confirmedFound'||state==='notRequested'&&first),recoverable:p.canRecover&&!pending&&!conferencePending&&!attempt?.resolution&&['failed','uncertain'].includes(state),targetOperationId};
  })}));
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
    async printing(orderId,signal){check(id(orderId));const p=await request('/'+orderId+'/printing','GET',undefined,signal);return projectPrinting(p,orderId)},
    async print(orderId,b,signal){check(id(orderId)&&id(b.operationId)&&int(b.expectedRevision)&&printEvents.includes(b.event)&&int(b.eventRevision)&&Array.isArray(b.vias)&&b.vias.length>0&&b.vias.length<=2&&new Set(b.vias).size===b.vias.length&&b.vias.every(v=>printVias.includes(v))&&text(b.reason)&&b.reason.trim()&&b.reason.length<=250);const p=await request('/'+orderId+'/printing','POST',{operationId:b.operationId,expectedRevision:b.expectedRevision,event:b.event,eventRevision:b.eventRevision,vias:b.vias,reason:b.reason},signal);check(validManual(p)&&p.operationId===b.operationId&&p.event===b.event&&p.eventRevision===b.eventRevision&&p.items.length===b.vias.length&&b.vias.every(v=>p.items.some(i=>i.via===v)));return p},
    async recoverPrint(orderId,b,signal){check(id(orderId)&&id(b.operationId)&&int(b.expectedRevision)&&printEvents.includes(b.event)&&int(b.eventRevision)&&printVias.includes(b.via)&&(b.targetOperationId===null||id(b.targetOperationId))&&['failed','uncertain'].includes(b.expectedState)&&['found','missing','unknown'].includes(b.decision)&&text(b.reason)&&b.reason.trim()&&b.reason.length<=250);const p=await request('/'+orderId+'/printing/recovery','POST',{operationId:b.operationId,expectedRevision:b.expectedRevision,event:b.event,eventRevision:b.eventRevision,via:b.via,targetOperationId:b.targetOperationId,expectedState:b.expectedState,decision:b.decision,reason:b.reason},signal);check(validManual(p)&&p.operationId===b.operationId&&p.event===b.event&&p.eventRevision===b.eventRevision&&p.decision===b.decision&&p.targetOperationId===b.targetOperationId&&p.items.length===1&&p.items[0].via===b.via);return p},
    async confirm(b,signal){check(b&&id(b.workspaceId)&&id(b.draftId)&&id(b.operationId)&&int(b.expectedRevision)&&text(b.customerName)&&b.customerName.length<=128&&(!own(b,'note')||text(b.note)));const o=projectOrder((await request('/confirm','POST',{workspaceId:b.workspaceId,draftId:b.draftId,operationId:b.operationId,expectedRevision:b.expectedRevision,customerName:b.customerName,...(b.note?{note:b.note}:{})},signal,201)).order);check(o.id===b.draftId);return o},
    async receipt(draftId,signal){check(id(draftId));const o=projectOrder(await request('/confirmation/'+draftId,'GET',undefined,signal));check(o.id===draftId);return o},
    async command(o,stage,operationId,signal){const action=orderAction(stage);check(id(o.id)&&int(o.revision)&&id(operationId)&&action&&o.rights[action]);const data=await request('/'+o.id+'/commands','POST',{operationId,expectedRevision:o.revision,action},signal);const result=projectOrder(data.order);check(result.id===o.id&&int(data.appliedRevision)&&data.appliedRevision===o.revision+1&&result.revision>=data.appliedRevision);return result}
  }
}
