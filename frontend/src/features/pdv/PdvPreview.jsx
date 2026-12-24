/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvPreview.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Authenticated, isolated PDV preview / PT: Prévia autenticada e isolada do PDV
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.14
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.14 | Matheus Rodrigues | FEAT | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
 * @history 2026-12-24 | 0.1.13 | Matheus Rodrigues | FEAT | Shared desktop catalog and compact side cart / Catálogo compartilhado e carrinho lateral compacto
 * @history 2026-12-24 | 0.1.12 | Matheus Rodrigues | FEAT | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
 * @history 2026-12-24 | 0.1.11 | Matheus Rodrigues | FEAT | Stable contextual filter and split-screen alignment / Filtro contextual estável e alinhamento em tela dividida
 * @history 2026-12-24 | 0.1.10 | Matheus Rodrigues | FEAT | Compact responsive toolbar and interaction contrast / Barra compacta responsiva e contraste de interação
 * @history 2026-12-24 | 0.1.9 | Matheus Rodrigues | FEAT | Compact drafts, collapsible groups and tablet contrast / Rascunhos compactos, grupos recolhíveis e contraste do tablet
 * @history 2026-12-24 | 0.1.8 | Matheus Rodrigues | FEAT | Grouped tablet catalog and contextual filters / Catálogo agrupado e filtros contextuais do tablet
 */
