/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/productsApi.js
 * @module Products
 * @layer Service
 * @description EN: Same-origin product API / PT: API de produtos na mesma origem
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Distinct extra API contract / Contrato próprio da API de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Product API contract and errors / Contrato da API de produtos e erros
 */
const root='/api/v1/products'
export const validId=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v)
const rightKeys=['read','create','edit','classify','disable','enable','fillings','price']
const integer=v=>Number.isSafeInteger(v)&&v>=0
const positive=v=>integer(v)&&v>0
const str=v=>typeof v==='string'
const active=v=>typeof v==='boolean'
const availability=v=>['pending','available','next','manual'].includes(v)
const validAvailability=p=>availability(p.availability)&&(p.active||p.availability==='pending')
const validRef=v=>v===null||validId(v)
const isKind=v=>['prepared','beverage','other'].includes(v)
const unique=(rows,key)=>new Set(rows.map(x=>x[key])).size===rows.length
export function validateSnapshot(s){
  if(!s||!integer(s.revision)||!rightKeys.every(k=>active(s.rights?.[k]))||s.rights.read!==true||('extraRead' in s.rights&&!active(s.rights.extraRead))||!Array.isArray(s.rows)||!Array.isArray(s.categories)||!Array.isArray(s.fillings))throw new Error('Resposta de produtos inválida.')
  if(!s.categories.every(c=>c&&validId(c.id)&&str(c.name)&&active(c.active)&&(c.parentId===''||validId(c.parentId)))||!unique(s.categories,'id')||!s.fillings.every(f=>f&&validId(f.id)&&str(f.name)&&active(f.active))||!unique(s.fillings,'id'))throw new Error('Catálogo inválido.')
  if(!s.rows.every(p=>p&&validId(p.id)&&positive(p.code)&&positive(p.priceCents)&&positive(p.revision)&&str(p.name)&&str(p.description)&&active(p.active)&&validAvailability(p)&&isKind(p.kind)&&validId(p.categoryId)&&validRef(p.subcategoryId)&&validRef(p.fillingId)&& (p.kind==='beverage'?[p.beverage?.brand,p.beverage?.flavor,p.beverage?.volume].every(str):p.beverage===null))||!unique(s.rows,'id')||!unique(s.rows,'code'))throw new Error('Produtos inválidos.')
  return s
}
// EN: No retries or alternate data source. PT: Sem repetição automática ou fonte alternativa.
export function createProductsApi(send=globalThis.fetch){
  const request=makeRequest(send,validateSnapshot)
  const idPath=id=>{if(!validId(id))throw new Error('Identificador inválido.');return '/'+id}
  return {read:signal=>request('','GET',undefined,signal),create:(revision,value,signal)=>request('','POST',{revision,value},signal),edit:(id,revision,value,signal)=>request(idPath(id),'PATCH',{revision,value},signal),status:(id,revision,active,signal)=>request(idPath(id)+'/status','POST',{revision,active},signal),filling:(id,revision,value,signal)=>{if(id!==null&&!validId(id))throw new Error('Identificador inválido.');return request('/fillings','POST',{revision,id,value},signal)}}
}
function makeRequest(send,validate){
  async function request(path,method,body,signal){
    const response=await send(root+path,{method,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',signal:signal?AbortSignal.any([signal,AbortSignal.timeout(15000)]):AbortSignal.timeout(15000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})})
    if(response.status!==(method==='POST'&&['','/extras'].includes(path)?201:200))throw Object.assign(new Error('Operação não confirmada.'),{status:response.status})
    const payload=await response.json()
    if(payload?.success!==true)throw new Error('Resposta não confirmada.')
    return validate(payload.data)
  }
  return request
}
export function validateExtrasSnapshot(s){
  const keys=['read','create','edit','disable','enable','price']
  if(!s||!integer(s.revision)||!keys.every(k=>active(s.rights?.[k]))||s.rights.read!==true||!Array.isArray(s.rows)||!s.rows.every(p=>p&&validId(p.id)&&positive(p.code)&&positive(p.priceCents)&&positive(p.revision)&&str(p.name)&&str(p.description)&&active(p.active)&&validAvailability(p)&&p.saleUnit==='unit')||!unique(s.rows,'id')||!unique(s.rows,'code'))throw new Error('Resposta de acréscimos inválida.')
  return s
}
export function createExtrasApi(send=globalThis.fetch){
  const request=makeRequest(send,validateExtrasSnapshot)
  const path=id=>{if(!validId(id))throw new Error('Identificador inválido.');return '/extras/'+id}
  return {read:signal=>request('/extras','GET',undefined,signal),create:(revision,value,signal)=>request('/extras','POST',{revision,value},signal),edit:(id,revision,value,signal)=>request(path(id),'PATCH',{revision,value},signal),status:(id,revision,active,signal)=>request(path(id)+'/status','POST',{revision,active},signal)}
}

export function productError(error,mutation=false){
  if(error.status===401)return 'Sessão encerrada. Entre novamente.'
  if(error.status===403)return 'Permissão recusada. Consulte novamente para conferir seus acessos.'
  if(error.status===409)return 'Conflito de revisão, cadastro sem alterações ou referência em uso. Consulte novamente antes de repetir.'
  if(error.status===422)return 'Dados ou referências inválidos. Consulte novamente e revise os campos.'
  return mutation?'Resultado da gravação não confirmado. Consulte novamente e confira se a operação foi registrada antes de repetir.':'Não foi possível consultar os produtos. Tente novamente.'
}

// EN: Validate the restricted operational projection. PT: Validar a projeção operacional restrita.
export function validateMenuSnapshot(s){
  const keys=['read','disable','enable','extraDisable','extraEnable']
  if(!s||!integer(s.revision)||!keys.every(k=>active(s.rights?.[k]))||s.rights.read!==true||!Array.isArray(s.rows)||!unique(s.rows,'id')||!unique(s.rows,'code')||!s.rows.every(p=>p&&validId(p.id)&&positive(p.code)&&positive(p.priceCents)&&str(p.name)&&p.active===true&&availability(p.availability)&&['product','extra'].includes(p.kind)&&(p.kind==='extra'?p.productKind===null:isKind(p.productKind))&&[p.category,p.subcategory,p.filling,p.brand,p.flavor,p.volume].every(str)))throw new Error('Cardápio inválido.')
  return s
}
export function createMenuApi(send=globalThis.fetch){
  const request=makeRequest(send,validateMenuSnapshot)
  return {read:signal=>request('/menu','GET',undefined,signal),availability:(id,revision,kind,availability,signal)=>{
    if(!validId(id)||!integer(revision)||!['product','extra'].includes(kind)||!['available','next','manual'].includes(availability))throw new Error('Operação inválida.')
    return request('/menu/'+id+'/availability','POST',{revision,kind,availability},signal)
  }}
}
