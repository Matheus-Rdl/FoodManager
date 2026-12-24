/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/previewModel.js
 * @module Frontend
 * @layer Domain
 * @description EN: Isolated PDV state and fixtures / PT: Estado e exemplos isolados do PDV
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.2 | Matheus Rodrigues | FEAT | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | Isolated tablet visual lab / Laboratório visual isolado do tablet
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | PDV preview state / Estado da prévia PDV
 */
import {initialPreview as catalog} from '../products/previewModel.js'
import {normalized,codeLabel} from '../products/productDisplay.js'
export {money,statusText,codeLabel} from '../products/productDisplay.js'
// EN: All values and identifiers below are synthetic, not a server contract.
// PT: Todos os valores e identificadores abaixo são fictícios, não um contrato do servidor.
export const profiles={owner:'Proprietário',manager:'Gestor',supervisor:'Gerente',reception:'Recepção',attendant:'Atendente',denied:'Sem direito de vendas'}
export const scenarios={open:'Caixa aberto',closed:'Caixa fechado',requested:'Abertura solicitada',checking:'Em conferência',offline:'Sem conexão',expired:'Sessão expirada',uncertain:'Resposta perdida na confirmação',paymentUnknown:'Resposta perdida no pagamento',conflict:'Conflito de revisão'}
export const modes={salao:'Salão',viagem:'Viagem',delivery:'Delivery'}
export const methods=['Dinheiro','Pix','Crédito','Débito']
export const rights=role=>({operate:Object.hasOwn(profiles,role)&&role!=='denied',delivery:['owner','manager','supervisor','reception'].includes(role),pay:['owner','manager','supervisor','reception'].includes(role),details:['owner','manager','supervisor','reception'].includes(role),configure:['owner','manager'].includes(role)})
const permitted=(s,mode)=>rights(s.role).operate&&(mode!=='delivery'||rights(s.role).delivery)&&Object.hasOwn(modes,mode)
const draft=(s,id)=>({id,mode:permitted(s,s.preferences[s.device])?s.preferences[s.device]:'salao',customer:{name:'',phone:'',address:'',number:'',district:'',complement:'',reference:''},note:'',lines:[]})
export function initialState(device='computer'){const c=catalog();c.extras[3].availability='manual';const s={...c,role:'owner',device:device==='tablet'?'tablet':'computer',preferences:{computer:'salao',tablet:'delivery'},scenario:'open',active:1,nextDraft:2,nextLine:1,nextOrder:1,drafts:[],orders:[],notice:'',unknown:null};return {...s,drafts:[draft(s,1)]}}
export const current=s=>s.drafts.find(d=>d.id===s.active)
export const available=p=>!!p?.active&&p.availability==='available'
export const unit=line=>line.price+line.extras.reduce((sum,x)=>sum+x.price*x.qty,0)
export const total=d=>d.lines.reduce((sum,l)=>sum+unit(l)*l.qty,0)
export const count=d=>d.lines.reduce((sum,l)=>sum+l.qty,0)
export const paid=o=>o.payments.reduce((sum,p)=>sum+p.amount,0)
export const canOperate=s=>rights(s.role).operate&&['open','uncertain','paymentUnknown','conflict'].includes(s.scenario)&&!s.unknown
export const badLine=(s,l)=>!available(s.products.find(p=>p.id===l.productId))||l.extras.some(e=>!available(s.extras.find(x=>x.id===e.id)))
export const canConfirm=s=>{const d=current(s);return canOperate(s)&&!!d?.lines.length&&permitted(s,d.mode)&&!d.lines.some(l=>badLine(s,l))&&(d.mode!=='delivery'||['name','phone','address','number','district'].every(k=>d.customer[k].trim()))}
export const visibleOrders=s=>rights(s.role).operate&&!['expired','offline'].includes(s.scenario)?s.orders.filter(o=>permitted(s,o.mode)):[]
export function filterProducts(products,{query='',category='',detail='',sort='name'}={}){const q=normalized(query);return products.filter(p=>p.active&&(!category||p.category===category)&&(!detail||[p.filling,p.brand].includes(detail))&&(!q||normalized([p.name,codeLabel(p.code),p.category,p.filling,p.brand,p.flavor,p.volume].join(' ')).includes(q))).sort((a,b)=>sort==='code'?a.code-b.code:a.name.localeCompare(b.name,'pt-BR')||a.code-b.code)}
// EN: Group filtered rows by registered category and primary filling/brand, without copying products or changing their codes.
// PT: Agrupa resultados por categoria cadastrada e recheio principal/marca, sem duplicar produtos ou alterar códigos.
export function groupProducts(rows, catalog=rows){
  const categoryOf=p=>p.category||''
  const detailOf=p=>p.category==='Bebidas'||p.brand?{kind:'brand',value:p.brand||''}:{kind:'filling',value:p.filling||''}
  const detailKey=p=>{const {kind,value}=detailOf(p);return JSON.stringify([kind,value])}
  const ranks=new Map()
  for(const p of catalog){if(!p.active)continue;const key=JSON.stringify([categoryOf(p),detailKey(p)]);ranks.set(key,Math.min(ranks.get(key)??Infinity,p.code))}
  const categories=new Map()
  for(const p of rows){
    if(!p.active)continue
    const category=categoryOf(p),key=detailKey(p),{kind,value}=detailOf(p)
    if(!categories.has(category))categories.set(category,{key:category,label:category||'Sem categoria',details:new Map()})
    const group=categories.get(category)
    if(!group.details.has(key))group.details.set(key,{key,label:value||(kind==='brand'?'Sem marca informada':'Sem recheio informado'),rows:[],rank:ranks.get(JSON.stringify([category,key]))??p.code})
    group.details.get(key).rows.push(p)
  }
  const known=['Salgados','Doces','Bebidas']
  const priority=key=>{const i=known.indexOf(key);return i===-1?known.length:i}
  const byName=(a,b)=>a.name.localeCompare(b.name,'pt-BR')||a.code-b.code
  return [...categories.values()].sort((a,b)=>priority(a.key)-priority(b.key)||a.label.localeCompare(b.label,'pt-BR')).map(g=>({key:g.key,label:g.label,details:[...g.details.values()].sort((a,b)=>a.rank-b.rank||a.label.localeCompare(b.label,'pt-BR')).map(({key,label,rows})=>({key,label,rows:rows.sort(byName)}))}))
}
export function parseCents(value){const v=String(value).trim();if(!/^\d{1,7}(?:[,.]\d{1,2})?$/.test(v))return null;const [a,b='']=v.replace(',','.').split('.');return Number(a)*100+Number(b.padEnd(2,'0'))}
const validQty=n=>Number.isSafeInteger(n)&&n>0&&n<=999 // EN: QA bound only. PT: Limite apenas da demonstração.
const text=v=>String(v??'').trim().slice(0,500)
const key=l=>JSON.stringify([l.productId,l.price,l.removal,l.note,l.extras.map(e=>[e.id,e.price,e.qty]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)))])
function merge(lines,line){const found=lines.find(l=>key(l)===key(line));return found?lines.map(l=>l===found?{...l,qty:l.qty+line.qty}:l):[...lines,line]}
const withDraft=(s,d)=>({...s,drafts:s.drafts.map(x=>x.id===d.id?d:x)})
const message=(s,notice)=>({...s,notice})
function fresh(s){const d=draft(s,s.nextDraft);return {...s,active:d.id,nextDraft:d.id+1,drafts:[...s.drafts,d]}}
function snapshots(s,product,requested,old=[]){const result=[];for(const [id,qty] of Object.entries(requested??{})){if(qty===0)continue;if(!validQty(qty)||product.category==='Bebidas')return null;const e=s.extras.find(x=>x.id===id);let left=qty;for(const prev of old.filter(x=>x.id===id)){const keep=Math.min(left,prev.qty);if(keep>0)result.push({...prev,qty:keep});left-=keep}if(left){if(!available(e))return null;const same=result.find(x=>x.id===id&&x.price===e.priceCents);if(same)same.qty+=left;else result.push({id,name:e.name,price:e.priceCents,qty:left})}}return result}
function insert(s,a,old){const d=current(s),p=s.products.find(x=>x.id===(old?.productId??a.productId));if(!p||!validQty(a.qty)||old&&a.qty>old.qty||!old&&!available(p))return message(s,'Produto ou quantidade indisponível.');const extras=snapshots(s,p,a.extras,old?.extras);if(!extras)return message(s,'Acréscimo indisponível ou inválido.');const line={id:s.nextLine,productId:p.id,name:p.name,price:old?.price??p.priceCents,qty:a.qty,extras,removal:text(a.removal),note:text(a.note)};let lines=d.lines;if(old)lines=lines.flatMap(l=>l.id!==old.id?[l]:l.qty>a.qty?[{...l,qty:l.qty-a.qty}]:[]);return {...withDraft(s,{...d,lines:merge(lines,line)}),nextLine:s.nextLine+1,notice:''}}
export function transition(s,a){const d=current(s);switch(a.type){
case 'reset':return initialState(a.device)
case 'notice':return message(s,text(a.notice))
case 'scenario':{if(!Object.hasOwn(scenarios,a.value))return s;if(s.unknown&&a.value!=='expired')return s;const next={...s,scenario:a.value,notice:''};return a.value==='expired'?{...next,drafts:[],active:null,unknown:null}:next}
case 'reauth':return s.scenario==='expired'?fresh({...s,scenario:'open'}):s
case 'profile':{if(!Object.hasOwn(profiles,a.role)||s.unknown||s.scenario==='expired')return s;return fresh({...s,role:a.role,drafts:[],active:null,notice:'Rascunhos anteriores descartados na troca simulada de operador.'})}
case 'device':{if(!['computer','tablet'].includes(a.device)||s.unknown||s.scenario==='expired')return s;return fresh({...s,device:a.device,drafts:[],active:null,notice:'Dispositivo simulado alterado; rascunhos anteriores descartados.'})}
case 'preference':return rights(s.role).configure&&['computer','tablet'].includes(a.device)&&['salao','delivery'].includes(a.mode)?{...s,preferences:{...s.preferences,[a.device]:a.mode}}:s
case 'price':return {...s,products:s.products.map(p=>p.id===a.id?{...p,priceCents:p.priceCents+100}:p),extras:s.extras.map(p=>p.id===a.id?{...p,priceCents:p.priceCents+100}:p),notice:'Preço atualizado. As unidades já incluídas mantêm seus valores.'}
case 'block':return {...s,products:s.products.map(p=>p.id===a.id?{...p,availability:available(p)?'manual':'available'}:p),extras:s.extras.map(p=>p.id===a.id?{...p,availability:available(p)?'manual':'available'}:p),notice:'Disponibilidade alterada no cenário fictício.'}
case 'recover':return s.unknown?{...s,unknown:null,scenario:'open',notice:'Consulta simulada: operação já registrada. Não repetir.'}:s
case 'select':return s.drafts.some(x=>x.id===a.id)?{...s,active:a.id}:s
}
if(!canOperate(s))return s
switch(a.type){
case 'new':return fresh(s)
case 'mode':return permitted(s,a.mode)?withDraft(s,{...d,mode:a.mode}):s
case 'customer':return Object.hasOwn(d.customer,a.field)?withDraft(s,{...d,customer:{...d.customer,[a.field]:String(a.value??'').slice(0,500)}}):s
case 'note':return withDraft(s,{...d,note:String(a.value??'').slice(0,500)})
case 'add':return insert(s,{...a,qty:a.qty??1},null)
case 'edit':{const old=d.lines.find(l=>l.id===a.id);return old?insert(s,a,old):s}
case 'more':{const l=d.lines.find(x=>x.id===a.id);if(!l)return s;const extras={};for(const e of l.extras)extras[e.id]=(extras[e.id]??0)+e.qty;return insert(s,{productId:l.productId,qty:1,extras,note:l.note,removal:l.removal},null)}
case 'less':return withDraft(s,{...d,lines:d.lines.flatMap(l=>l.id!==a.id?[l]:l.qty>1?[{...l,qty:l.qty-1}]:[])})
case 'remove':return withDraft(s,{...d,lines:d.lines.filter(l=>l.id!==a.id)})
case 'clear':return withDraft(s,{...d,lines:[]})
case 'discard':{const drafts=s.drafts.filter(x=>x.id!==a.id);return drafts.length?{...s,drafts,active:drafts.some(x=>x.id===s.active)?s.active:drafts[0].id}:fresh({...s,drafts})}
case 'confirm':{if(!canConfirm(s))return message(s,'Confira os itens disponíveis e os dados obrigatórios.');if(s.scenario==='conflict')return message(s,'Conflito simulado: consulte os dados antes de tentar novamente.');const order={...d,id:s.nextOrder,customer:d.mode==='delivery'?{...d.customer}:{name:d.customer.name},payments:[],prep:'Em preparação'};const next=fresh({...s,orders:[...s.orders,order],nextOrder:s.nextOrder+1,drafts:s.drafts.filter(x=>x.id!==d.id),notice:'Pedido fictício confirmado.'});return s.scenario==='uncertain'?{...next,unknown:{kind:'pedido',id:order.id}}:next}
case 'pay':{const o=visibleOrders(s).find(x=>x.id===a.id);if(!o||!rights(s.role).pay||!methods.includes(a.method)||!Number.isSafeInteger(a.amount)||a.amount<=0||a.amount>total(o)-paid(o)||a.method==='Dinheiro'&&(!Number.isSafeInteger(a.tendered)||a.tendered<a.amount)||a.method!=='Dinheiro'&&!a.checked||['Crédito','Débito'].includes(a.method)&&!['MQ-01','MQ-02','MQ-03','MQ-04'].includes(a.terminal))return message(s,'Confira o valor e o meio de pagamento.');if(s.scenario==='conflict')return message(s,'Conflito simulado: pagamento não registrado.');const payment={method:a.method,amount:a.amount,tendered:a.method==='Dinheiro'?a.tendered:null,terminal:['Crédito','Débito'].includes(a.method)?a.terminal:null};const next={...s,orders:s.orders.map(x=>x===o?{...o,payments:[...o.payments,payment]}:x),notice:'Pagamento fictício registrado.'};return s.scenario==='paymentUnknown'?{...next,unknown:{kind:'pagamento',id:o.id}}:next}
case 'prep':return s.scenario==='conflict'?message(s,'Conflito simulado: situação não alterada.'):{...s,orders:s.orders.map(o=>o.id===a.id&&permitted(s,o.mode)?{...o,prep:o.prep==='Em preparação'?'Pronto':'Entregue'}:o)}
default:return s}}
