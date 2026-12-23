/* ERP COMPANY — FOODMANAGER
 * @file src/features/cash/previewModel.js
 * @module Frontend
 * @layer Application
 * @description EN: In-memory QA cash model / PT: Modelo de Caixa em memória para QA
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | In-memory QA cash model / Modelo de Caixa em memória para QA
 */
// EN: Fixtures and transitions only. PT: Somente exemplos e transições de laboratório.
export const roles = Object.freeze({ owner:'Proprietário', manager:'Gestor', supervisor:'Gerente', reception:'Recepção', receptionTotal:'Recepção — função com faturamento', attendant:'Atendente', blind:'Gestor — visão financeira vetada', denied:'Gerente — abertura vetada' })
export const products = Object.freeze([
  {id:'carne',name:'Pastel de carne',cents:1200}, {id:'queijo',name:'Pastel de queijo',cents:1200},
  {id:'frango',name:'Pastel de frango',cents:1400}, {id:'pizza',name:'Pastel de pizza',cents:1400},
  {id:'refri',name:'Refrigerante',cents:600}, {id:'suco',name:'Suco natural',cents:800},
])
const leaders = ['owner','manager','supervisor','blind','denied']
const names = {owner:'Ana Lima',manager:'Rafael Costa',supervisor:'Carlos Oliveira',reception:'Mariana Santos',receptionTotal:'Mariana Santos (função QA)',attendant:'João Alves',blind:'Rafael Costa (veto QA)',denied:'Carlos Oliveira (veto QA)'}
export const actorName = role => names[role] ?? 'Perfil desconhecido'
export const money = cents => (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})
export function rights(role) {
  const leader = leaders.includes(role), reception = ['reception','receptionTotal'].includes(role)
  return {open:leader && role!=='denied',request:reception,detail:leader || reception,total:(leader && role!=='blind') || role==='receptionTotal',payment:leader && role!=='blind',operate:leader || reception || role==='attendant'}
}
export const isLabSession = session => session?.company==='alpha' && /^lab_[a-f0-9]{24}$/.test(session?.unit ?? '') && typeof session?.operator==='string' && session.operator.length>0 && session.pages?.includes('sales') && !session.denied && !session.restricted
const shift = (role='supervisor') => ({id:'001',date:'23/12/2026',time:'14:00',openedBy:actorName(role)})
const payment = [{label:'Dinheiro',cents:24800},{label:'Pix',cents:56000},{label:'Cartão de débito',cents:18000},{label:'Cartão de crédito',cents:26000}]
export const initialPreview = () => ({status:'closed',shift:null,request:null,offline:false,previousPending:false,clock:'23/12/2026 · 14:00',expired:[],carts:{owner:{carne:1,refri:1}},notice:''})
export const scenarios = Object.freeze({normal:'Funcionamento normal',closed:'Caixa fechado',offline:'Perda de conexão',checking:'Em conferência',duplicate:'Abertura simultânea',pending:'Fechamento anterior pendente',expired:'Login expirado',midnight:'Após meia-noite'})
export function viewFor(state, role) {
  const r=rights(role), expired=state.expired.includes(role), trusted=!expired&&!state.offline
  const blocked=!trusted||state.status!=='open'||!r.operate
  const detail=trusted&&r.detail&&state.shift ? {...state.shift} : null
  const total=detail&&r.total ? payment.reduce((sum,row)=>sum+row.cents,0) : null
  return {blocked,expired,detail,total,delivery:r.detail,payment:detail&&r.payment?payment.map(row=>({...row})):null,
    open:trusted&&r.open&&state.status==='closed',request:trusted&&r.request&&state.status==='closed'&&!state.request,
    pending:trusted&&r.detail?state.request:null,cart:!expired&&r.operate?{...state.carts[role]}:{},
    indicator:expired?'Sessão expirada':state.offline?'Sem conexão':state.status==='open'?'Caixa aberto':state.status==='checking'?'Em conferência':'Caixa fechado'}
}
export function transition(state, event) {
  const {type,role}=event, view=viewFor(state,role)
  switch(type) {
    case 'reset': return initialPreview()
    case 'open': return view.open ? {...state,status:'open',shift:shift(role),request:null,notice:'Caixa aberto no laboratório.'} : state
    case 'request': return view.request ? {...state,request:{by:actorName(role),time:'14:00'},notice:'Solicitação simulada enviada.'} : state
    case 'add': case 'remove': {
      if(view.blocked||!products.some(p=>p.id===event.id))return state
      const cart={...view.cart}, next=Math.max(0,Math.min(99,(cart[event.id]??0)+(type==='add'?1:-1)))
      if(next)cart[event.id]=next;else delete cart[event.id]
      return {...state,carts:{...state.carts,[role]:cart}}
    }
    case 'reconnect': return {...state,offline:false,notice:'Conexão simulada restabelecida; estado revalidado.'}
    case 'reauth': return {...state,expired:state.expired.filter(id=>id!==role),notice:'Nova autenticação simulada.'}
    case 'scenario': {
      const base={...state,offline:false,notice:'',clock:'23/12/2026 · 14:00',previousPending:false}
      const active={...base,status:'open',shift:state.shift??shift(),request:null}
      switch(event.id){
        case 'closed': return {...base,status:'closed',shift:null,request:null}
        case 'normal': return active
        case 'offline': return {...active,offline:true}
        case 'checking': return {...active,status:'checking'}
        case 'duplicate': return {...active,notice:'Outro operador abriu o Caixa. Utilize o expediente existente.'}
        case 'pending': return {...base,status:'closed',shift:null,request:null,previousPending:true}
        case 'expired': {const carts={...state.carts};delete carts[role];return {...active,carts,expired:[...new Set([...state.expired,role])]}}
        case 'midnight': return {...active,clock:'24/12/2026 · 00:10'}
        default:return state
      }
    }
    default:return state
  }
}
export const cartTotal = cart => products.reduce((sum,p)=>sum+(cart[p.id]??0)*p.cents,0)