import {useCallback,useContext,useEffect,useReducer,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import {useBlocker} from 'react-router-dom'
import {FiEdit2,FiGrid,FiList,FiShoppingCart,FiPlus,FiSearch,FiMaximize,FiMinimize,FiChevronDown,FiChevronRight,FiChevronUp,FiInfo,FiArrowUp,FiChevronsUp,FiChevronsDown,FiArrowDown} from 'react-icons/fi'
import {DeviceAccess} from '../auth/services/session.js'
import {isLabSession} from '../cash/previewModel.js'
import {CashDialog,CashIndicator} from '../cash/CashPresentation.jsx'
import {available,canConfirm,canOperate,codeLabel,count,current,filterProducts,groupProducts,initialState,modes,money,paid,profiles,rights,scenarios,statusText,total,transition,visibleOrders} from './previewModel.js'
import {CartLines,Payment,Personalize} from './PdvPresentation.jsx'
import {createAttendanceFullscreen} from './attendanceFullscreen.js'
import '../cash/cash.css'
import './pdv.css'

function formatToday(){return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date())}
// EN: Native modal semantics in a body portal; visually a bottom sheet, not a centered dialog.
// PT: Semântica modal nativa em portal no body; visual de tela inferior, não diálogo centralizado.
function TabletSheet({children,onClose,closeRef}){
  const ref=useRef(null)
  useEffect(()=>{const node=ref.current;node.showModal();closeRef.current?.focus();return()=>{if(node.open)node.close()}},[closeRef])
  return createPortal(<dialog ref={ref} className="pdv fc pdv-tablet-ui pdv-sheet-layer" aria-label="Tela do pedido" onCancel={event=>{event.preventDefault();onClose()}}>{children}</dialog>,document.body)
}
// EN: A fresh session starts with top-level groups closed, leaving subgroups open.
// PT: Nova sessão inicia com categorias principais recolhidas e subdivisões abertas.
const groupKey=(g,sub)=>JSON.stringify(sub===undefined?['category',g]:['detail',g,sub])
const initialCollapsed=products=>groupProducts(filterProducts(products),products).map(g=>groupKey(g.key))
export function Simulation({operator,initialDevice='computer'}){
  const [attendance,setAttendance]=useState(false),[today,setToday]=useState(formatToday)
  useEffect(()=>{const timer=window.setInterval(()=>setToday(formatToday()),60000);return()=>window.clearInterval(timer)},[])
  const [s,dispatch]=useReducer(transition,initialDevice,initialState)
  const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[detail,setDetail]=useState(''),[sort,setSort]=useState('category'),[layout,setLayout]=useState('cards'),[panel,setPanel]=useState(false),[dialog,setDialog]=useState(null),[centralFilter,setCentralFilter]=useState('')
  const [fixture,setFixture]=useState('qa-product-1')
  const [collapsedGroups,setCollapsedGroups]=useState(()=>initialCollapsed(s.products)),[searchCollapsed,setSearchCollapsed]=useState([])
  const tabletUI=initialDevice==='tablet'
  const fullscreen=useRef(null),[fullscreenState,setFullscreenState]=useState({native:false,pending:false,message:''})
  useEffect(()=>{const controller=createAttendanceFullscreen(document,state=>{setAttendance(state.active);setFullscreenState(state)});fullscreen.current=controller;return()=>{fullscreen.current=null;controller.dispose()}},[])
  const toggleAttendance=()=>{if(fullscreen.current){void fullscreen.current.toggle()}else setAttendance(v=>!v)}
  const [expanded,setExpanded]=useState(false),[orderTab,setOrderTab]=useState('items'),[narrow,setNarrow]=useState(false)
  const pdvRoot=useRef(null),catalogScroll=useRef(null)
  const [catalogPastTop,setCatalogPastTop]=useState(false)
  const returnCatalogTop=()=>catalogScroll.current?.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  // EN: Filter changes return to the first result; cart changes do not. PT: Filtros voltam ao início; mudanças no pedido não.
  useEffect(()=>{if(catalogScroll.current){catalogScroll.current.scrollTop=0;setCatalogPastTop(false)}},[query,category,detail,sort,layout,s.scenario,s.role])
  useEffect(()=>{if(!tabletUI)return;const node=pdvRoot.current;const measure=()=>setNarrow(node.clientWidth<=800);measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect()},[tabletUI])
  const sheetGesture=useRef(null),sheetClose=useRef(null),cartTrigger=useRef(null),draftTabs=useRef(null),orderScroll=useRef(null)
  const openSheet=()=>{setExpanded(false);setOrderTab('items');setPanel(true)}
  const closeSheet=()=>{setPanel(false);setExpanded(false);if(!tabletUI)cartTrigger.current?.focus()}
  const handleSheetPointerDown=e=>{sheetGesture.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}
  const handleSheetPointerUp=e=>{const start=sheetGesture.current;sheetGesture.current=null;if(start===null)return;const delta=e.clientY-start;if(delta < -35)setExpanded(true);else if(delta > 35){if(expanded)setExpanded(false);else closeSheet()}}
  const search=useRef(null),d=current(s),blocked=!canOperate(s),r=rights(s.role),dirty=s.drafts.some(x=>x.lines.length||x.note||Object.values(x.customer).some(Boolean))
  const sheetOpen=tabletUI&&narrow&&panel&&!!d&&r.operate&&s.scenario!=='expired'
  const wasSheetOpen=useRef(false)
  useEffect(()=>{if(wasSheetOpen.current&&!sheetOpen)cartTrigger.current?.focus();wasSheetOpen.current=sheetOpen},[sheetOpen])
  useEffect(()=>{draftTabs.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'})},[s.active])
  useEffect(()=>{if(orderScroll.current)orderScroll.current.scrollTop=0},[orderTab,s.active,d?.mode,sheetOpen])
  const block=useBlocker(useCallback(({currentLocation,nextLocation})=>dirty&&currentLocation.pathname!==nextLocation.pathname,[dirty]))
  const act=(type,fields={})=>{if(['new','select','mode','discard','confirm','reset','profile','device','reauth'].includes(type))setOrderTab('items');dispatch({type,...fields})}
  useEffect(()=>{const key=e=>{if(e.key==='F2'&&!document.querySelector('dialog[open]')){e.preventDefault();search.current?.focus()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
  useEffect(()=>{if(!dirty)return;const warn=e=>{e.preventDefault();e.returnValue=''};const exit=e=>{if(!window.confirm('Encerrar sessão e descartar os rascunhos fictícios?'))e.preventDefault()};window.addEventListener('beforeunload',warn);window.addEventListener('fm-pdv-qa-exit',exit);return()=>{window.removeEventListener('beforeunload',warn);window.removeEventListener('fm-pdv-qa-exit',exit)}},[dirty])
  useEffect(()=>{if(!s.notice)return;const timer=setTimeout(()=>dispatch({type:'notice',notice:''}),5500);return()=>clearTimeout(timer)},[s.notice])
  const categories=[...new Set(s.products.filter(p=>p.active).map(p=>p.category))]
  const details=[...new Set(s.products.filter(p=>p.active&&p.category===category).map(p=>p.filling||p.brand).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'))
  const rows=filterProducts(s.products,{query,category,detail,sort})
  const grouped=sort==='category'?groupProducts(rows,s.products):null
  // EN: Search opens matching groups without overwriting the normal browsing state.
  // PT: Pesquisa abre os grupos encontrados sem sobrescrever o estado normal de navegação.
  const searching=!!query.trim(),collapsed=searching?searchCollapsed:collapsedGroups,setCollapsed=searching?setSearchCollapsed:setCollapsedGroups
  const toggleGroup=key=>setCollapsed(old=>old.includes(key)?old.filter(x=>x!==key):[...old,key])
  const allGroups=searching?(grouped??[]):groupProducts(filterProducts(s.products),s.products)
  const allKeys=allGroups.flatMap(g=>[groupKey(g.key),...g.details.map(sub=>groupKey(g.key,sub.key))])
  const allExpanded=allKeys.length>0&&allKeys.every(key=>!collapsed.includes(key))
  const toggleAll=()=>setCollapsed(allExpanded?allKeys:[])
  const selectCategory=value=>{setCategory(value);setDetail('');if(value)setCollapsed(old=>old.filter(key=>key!==groupKey(value)))}
  const selectDetail=value=>{setDetail(value);if(category&&value){const visible=groupProducts(filterProducts(s.products,{category,detail:value}),s.products);const keys=visible.flatMap(g=>[groupKey(g.key),...g.details.map(sub=>groupKey(g.key,sub.key))]);setCollapsed(old=>old.filter(key=>!keys.includes(key)))}}
  const updateQuery=value=>{setSearchCollapsed([]);setQuery(value)}
  const selectedLine=dialog?.kind==='edit'?d?.lines.find(l=>l.id===dialog.id):null
  const product=s.products.find(p=>p.id===(selectedLine?.productId??dialog?.id))
  const orders=visibleOrders(s),filteredOrders=orders.filter(o=>!centralFilter||o.mode===centralFilter)
  const paymentOrder=dialog?.kind==='payment'?orders.find(o=>o.id===dialog.id):null
  const changeScope=(type,fields)=>{if(dirty&&!window.confirm('Descartar os rascunhos desta sessão simulada?'))return;setDialog(null);setPanel(false);setCollapsedGroups(initialCollapsed(s.products));updateQuery('');setCategory('');setDetail('');setLayout('cards');act(type,fields)}
  const confirm=receive=>{if(!canConfirm(s))return;const id=s.nextOrder;act('confirm');setPanel(false);if(receive&&r.pay&&s.scenario!=='uncertain'&&s.scenario!=='conflict')setDialog({kind:'payment',id})}
  const indicator=['open','uncertain','paymentUnknown','conflict'].includes(s.scenario)?'Caixa aberto':s.scenario==='offline'?'Sem conexão':s.scenario==='checking'?'Em conferência':s.scenario==='requested'?'Abertura solicitada':s.scenario==='expired'?'Sessão expirada':'Caixa fechado'
  const nameField=d&&<label>Nome do cliente {d.mode==='delivery'?'(obrigatório)':'(opcional)'}<input disabled={blocked} value={d.customer.name} maxLength={120} onChange={e=>act('customer',{field:'name',value:e.target.value})}/></label>
  const noteField=d&&<label>Observações do pedido<textarea disabled={blocked} value={d.note} onChange={e=>act('note',{value:e.target.value})}/></label>
  const travelField=d&&<label className="pdv-check"><input type="checkbox" checked={d.mode==='viagem'} disabled={blocked} onChange={e=>act('mode',{mode:e.target.checked?'viagem':'salao'})}/> Para viagem</label>
  const missingDelivery=d?.mode==='delivery'&&!['name','phone','address','number','district'].every(k=>d.customer[k].trim())
  const tabletDeliveryInfo=d?.mode==='delivery'&&<section className="pdv-order-fields pdv-delivery-info" aria-label="Informações do pedido"><h3>Cliente</h3>{nameField}<label>Telefone<input disabled={blocked} value={d.customer.phone} onChange={e=>act('customer',{field:'phone',value:e.target.value})}/></label><h3>Entrega</h3><div className="pdv-delivery">{[['address','Endereço'],['number','Número'],['district','Bairro'],['complement','Complemento (opcional)'],['reference','Referência (opcional)']].map(([field,label])=><label key={field}>{label}<input disabled={blocked} value={d.customer[field]} onChange={e=>act('customer',{field,value:e.target.value})}/></label>)}<small>Taxa de entrega não calculada nesta prévia.</small></div><h3>Observações</h3>{noteField}</section>
  const clearButton=d&&<button disabled={blocked||!d.lines.length} onClick={()=>setDialog({kind:'clear'})}>Limpar carrinho</button>
  const discardButton=<button className="pdv-draft-discard" disabled={blocked} onClick={()=>setDialog({kind:'discard'})}>Descartar</button>
  const draftBar=<div className="pdv-draft-bar"><span className="pdv-draft-label">Rascunhos ({s.drafts.length})</span><nav ref={draftTabs} className="pdv-tabs" aria-label="Rascunhos">{s.drafts.map(x=><button key={x.id} aria-pressed={x.id===s.active} title={x.customer.name||modes[x.mode]} aria-label={`Rascunho ${String(x.id).padStart(2,'0')} · ${modes[x.mode]} · ${count(x)} unidades${x.customer.name?' · '+x.customer.name:''}`} onClick={()=>act('select',{id:x.id})}><span className="pdv-draft-number">#{String(x.id).padStart(2,'0')} · {modes[x.mode]}</span><span className="pdv-draft-count">{count(x)} un.</span></button>)}</nav><button className="pdv-new-draft" disabled={blocked} onClick={()=>act('new')}><FiPlus/> Novo pedido</button></div>
  const cart=d&&<section className={'pdv-card pdv-cart '+((sheetOpen||!tabletUI&&panel)?'pdv-cart-open':'')+(expanded?' pdv-cart-expanded':'')} aria-label="Pedido atual" id="pdv-current-order"><div className="pdv-cart-head">{tabletUI&&<div className="pdv-sheet-grip" aria-hidden="true" onPointerDown={handleSheetPointerDown} onPointerUp={handleSheetPointerUp} onPointerCancel={()=>{sheetGesture.current=null}}><span/></div>}<div className="pdv-split"><h2>Pedido atual</h2><div className="pdv-step">{tabletUI&&<button className="pdv-sheet-expand" aria-label={expanded?'Reduzir pedido':'Expandir pedido'} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<FiChevronDown/>:<FiChevronUp/>}</button>}<button ref={sheetClose} className="pdv-mobile-close" onClick={closeSheet}>Voltar aos produtos</button></div></div>{sheetOpen&&s.notice&&<p className="pdv-notice" role="status">{s.notice}</p>}<div className="pdv-choices"><button disabled={blocked} aria-pressed={d.mode!=='delivery'} onClick={()=>act('mode',{mode:'salao'})}>Salão</button><button disabled={blocked||!r.delivery} aria-pressed={d.mode==='delivery'} onClick={()=>act('mode',{mode:'delivery'})}>Delivery</button></div>{d.mode==='delivery'&&<nav className="pdv-delivery-tabs" aria-label="Subseções do Delivery"><button aria-pressed={orderTab==='items'} onClick={()=>setOrderTab('items')}><FiShoppingCart aria-hidden="true"/> Itens</button><button aria-pressed={orderTab==='info'} onClick={()=>setOrderTab('info')}><FiInfo aria-hidden="true"/> Informações{missingDelivery&&<span className="pdv-info-pending" aria-label="Dados obrigatórios pendentes" title="Dados obrigatórios pendentes">!</span>}</button></nav>}
    </div><div ref={orderScroll} className="pdv-cart-scroll"><div className="pdv-order-sections pdv-order-single">{d.mode==='delivery'&&orderTab==='info'?tabletDeliveryInfo:<section className="pdv-order-items" aria-label="Itens do pedido">{d.mode!=='delivery'&&<div className="pdv-salao-fields">{nameField}{travelField}</div>}<h3>Itens do pedido ({count(d)})</h3><CartLines compact={sheetOpen||!tabletUI} draft={d} state={s} act={act} onEdit={id=>setDialog({kind:'edit',id})}/>{d.mode!=='delivery'&&noteField}</section>}</div></div><footer className="pdv-cart-foot"><div className="pdv-split"><small>{count(d)} unidades</small><div className="pdv-cart-foot-actions">{clearButton}{discardButton}</div></div><div className="pdv-total">{d.mode==='delivery'?'Subtotal dos itens':'Total'} <strong>{money(total(d))}</strong></div>{!blocked&&d.lines.length>0&&!canConfirm(s)&&<small className="pdv-error">Revise a disponibilidade e os dados obrigatórios.</small>}<div className="pdv-checkout-actions"><button disabled={!canConfirm(s)} onClick={()=>confirm(false)}>Confirmar pedido</button>{r.pay&&<button className="pdv-primary" disabled={!canConfirm(s)} onClick={()=>confirm(true)}>Confirmar e receber</button>}</div></footer></section>
  const catalogSearch=<label className="pdv-search"><FiSearch/><input ref={search} aria-label="Pesquisar produto ou código" placeholder="Pesquisar produto ou código · F2" value={query} onChange={e=>updateQuery(e.target.value)}/></label>
  const catalogViews=<div className="pdv-step"><button aria-label="Cards" aria-pressed={layout==='cards'} onClick={()=>setLayout('cards')}><FiGrid/></button><button aria-label="Lista compacta" aria-pressed={layout==='list'} onClick={()=>setLayout('list')}><FiList/></button></div>
  const catalogCategories=<div className="pdv-tabs" aria-label="Categorias">{['',...categories].map(c=><button key={c} aria-pressed={c===category} onClick={()=>selectCategory(c)}>{c||'Todos'}</button>)}</div>
  // EN: Shared stable filter slot and native sort menu. PT: Espaço estável de filtro e ordenação nativa compartilhados.
  const detailLabel=category==='Bebidas'?'Marca':'Recheio'
  const tabletDetail=<div className="pdv-context-slot">{details.length>0&&<select aria-label={detailLabel} title={`${detailLabel}: ${detail||'Todos'}`} value={detail} onChange={e=>selectDetail(e.target.value)}><option value="">{detailLabel}: Todos</option>{details.map(x=><option key={x} value={x}>{detailLabel}: {x}</option>)}</select>}</div>
  const sortOptions=<><option value="category">Por categoria</option><option value="name">Alfabética</option><option value="code">Código</option></>
  const catalogSort=<label className="pdv-sort-control" title={`Ordenar: ${{category:'Por categoria',name:'Alfabética',code:'Código'}[sort]}`}><span className="pdv-sort-face" aria-hidden="true"><span className="pdv-sort-icon"><FiArrowDown/><FiArrowUp/></span><span className="pdv-sort-text">Ordenar</span></span><select aria-label="Ordenar" value={sort} onChange={e=>setSort(e.target.value)}>{sortOptions}</select></label>
  const groupToggle=grouped?.length>0&&<button className="pdv-group-toggle" aria-label={allExpanded?'Recolher tudo':'Expandir tudo'} title={allExpanded?'Recolher tudo':'Expandir tudo'} onClick={toggleAll}>{allExpanded?<FiChevronsUp aria-hidden="true"/>:<FiChevronsDown aria-hidden="true"/>}</button>
  const topButton=<button className="pdv-catalog-top" aria-label="Voltar ao topo dos produtos" title="Voltar ao topo dos produtos" onClick={returnCatalogTop}><FiArrowUp/></button>
  const renderProducts=products=><div className={'pdv-products '+(layout==='list'?'pdv-list':'')}>
    {products.map(p=>{const ProductBody=tabletUI?'div':'button';return <article key={p.id} className={'pdv-product '+(!available(p)?'pdv-unavailable':'')}><ProductBody className="pdv-product-add" {...(tabletUI?{}:{disabled:blocked||!available(p),'aria-label':'Adicionar '+p.name,onClick:()=>act('add',{productId:p.id})})}><small className="pdv-product-code">#{codeLabel(p.code)}</small><strong className="pdv-product-name" title={p.name}>{p.name}</strong>{p.brand&&<small className="pdv-product-detail" title={`${p.brand} · ${p.flavor} · ${p.volume}`}>{p.brand} · {p.flavor} · {p.volume}</small>}<span className="pdv-product-price">{money(p.priceCents)}</span>{!available(p)&&<small className="pdv-error">{statusText(p)}</small>}</ProductBody>{tabletUI?<div className="pdv-product-tools"><button className="pdv-icon" aria-label={'Personalizar '+p.name} title="Personalizar produto" disabled={blocked||!available(p)} onClick={()=>setDialog({kind:'add',id:p.id})}><FiEdit2/></button><button className="pdv-product-plus pdv-primary" aria-label={'Adicionar '+p.name} title="Adicionar ao pedido" disabled={blocked||!available(p)} onClick={()=>act('add',{productId:p.id})}><FiPlus/></button></div>:<button className="pdv-icon" aria-label={'Personalizar '+p.name} title="Personalizar produto" disabled={blocked||!available(p)} onClick={()=>setDialog({kind:'add',id:p.id})}><FiEdit2/></button>}</article>})}{!products.length&&<p>Nenhum produto encontrado.</p>}</div>
  const catalogProducts=grouped?.length?<div className="pdv-catalog-groups">{grouped.map(g=>{const key=groupKey(g.key),open=!collapsed.includes(key);return <section key={g.key} className="pdv-catalog-group"><h3 className="pdv-catalog-group-title"><button aria-expanded={open} onClick={()=>toggleGroup(key)}>{open?<FiChevronDown aria-hidden="true"/>:<FiChevronRight aria-hidden="true"/>}<span>{g.label}</span></button></h3>{open&&g.details.map(sub=>{const subKey=groupKey(g.key,sub.key),subOpen=!collapsed.includes(subKey);return <section key={sub.key} className="pdv-catalog-subgroup"><h4 className="pdv-catalog-subgroup-title"><button aria-expanded={subOpen} onClick={()=>toggleGroup(subKey)}>{subOpen?<FiChevronDown aria-hidden="true"/>:<FiChevronRight aria-hidden="true"/>}<span>{sub.label}</span></button></h4>{subOpen&&renderProducts(sub.rows)}</section>})}</section>})}</div>:renderProducts(rows)
  const cartButton=d&&<button hidden={sheetOpen} ref={cartTrigger} className="pdv-cart-trigger pdv-primary" aria-expanded={panel} aria-controls="pdv-current-order" onClick={panel?closeSheet:openSheet}><FiShoppingCart/> {count(d)} unidades · {money(total(d))} · {panel?'Recolher pedido':'Ver carrinho'}</button>
  return <section ref={pdvRoot} className={'pdv fc'+(attendance?' pdv-attendance':'')+(tabletUI?' pdv-tablet-ui':' pdv-desktop-ui')} aria-label="PDV — laboratório QA">
    <header className="pdv-header">{attendance?<div className="pdv-attendance-context"><small>Hoje: {today} · Operador: {operator}</small><small>Simulação QA · {profiles[s.role]}</small>{fullscreenState.message&&<small role="status" className="pdv-fullscreen-status">{fullscreenState.message}</small>}</div>:<div><h1>PDV</h1><small>Unidade fictícia · Prévia QA</small></div>}<div className="pdv-actions"><button disabled={!r.operate||['expired','offline'].includes(s.scenario)} onClick={()=>setDialog({kind:'central'})}>Pedidos em andamento</button><CashIndicator label={indicator} detailAllowed={r.details&&s.scenario!=='expired'&&s.scenario!=='offline'} expanded={dialog?.kind==='cash'} onClick={()=>setDialog({kind:'cash'})}/><button className="pdv-attendance-toggle" aria-pressed={attendance} disabled={fullscreenState.pending} onClick={toggleAttendance}>{attendance?<FiMinimize aria-hidden="true"/>:<FiMaximize aria-hidden="true"/>}{attendance?'Sair da tela cheia':'Tela cheia'}</button></div></header>
    <details className="pdv-lab"><summary>Laboratório QA — controles de cenário (sem venda, cobrança ou impressão real)</summary><div className="pdv-controls"><label>Perfil simulado<select value={s.role} disabled={!!s.unknown||s.scenario==='expired'} onChange={e=>changeScope('profile',{role:e.target.value})}>{Object.entries(profiles).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Dispositivo simulado<select value={s.device} disabled={!!s.unknown||s.scenario==='expired'} onChange={e=>changeScope('device',{device:e.target.value})}><option value="computer">Computador</option><option value="tablet">Tablet</option></select></label><label>Cenário<select value={s.scenario} disabled={!!s.unknown||s.scenario==='expired'} onChange={e=>{setDialog(null);act('scenario',{value:e.target.value})}}>{Object.entries(scenarios).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{r.configure&&<label>Modalidade padrão do dispositivo<select value={s.preferences[s.device]} onChange={e=>act('preference',{device:s.device,mode:e.target.value})}><option value="salao">Salão</option><option value="delivery">Delivery</option></select></label>}<label>Item do cenário<select value={fixture} onChange={e=>setFixture(e.target.value)}>{[...s.products,...s.extras].filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button onClick={()=>act('price',{id:fixture})}>Simular aumento de R$ 1</button><button onClick={()=>act('block',{id:fixture})}>Alternar disponibilidade</button><button onClick={()=>changeScope('reset',{device:initialDevice})}>Reiniciar prévia</button></div></details>
    {s.notice&&<p className="pdv-notice" role="status">{s.notice}</p>}
    {s.unknown&&<div className="pdv-warning" role="alert">Resultado de {s.unknown.kind} desconhecido. Não repita a operação. <button onClick={()=>act('recover')}>Consultar situação</button></div>}
    {s.scenario==='expired'?<div className="pdv-warning" role="alert">Sessão expirada no cenário; rascunhos descartados. <button onClick={()=>act('reauth')}>Simular nova autenticação</button></div>:!r.operate?<p role="alert">Perfil simulado sem direito de vendas.</p>:d&&<>
    {!s.unknown&&blocked&&<div className="pdv-warning" role="alert">{indicator}. Operações bloqueadas; rascunhos preservados. {s.scenario==='offline'&&<button onClick={()=>act('scenario',{value:'open'})}>Simular reconexão</button>}{s.scenario==='closed'&&['owner','manager','supervisor'].includes(s.role)&&<button onClick={()=>act('scenario',{value:'open'})}>Simular abertura</button>}{s.scenario==='closed'&&s.role==='reception'&&<button onClick={()=>act('scenario',{value:'requested'})}>Simular solicitação</button>}</div>}
    {draftBar}
    <div className="pdv-columns"><section className="pdv-card pdv-catalog" aria-label="Catálogo PDV"><div className="pdv-catalog-head pdv-tablet-catalog-head"><h2>Produtos</h2>{catalogSearch}{catalogViews}{(!tabletUI||!narrow)&&catalogPastTop&&topButton}</div><div ref={catalogScroll} className="pdv-catalog-scroll" onScroll={e=>setCatalogPastTop(e.currentTarget.scrollTop>160)}><div className="pdv-tablet-filters"><div className="pdv-category-row">{catalogCategories}<div className="pdv-filter-pair">{tabletDetail}{catalogSort}{groupToggle}</div></div></div>{catalogProducts}</div></section>
    {sheetOpen?<TabletSheet onClose={closeSheet} closeRef={sheetClose}>{cart}</TabletSheet>:cart}</div>{tabletUI&&narrow?<div className="pdv-tablet-bottom" hidden={sheetOpen}>{cartButton}{catalogPastTop&&!sheetOpen&&topButton}</div>:cartButton}
    </>}
    {product&&d&&!blocked&&['add','edit'].includes(dialog?.kind)&&<Personalize key={dialog.kind+dialog.id} state={s} product={product} line={selectedLine} onClose={()=>setDialog(null)} onSave={values=>{act(dialog.kind==='edit'?'edit':'add',{...values,id:selectedLine?.id,productId:product.id});setDialog(null)}}/>}
    {paymentOrder&&!s.unknown&&r.pay&&<Payment key={paymentOrder.id} state={s} order={paymentOrder} onClose={()=>setDialog(null)} onPay={fields=>{const done=fields.amount===total(paymentOrder)-paid(paymentOrder);act('pay',fields);if(s.scenario==='paymentUnknown'||done&&s.scenario!=='conflict')setDialog(null)}}/>}
    {dialog?.kind==='central'&&<CashDialog title="Pedidos em andamento" onClose={()=>setDialog(null)}><div className="pdv-tabs">{['',...Object.keys(modes)].map(m=><button key={m} aria-pressed={centralFilter===m} onClick={()=>setCentralFilter(m)}>{modes[m]??'Todos'}</button>)}</div>{filteredOrders.map(o=><article key={o.id} className="pdv-line"><strong>#{String(o.id).padStart(3,'0')} · {o.customer.name||'Sem identificação'}</strong><small>{modes[o.mode]} · {o.prep} · {paid(o)===total(o)?'Pago':paid(o)>0?'Parcialmente pago':'Pendente'}</small>{r.pay&&<strong>{money(total(o))} · restante {money(total(o)-paid(o))}</strong>}<div className="pdv-actions">{o.prep!=='Entregue'&&<button disabled={blocked} onClick={()=>act('prep',{id:o.id})}>{o.prep==='Em preparação'?'Marcar pronto':'Marcar entregue'}</button>}{r.pay&&paid(o)<total(o)&&<button disabled={blocked} onClick={()=>setDialog({kind:'payment',id:o.id})}>Receber</button>}</div></article>)}{filteredOrders.length===0&&<p role="status">{orders.length?'Nenhum pedido encontrado para este filtro.':'Nenhum pedido confirmado.'}</p>}</CashDialog>}
    {dialog?.kind==='cash'&&<CashDialog title="Expediente simulado" onClose={()=>setDialog(null)}><p>{indicator} · Unidade fictícia · Data operacional 23/12/2026</p><p>Não representa o expediente real do Caixa.</p></CashDialog>}
    {['clear','discard'].includes(dialog?.kind)&&<CashDialog title={dialog.kind==='clear'?'Limpar carrinho?':'Descartar rascunho?'} onClose={()=>setDialog(null)}><p>Apenas este atendimento fictício será alterado.</p><button onClick={()=>setDialog(null)}>Cancelar</button><button disabled={blocked} onClick={()=>{act(dialog.kind,{id:d.id});setDialog(null)}}>Confirmar</button></CashDialog>}
    {block.state==='blocked'&&<CashDialog title="Sair do PDV?" onClose={()=>block.reset()}><p>Os rascunhos em memória serão descartados.</p><button onClick={()=>block.reset()}>Permanecer</button><button onClick={()=>block.proceed()}>Sair e descartar</button></CashDialog>}
  </section>
}
export default function PdvPreview(){
  const {api}=useContext(DeviceAccess)??{}
  const [access,setAccess]=useState(null)
  useEffect(()=>{let active=true;if(import.meta.env.MODE==='qa-pdv'&&window.location.hostname==='127.0.0.1'&&api)api.read().then(result=>{if(active)setAccess(isLabSession(result)?{operator:result.operator}:'denied')},()=>{if(active)setAccess('denied')});return()=>{active=false}},[api])
  if(import.meta.env.MODE!=='qa-pdv'||window.location.hostname!=='127.0.0.1'||!api||access==='denied')return <section role="alert">Prévia exclusiva do laboratório autenticado.</section>
  return access&&access!=='denied'?<Simulation operator={access.operator}/>:<p role="status">Verificando ambiente de laboratório…</p>
}
