/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/regionsModel.js
 * @module Delivery
 * @layer Domain
 * @description EN: In-memory region editor and validation / PT: Editor de regiões em memória e validação
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Region frontend model / Modelo frontend de regiões
 */
// EN: Values are integer cents. No storage, network or operational authority.
// PT: Valores em centavos inteiros. Sem armazenamento, rede ou autoridade operacional.
export const money = cents => new Intl.NumberFormat('pt-BR', {style:'currency',currency:'BRL'}).format(cents/100)
export const decimal = cents => (cents/100).toFixed(2).replace('.',',')
const normalize = value => String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g,' ')
export function parseCents(value) {
  const text=String(value??'').trim()
  if(!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(text)) return null
  const [whole,fraction='']=text.split(/[.,]/)
  return Number(whole)*100+Number(fraction.padEnd(2,'0'))
}
export function initialRegions() {
  return {nextId:6, regions:[
    {id:1,name:'Bairro Exemplo Norte',sub:'',feeCents:700,active:true},
    {id:2,name:'Bairro Exemplo Sul',sub:'Rua Exemplo A',feeCents:1000,active:true},
    {id:3,name:'Bairro Exemplo Sul',sub:'Rua Exemplo B',feeCents:1300,active:true},
    {id:4,name:'Região Exemplo Leste',sub:'',feeCents:800,active:true},
    {id:5,name:'Região Exemplo Oeste',sub:'',feeCents:1500,active:false},
  ],minimum:{enabled:false,cents:3000},history:[]}
}
export function draftOf(record) {
  return record?{name:record.name,sub:record.sub,fee:decimal(record.feeCents),active:record.active}:{name:'',sub:'',fee:'',active:true}
}
export function validateRegion(draft) {
  const errors={};const name=String(draft?.name??'').trim().replace(/\s+/g,' '),sub=String(draft?.sub??'').trim().replace(/\s+/g,' '),feeCents=parseCents(draft?.fee)
  if(!name||name.length>120)errors.name='Informe o bairro ou região (até 120 caracteres).'
  if(sub.length>120)errors.sub='Informe até 120 caracteres.'
  if(feeCents===null)errors.fee='Informe uma taxa válida, com até dois decimais.'
  if(typeof draft?.active!=='boolean')errors.active='Selecione a situação.'
  return {errors,value:{name,sub,feeCents,active:draft?.active}}
}
export function duplicates(regions,name,excludedId=null) {
  const key=normalize(name)
  return key?regions.filter(r=>r.id!==excludedId&&normalize(r.name)===key):[]
}
export function filteredRegions(regions,query='',status='all') {
  const q=normalize(query)
  return regions.filter(r=>(status==='all'||(status==='active'&&r.active)||(status==='inactive'&&!r.active))&&normalize(`${r.name} ${r.sub}`).includes(q))
}
export function saveRegion(state,draft,id,{confirmDuplicate=false,confirmFee=false,at}={}) {
  const {errors,value}=validateRegion(draft)
  if(Object.keys(errors).length)throw Error('Revise os campos destacados.')
  const old=id==null?null:state.regions.find(r=>r.id===id)
  if(id!=null&&!old)throw Error('Região não encontrada.')
  if(duplicates(state.regions,value.name,id).length&&!confirmDuplicate)throw Error('Confirme a possível duplicidade.')
  if(old&&old.feeCents!==value.feeCents&&!confirmFee)throw Error('Confirme a alteração da taxa.')
  const record={id:old?.id??state.nextId,...value}
  if(old&&Object.keys(record).every(k=>record[k]===old[k]))return state
  return {...state,nextId:old?state.nextId:state.nextId+1,regions:old?state.regions.map(r=>r.id===id?record:r):[...state.regions,record],history:[{type:old?'edit':'create',id:record.id,from:old?{...old}:null,to:{...record},at},...state.history]}
}
export function saveMinimum(state,enabled,amount,at) {
  if(typeof enabled!=='boolean')throw Error('Configuração inválida.')
  const cents=parseCents(amount)
  if(enabled&&(cents===null||cents===0))throw Error('Informe um valor mínimo maior que zero.')
  const value={enabled,cents:enabled?cents:state.minimum.cents}
  if(value.enabled===state.minimum.enabled&&value.cents===state.minimum.cents)return state
  return {...state,minimum:value,history:[{type:'minimum',from:{...state.minimum},to:{...value},at},...state.history]}
}
export function qaAllowed(mode,dev,hostname) {
  return mode==='qa-delivery'&&dev===true&&hostname==='127.0.0.1'
}
