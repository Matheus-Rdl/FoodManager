/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/OrdersCenter.jsx
 * @module Pedidos
 * @layer UI
 * @description EN: Responsive reusable order center / PT: Central responsiva reutilizável de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.11
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.11 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
 * @history 2026-12-29 | 0.1.10 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-27 | 0.1.9 | Matheus Rodrigues | FIX | Order menu shortcuts / Atalhos nas ações do pedido
 * @history 2026-12-27 | 0.1.8 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.7 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-27 | 0.1.6 | Matheus Rodrigues | FIX | Independent detail status / Situações independentes nos detalhes
 * @history 2026-12-27 | 0.1.4 | Matheus Rodrigues | FEAT | Payments visual QA / QA visual de Pagamentos
 */
import {useEffect,useRef,useState} from 'react'
import {FiShoppingBag,FiTruck,FiCoffee,FiX} from 'react-icons/fi'
import {money} from '../products/productDisplay.js'
import {orderAction} from './ordersApi.js'
import OrderPrinting from './OrderPrinting.jsx'
import {isActive,inQueue,metrics,modalities,scopeModalities,nextAction,numberLabel,selectOrders,stages,waiting} from './ordersView.js'
import './orders.css'

const icons={salao:FiCoffee,viagem:FiShoppingBag,delivery:FiTruck}
const initialFilters={tab:'active',metric:'active',query:'',mode:'',stage:'',payment:'',sort:'old'}
const paymentLabel={Pago:'✓ Pago',Parcial:'Parcialmente pago',Pendente:'Pagamento pendente','Devolução pendente':'Devolução pendente',Regularizado:'Regularizado'}
const labels={mode:'Modalidade',stage:'Situação',payment:'Pagamento'}
const filters={mode:Object.entries(modalities),stage:stages.filter(x=>x!=='Cancelado').map(x=>[x,x]),payment:[['Pago','Pago'],['Parcial','Parcial'],['Pendente','Pendente']]}
const tone=o=>['waiting','preparing','ready','done','cancelled'][stages.indexOf(o.stage)]??'done'
const clock=n=>new Date(n).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})
const permitted=(o,stage)=>!o.rights||o.rights[orderAction(stage)]===true
const preference=(key,options,fallback)=>{try{const v=localStorage.getItem('fm.orders.'+key);return options.includes(v)?v:fallback}catch{return fallback}}
const savePreference=(key,value)=>{try{localStorage.setItem('fm.orders.'+key,value)}catch{/* optional */}}
const quantity=o=>o.items.reduce((n,l)=>n+l.qty,0)
const quantityLabel=o=>`${quantity(o)} ${quantity(o)===1?'item':'itens'}`
const PaymentTag=({o,onPay})=>{const c='fm-order-pay '+(o.payment==='Pago'||o.payment==='Regularizado'?'paid':o.payment==='Parcial'?'partial':o.payment==='Devolução pendente'?'refund':'pending');return onPay&&o.canViewPayment?<button type="button" className={c+' fm-pay-link'} aria-label={'Pagamentos do pedido '+numberLabel(o.number)+' · '+paymentLabel[o.payment]} onClick={()=>onPay(o.id)}>{paymentLabel[o.payment]}</button>:<span className={c}>{paymentLabel[o.payment]}</span>}
function Modality({o}){const Icon=icons[o.mode];return <span className="fm-order-mode">{Icon&&<Icon aria-hidden="true"/>}{modalities[o.mode]}</span>}
function OrderDetails({order:o,onClose,onStage,onEdit,onPay,blocked,printingBlocked=blocked,paymentsLab=false,persistent=false}){
  const ref=useRef(null),[printing,setPrinting]=useState(false)
  useEffect(()=>{const d=ref.current;d.showModal();return()=>{if(d.open)d.close()}},[])
  const action=nextAction(o)
  return <dialog className="fm-orders-detail" ref={ref} aria-label={'Pedido '+numberLabel(o.number)} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget){const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)onClose()}}}>
    <header><h2>Pedido {numberLabel(o.number)}</h2><button type="button" aria-label="Fechar detalhes" onClick={onClose}><FiX/></button></header>
    <section className="fm-orders-detail-body"><p>{[modalities[o.mode],o.customer,clock(o.confirmedAt)].filter(Boolean).join(' · ')}</p><div className="fm-order-status-row" aria-label="Situações do pedido"><span className="fm-order-stage" data-tone={tone(o)}>{o.stage}</span><PaymentTag o={o} onPay={paymentsLab&&!blocked?onPay:undefined}/></div>
      {o.items.map(l=><article key={l.id}><div className="fm-order-detail-item"><strong>{l.qty} × {l.name}</strong>{l.totalCents!==null&&<span>{money(l.totalCents)}</span>}</div>{l.extras.map((e,i)=><small key={e.id+':'+i}>+ {e.qty} × {e.name}</small>)}{l.removal&&<small>Retirar: {l.removal}</small>}{l.note&&<small>{l.note}</small>}</article>)}
      {o.note&&<p>Observações: {o.note}</p>}{o.totalCents!==null&&<div className="fm-order-detail-total"><strong>Total</strong><strong>{money(o.totalCents)}</strong></div>}
      {action&&<button disabled={blocked||!permitted(o,action.stage)} className="pdv-primary" onClick={()=>onStage(o.id,action.stage)}>{action.label}</button>}
      {o.stage==='Aguardando preparo'&&<button disabled={blocked||!permitted(o,'Pronto')} onClick={()=>onStage(o.id,'Pronto')}>Marcar diretamente como pronto</button>}
      {o.canEdit&&<button disabled={blocked} onClick={()=>onEdit(o.id)}>Editar pedido</button>}{persistent&&paymentsLab&&o.canEdit&&<button disabled={blocked} onClick={()=>onPay(o.id,'add')}>Adicionar produto</button>}
      {!paymentsLab&&o.canPay&&<button disabled={blocked} onClick={()=>onPay(o.id)}>Receber (simulação)</button>}
      {paymentsLab&&o.financialActions&&<div className="fm-pay-details-actions">{o.financialActions.discount&&<button onClick={()=>onPay(o.id,'discount')}>Desconto / cortesia</button>}{o.financialActions.cancel&&<button disabled={blocked} className="fm-order-cancel-action" onClick={()=>onPay(o.id,'cancel')}>Cancelar pedido</button>}{o.financialActions.refund&&<button onClick={()=>onPay(o.id,'refund')}>Registrar devolução</button>}</div>}{persistent&&o.printingAccess&&<button disabled={blocked} onClick={()=>setPrinting(true)}>Reimpressão</button>}<button onClick={onClose}>Voltar aos pedidos</button>
    </section>
    {printing&&o.printingAccess&&<OrderPrinting key={o.id} order={o} blocked={printingBlocked} mutationBlocked={blocked} onClose={()=>setPrinting(false)}/>}
  </dialog>
}
export default function OrdersCenter({orders,blocked,printingBlocked=blocked,onStage,onEdit,onPay,onArrival,sound,onSound,visible=true,persistent=false,clockOffset=0,paymentsLab=false,selectedModes,defaultModes=[],onModesChange}){
  const [f,setF]=useState(()=>({...initialFilters,sort:persistent?preference('sort',['old','new','wait','stage'],'old'):'old'})),[view,setView]=useState(()=>persistent?preference('view',['cards','list','compact'],'cards'):'cards'),[expanded,setExpanded]=useState(false),[selected,setSelected]=useState(null),[now,setNow]=useState(()=>Date.now())
  // EN: Do not render the hidden order board every second while the operator uses the PDV.
  // PT: Não renderizar a central oculta a cada segundo durante o atendimento no PDV.
  useEffect(()=>{if(!visible)return;const timer=setInterval(()=>{if(document.visibilityState==='visible')setNow(Date.now())},1000);return()=>clearInterval(timer)},[visible])
  const set=(k,v)=>setF(old=>({...old,[k]:v})),scoped=scopeModalities(orders,selectedModes),counts=metrics(scoped),rows=selectOrders(scoped,f,now+clockOffset),detail=orders.find(o=>o.id===selected)
  const multi=selectedModes!==undefined,changedModes=multi&&(selectedModes.length!==defaultModes.length||defaultModes.some(m=>!selectedModes.includes(m)))
  const toggleMode=v=>onModesChange(selectedModes.includes(v)?selectedModes.filter(m=>m!==v):[...selectedModes,v])
  const clearFilters=()=>{setF(old=>({...old,mode:'',stage:'',payment:''}));if(multi)onModesChange([...defaultModes])}
  const scroller=useRef(null)
  useEffect(()=>{if(persistent){savePreference('view',view);savePreference('sort',f.sort)}},[persistent,view,f.sort])
  const chooseTab=(tab,metric='active')=>{setF(old=>old.tab===tab?{...old,metric}:{...initialFilters,tab,metric,sort:old.sort});scroller.current?.scrollTo(0,0)}
  return <section className="fm-orders" aria-label="Central de Pedidos" hidden={!visible}>
    <div className="fm-orders-heading"><h1>Pedidos</h1><small>{persistent?'QA · pedidos persistentes fictícios':'QA · dados fictícios'}</small><div>{!persistent&&<button disabled={blocked} onClick={onArrival}>+ Simular chegada</button>}<button aria-pressed={sound} onClick={onSound}>Som: {sound?'ligado':'desligado'}</button></div></div>
    <nav className="fm-orders-metrics" aria-label="Indicadores de pedidos">{[['active','Ativos'],['prep','Fila e preparo'],['ready','Prontos'],['unpaid','Não pagos']].map(([k,l])=><button key={k} data-metric={k} aria-pressed={f.tab==='active'&&f.metric===k} onClick={()=>chooseTab('active',k)}>{l} <strong>{counts[k]}</strong></button>)}<button aria-pressed={f.tab==='history'} onClick={()=>chooseTab('history')}>Histórico</button></nav>
    <div className="fm-orders-board"><div className="fm-orders-controls">
      <div className="fm-orders-search"><input aria-label="Pesquisar número ou cliente" placeholder="Pesquisar número ou cliente" value={f.query} onChange={e=>set('query',e.target.value)}/><select aria-label="Ordenar pedidos" value={f.sort} onChange={e=>set('sort',e.target.value)}><option value="old">Mais antigos</option><option value="new">Mais recentes</option><option value="wait">Maior espera</option><option value="stage">Situação</option></select><select aria-label="Visualização" value={view} onChange={e=>setView(e.target.value)}><option value="cards">Cards</option><option value="list">Lista</option><option value="compact">Compacto</option></select><button aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Fechar filtros':'+ Filtrar'}</button></div>
      {(changedModes||Object.keys(filters).some(k=>f[k]))&&<div className="fm-orders-chips" aria-label="Filtros adicionais ativos">{changedModes&&<button onClick={()=>onModesChange([...defaultModes])}>Modalidades: {selectedModes.map(m=>modalities[m]).join(', ')||'Nenhuma'} ×</button>}{Object.keys(filters).filter(k=>f[k]).map(k=><button key={k} onClick={()=>set(k,'')}>{labels[k]}: {filters[k].find(x=>x[0]===f[k])?.[1]??f[k]} ×</button>)}<button onClick={clearFilters}>Limpar filtros</button></div>}
    </div>
    {expanded&&<div className="fm-orders-filter-panel" role="region" aria-label="Filtros adicionais" tabIndex={0}>{Object.entries(paymentsLab?{...filters,stage:stages.map(x=>[x,x]),payment:[...filters.payment,['Devolução pendente','Devolução pendente'],['Regularizado','Regularizado']]}:filters).map(([k,choices])=><fieldset key={k}><legend>{labels[k]}</legend>{choices.map(([v,l])=><button key={v} aria-pressed={multi&&k==='mode'?selectedModes.includes(v):f[k]===v} onClick={()=>multi&&k==='mode'?toggleMode(v):set(k,f[k]===v?'':v)}>{l}</button>)}</fieldset>)}</div>}
    <small className="fm-orders-count">{rows.length} pedido(s) · {f.tab==='history'?'Histórico':'Expediente atual'}</small>
    <div ref={scroller} className={'fm-orders-results '+view} tabIndex={0} aria-label="Resultados de pedidos">
      {rows.map(o=>{const mins=waiting(o,now+clockOffset),action=nextAction(o),alert=inQueue(o)?mins>=40?'critical':mins>=20?'attention':'':null;return <article key={o.id} className="fm-order" data-tone={tone(o)} data-alert={alert??''} data-fresh={o.freshAt>0&&now-o.freshAt<3500?'true':'false'}>
        <div className="fm-order-top"><div><strong>{numberLabel(o.number)}</strong><span>{o.stage}</span></div><small title={'Confirmado às '+clock(o.confirmedAt)}>{inQueue(o)?`${mins} min`:clock(o.confirmedAt)}</small></div>
        <div className="fm-order-meta"><Modality o={o}/>{o.customer?.trim()&&<small className="fm-order-customer">{o.customer}</small>}<PaymentTag o={o} onPay={paymentsLab?onPay:undefined}/></div>
        <small className="fm-order-card-count">{quantityLabel(o)}</small>
        <div className="fm-order-items">{o.items.slice(0,2).map(l=><span key={l.id}>{l.qty} × {l.name}</span>)}{o.items.length>2&&<span>+{o.items.length-2} itens</span>}</div>
        <div className="fm-order-bottom"><small className="fm-order-qty">{quantityLabel(o)}</small>{o.totalCents!==null&&<strong>{money(o.totalCents)}</strong>}<button className="fm-order-detail-button" aria-label={'Detalhes do pedido '+numberLabel(o.number)} title="Ver detalhes" onClick={()=>setSelected(o.id)}><span className="fm-order-detail-text">Detalhes</span><span className="fm-order-detail-icon" aria-hidden="true">⋯</span></button>{action&&isActive(o)&&<button className="pdv-primary" disabled={blocked||!permitted(o,action.stage)} onClick={()=>onStage(o.id,action.stage)}>{action.label}</button>}</div>
      </article>})}
      {!rows.length&&<p className="fm-orders-empty">{multi&&!selectedModes.length?'Nenhuma modalidade selecionada. Abra os filtros ou restaure o padrão.':'Nenhum pedido encontrado. Altere os filtros.'}</p>}
    </div></div>
    {visible&&detail&&<OrderDetails key={detail.id} order={detail} blocked={blocked} printingBlocked={printingBlocked} onClose={()=>setSelected(null)} onStage={onStage} onEdit={id=>{if(persistent)setSelected(null);onEdit(id)}} paymentsLab={paymentsLab} persistent={persistent} onPay={(id,kind)=>{setSelected(null);onPay(id,kind)}}/>}
  </section>
}
