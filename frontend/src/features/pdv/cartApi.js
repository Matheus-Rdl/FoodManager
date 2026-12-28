/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/cartApi.js
 * @module PDV
 * @layer Service
 * @description EN: Validated volatile cart transport / PT: Transporte validado do carrinho temporário
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Cart HTTP contract / Contrato HTTP do carrinho
 */
export const modes=['dineIn','takeaway','delivery']
const root='/api/v1/pdv/workspaces'
const id=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const integer=v=>Number.isSafeInteger(v)&&v>=0
const positive=v=>integer(v)&&v>0
const text=v=>typeof v==='string'&&v.length<=500
const bool=v=>typeof v==='boolean'
const distinct=(rows,key)=>new Set(rows.map(key)).size===rows.length
const invalid=()=>{throw new Error('Resposta do carrinho não confirmada.')}
const check=v=>{if(!v)invalid()}
// EN: Prices are returned by the server, never accepted as command inputs. Verify arithmetic only to reject malformed projections.
// PT: Preços retornam do servidor, nunca entram nos comandos. Conferir aritmética apenas para recusar projeções inválidas.
export function validateWorkspace(w){
  check(w&&id(w.id)&&integer(w.revision)&&integer(w.catalogRevision)&&bool(w.closed)&&w.salesEnabled===false&&Array.isArray(w.allowedModes)&&w.allowedModes.length>0&&w.allowedModes.every(m=>modes.includes(m))&&distinct(w.allowedModes,x=>x)&&Array.isArray(w.drafts)&&w.drafts.length<=10&&(!w.closed||w.drafts.length===0)&&Array.isArray(w.invalidatedDrafts)&&w.invalidatedDrafts.every(d=>d&&id(d.id)&&d.reason==='modeDenied'))
  for(const d of w.drafts){
    check(d&&id(d.id)&&w.allowedModes.includes(d.mode)&&d.deliveryFeeCents===null&&integer(d.itemsSubtotalCents)&&bool(d.blocked)&&Array.isArray(d.lines)&&d.lines.length<=100)
    for(const l of d.lines){
      check(l&&id(l.id)&&id(l.productId)&&positive(l.code)&&text(l.name)&&l.name.length>0&&['prepared','beverage','other'].includes(l.productKind)&&positive(l.baseCents)&&positive(l.qty)&&l.qty<=999&&positive(l.unitCents)&&positive(l.lineCents)&&text(l.removal)&&text(l.note)&&bool(l.blocked)&&bool(l.priceChanged)&&Array.isArray(l.extras)&&l.extras.length<=99)
      check(l.extras.every(e=>e&&id(e.id)&&text(e.name)&&positive(e.priceCents)&&positive(e.qty)&&e.qty<=99)&&distinct(l.extras,e=>e.id+':'+e.priceCents)&&l.extras.reduce((s,e)=>s+e.qty,0)<=99&&new Set(l.extras.map(e=>e.id)).size<=20&&(!l.extras.length||l.productKind==='prepared'))
      check(l.extras.every(e=>integer(e.priceCents*e.qty))&&l.unitCents===l.extras.reduce((s,e)=>s+e.priceCents*e.qty,l.baseCents)&&l.lineCents===l.unitCents*l.qty)
    }
    check(distinct(d.lines,l=>l.id)&&d.lines.reduce((s,l)=>s+l.qty,0)<=999&&d.itemsSubtotalCents===d.lines.reduce((s,l)=>s+l.lineCents,0)&&d.blocked===d.lines.some(l=>l.blocked))
  }
  check(distinct(w.drafts,d=>d.id))
  // EN: Project only known fields; never keep unexpected server fields. PT: Manter apenas campos conhecidos.
  return {id:w.id,revision:w.revision,catalogRevision:w.catalogRevision,closed:w.closed,allowedModes:[...w.allowedModes],invalidatedDrafts:w.invalidatedDrafts.map(d=>({id:d.id,reason:d.reason})),salesEnabled:false,paymentReceive:w.paymentReceive===true,drafts:w.drafts.map(d=>({id:d.id,mode:d.mode,itemsSubtotalCents:d.itemsSubtotalCents,deliveryFeeCents:null,blocked:d.blocked,lines:d.lines.map(l=>({id:l.id,productId:l.productId,code:l.code,name:l.name,productKind:l.productKind,baseCents:l.baseCents,qty:l.qty,unitCents:l.unitCents,lineCents:l.lineCents,removal:l.removal,note:l.note,blocked:l.blocked,priceChanged:l.priceChanged,extras:l.extras.map(e=>({id:e.id,name:e.name,priceCents:e.priceCents,qty:e.qty}))}))}))}
}
const fields={createDraft:['mode'],deleteDraft:['draftId'],changeMode:['draftId','mode'],add:['draftId','productId','qty','extras','removal','note'],increase:['draftId','lineId','qty'],decrease:['draftId','lineId','qty'],remove:['draftId','lineId'],clear:['draftId'],personalize:['draftId','lineId','qty','extras','removal','note'],close:[]}
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))
export function validateCommand(body){
  check(exact(body,['operationId','expectedRevision','action','input'])&&id(body.operationId)&&integer(body.expectedRevision)&&Object.hasOwn(fields,body.action)&&exact(body.input,fields[body.action]))
  for(const [k,v] of Object.entries(body.input))check(k==='extras'?Array.isArray(v)&&v.length<=20&&v.every(e=>exact(e,['id','qty'])&&id(e.id)&&positive(e.qty)&&e.qty<=99):k.endsWith('Id')?id(v):k==='qty'?positive(v)&&v<=999:k==='mode'?modes.includes(v):text(v))
  return body
}
export function createCartApi(send=(...args)=>fetch(...args)){
  const path=v=>{check(id(v));return '/'+v}
  async function request(url,method,body,signal){
    const response=await send(root+url,{method,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
    if(response.status!==(method==='POST'&&url===''?201:200))throw Object.assign(new Error('Carrinho não confirmado.'),{status:response.status})
    const payload=await response.json();check(payload?.success===true);return payload.data
  }
  function workspace(data,expected){const w=validateWorkspace(data);check(!expected||w.id===expected);return w}
  function result(data,w,op){check(data?.receipt?.operationId===op&&integer(data.receipt.appliedRevision));const view=workspace(data.workspace,w);check(data.receipt.appliedRevision<=view.revision);return {receipt:{operationId:op,appliedRevision:data.receipt.appliedRevision},workspace:view}}
  return {
    create:async(c,signal)=>{check(id(c));return workspace(await request('','POST',{correlationId:c},signal))},
    creation:async(c,signal)=>workspace(await request('/creation'+path(c),'GET',undefined,signal)),
    read:async(w,signal)=>workspace(await request(path(w),'GET',undefined,signal),w),
    command:async(w,body,signal)=>result(await request(path(w)+'/commands','POST',validateCommand(body),signal),w,body.operationId),
    receipt:async(w,op,signal)=>result(await request(path(w)+'/operations'+path(op),'GET',undefined,signal),w,op)
  }
}
