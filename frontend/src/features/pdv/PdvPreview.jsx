/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvPreview.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Authenticated, isolated PDV preview / PT: Prévia autenticada e isolada do PDV
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.19
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.19 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-27 | 0.1.17 | Matheus Rodrigues | FEAT | Payments visual QA / QA visual de Pagamentos
 * @history 2026-12-27 | 0.1.16 | Matheus Rodrigues | FEAT | Shared QA order navigation / Navegação compartilhada de Pedidos no QA
 * @history 2026-12-24 | 0.1.15 | Matheus Rodrigues | REFAC | Share neutral catalog and sheet / Compartilhar catálogo e painel neutros
 * @history 2026-12-24 | 0.1.14 | Matheus Rodrigues | FEAT | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
 * @history 2026-12-24 | 0.1.13 | Matheus Rodrigues | FEAT | Shared desktop catalog and compact side cart / Catálogo compartilhado e carrinho lateral compacto
 * @history 2026-12-24 | 0.1.12 | Matheus Rodrigues | FEAT | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
 * @history 2026-12-24 | 0.1.11 | Matheus Rodrigues | FEAT | Stable contextual filter and split-screen alignment / Filtro contextual estável e alinhamento em tela dividida
 * @history 2026-12-24 | 0.1.10 | Matheus Rodrigues | FEAT | Compact responsive toolbar and interaction contrast / Barra compacta responsiva e contraste de interação
 */
import {useCallback,useContext,useEffect,useReducer,useRef,useState} from 'react'
import {useBlocker} from 'react-router-dom'
import {FiShoppingCart,FiPlus,FiMaximize,FiMinimize,FiChevronDown,FiChevronUp,FiInfo} from 'react-icons/fi'
import {DeviceAccess} from '../auth/services/session.js'
import {isLabSession} from '../cash/previewModel.js'
import {CashDialog,CashIndicator} from '../cash/CashPresentation.jsx'
import {canConfirm,canOperate,count,current,initialState,modes,money,paid,profiles,rights,scenarios,total,transition,visibleOrders} from './previewModel.js'
import {usePdvCatalog} from './PdvCatalog.jsx'
import TabletSheet from './PdvSheet.jsx'
import {CartLines,Payment,Personalize} from './PdvPresentation.jsx'
import OrdersCenter from '../orders/OrdersCenter.jsx'
import PaymentsQaPanel from '../payments/PaymentsQaPanel.jsx'
import {initialPaymentsQa,paymentsQaTransition,projectPayments} from '../payments/paymentsQaModel.js'
import OrdersQaEdit from '../orders/OrdersQaEdit.jsx'
import {initialOrdersQa,ordersQaTransition,projectOrders} from '../orders/ordersQaModel.js'
import {isActive,defaultModalities,scopeModalities} from '../orders/ordersView.js'
import {createAttendanceFullscreen} from './attendanceFullscreen.js'
import '../cash/cash.css'
import './pdv.css'

function formatToday(){return new Intl.DateTimeFormat('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date())}
export function Simulation({operator,initialDevice='computer',ordersLab=false,paymentsLab=false}){
  const [attendance,setAttendance]=useState(false),[today,setToday]=useState(formatToday)
  useEffect(()=>{const timer=window.setInterval(()=>setToday(formatToday()),60000);return()=>window.clearInterval(timer)},[])
  const [s,dispatch]=useReducer(paymentsLab?paymentsQaTransition:ordersLab?ordersQaTransition:transition,initialDevice,device=>paymentsLab?initialPaymentsQa(device,Date.now()):ordersLab?initialOrdersQa(device,Date.now()):initialState(device))
  const [selectedModes,setSelectedModes]=useState(()=>defaultModalities(initialDevice))
  const [screen,setScreen]=useState('pdv'),[editId,setEditId]=useState(null),[sound,setSound]=useState(false)
  const audio=useRef(null)
  useEffect(()=>()=>{const ctx=audio.current;audio.current=null;if(ctx)void ctx.close().catch(()=>{})},[])
  const playNotice=()=>{const ctx=audio.current;if(!sound||!ctx||ctx.state!=='running')return;const oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.frequency.value=660;gain.gain.value=.025;oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+.12)}
  const toggleSound=()=>{if(sound){setSound(false);return}try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;const ctx=audio.current??new Audio();audio.current=ctx;void ctx.resume().then(()=>setSound(ctx.state==='running')).catch(()=>setSound(false))}catch{setSound(false)}}
  const [panel,setPanel]=useState(false),[dialog,setDialog]=useState(null),[centralFilter,setCentralFilter]=useState('')
  const [fixture,setFixture]=useState('qa-product-1')
  const tabletUI=initialDevice==='tablet'
  const fullscreen=useRef(null),[fullscreenState,setFullscreenState]=useState({native:false,pending:false,message:''})
  useEffect(()=>{const controller=createAttendanceFullscreen(document,state=>{setAttendance(state.active);setFullscreenState(state)});fullscreen.current=controller;return()=>{fullscreen.current=null;controller.dispose()}},[])
  const toggleAttendance=()=>{if(fullscreen.current){void fullscreen.current.toggle()}else setAttendance(v=>!v)}
  const [expanded,setExpanded]=useState(false),[orderTab,setOrderTab]=useState('items'),[narrow,setNarrow]=useState(false)
  const pdvRoot=useRef(null)
  useEffect(()=>{if(!tabletUI)return;const node=pdvRoot.current;const measure=()=>setNarrow(node.clientWidth<=800);measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect()},[tabletUI])
  const sheetGesture=useRef(null),sheetClose=useRef(null),cartTrigger=useRef(null),draftTabs=useRef(null),orderScroll=useRef(null)
  const openSheet=()=>{setExpanded(false);setOrderTab('items');setPanel(true)}
  const closeSheet=()=>{setPanel(false);setExpanded(false);if(!tabletUI)cartTrigger.current?.focus()}
  const handleSheetPointerDown=e=>{sheetGesture.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)}
  const handleSheetPointerUp=e=>{const start=sheetGesture.current;sheetGesture.current=null;if(start===null)return;const delta=e.clientY-start;if(delta < -35)setExpanded(true);else if(delta > 35){if(expanded)setExpanded(false);else closeSheet()}}
  const d=current(s),blocked=!canOperate(s),r=rights(s.role),dirty=s.drafts.some(x=>x.lines.length||x.note||Object.values(x.customer).some(Boolean))
  const sheetOpen=tabletUI&&narrow&&panel&&!!d&&r.operate&&s.scenario!=='expired'
  const wasSheetOpen=useRef(false)
  useEffect(()=>{if(wasSheetOpen.current&&!sheetOpen)cartTrigger.current?.focus();wasSheetOpen.current=sheetOpen},[sheetOpen])
  useEffect(()=>{draftTabs.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'})},[s.active])
  useEffect(()=>{if(orderScroll.current)orderScroll.current.scrollTop=0},[orderTab,s.active,d?.mode,sheetOpen])
  const block=useBlocker(useCallback(({currentLocation,nextLocation})=>dirty&&currentLocation.pathname!==nextLocation.pathname,[dirty]))
  const act=(type,fields={})=>{if(['new','select','mode','discard','confirm','reset','profile','device','reauth'].includes(type))setOrderTab('items');dispatch({type,...fields,...(ordersLab?{now:Date.now()}: {})})}
  useEffect(()=>{if(!dirty)return;const warn=e=>{e.preventDefault();e.returnValue=''};const exit=e=>{if(!window.confirm('Encerrar sessão e descartar os rascunhos fictícios?'))e.preventDefault()};window.addEventListener('beforeunload',warn);window.addEventListener('fm-pdv-qa-exit',exit);return()=>{window.removeEventListener('beforeunload',warn);window.removeEventListener('fm-pdv-qa-exit',exit)}},[dirty])
  useEffect(()=>{if(!s.notice)return;const timer=setTimeout(()=>dispatch({type:'notice',notice:''}),5500);return()=>clearTimeout(timer)},[s.notice])
  const {catalogView,catalogPastTop,topButton,resetCatalog}=usePdvCatalog({products:s.products,tabletUI,narrow,blocked,readOnly:false,resetKey:s.scenario+':'+s.role,onAdd:productId=>act('add',{productId}),onPersonalize:id=>setDialog({kind:'add',id})})
  const selectedLine=dialog?.kind==='edit'?d?.lines.find(l=>l.id===dialog.id):null
  const product=s.products.find(p=>p.id===(selectedLine?.productId??dialog?.id))
  const orders=visibleOrders(s),filteredOrders=orders.filter(o=>!centralFilter||o.mode===centralFilter)
  const orderRows=paymentsLab?projectPayments(s):ordersLab?projectOrders(s):[],editing=orderRows.find(o=>o.id===editId&&o.canEdit)
  const defaults=defaultModalities(s.device),scopedRows=paymentsLab?scopeModalities(orderRows,selectedModes):orderRows
  const centralAllowed=r.operate&&!['expired','offline'].includes(s.scenario)
  const switchScreen=next=>{setDialog(null);setPanel(false);setEditId(null);setScreen(next)}
  const paymentOrder=dialog?.kind==='payment'?orders.find(o=>o.id===dialog.id):null
  const changeScope=(type,fields)=>{if(dirty&&!window.confirm('Descartar os rascunhos desta sessão simulada?'))return;setDialog(null);setPanel(false);setEditId(null);setScreen('pdv');if(type==='device'||type==='reset')setSelectedModes(defaultModalities(fields.device));resetCatalog();act(type,fields)}
  const confirm=receive=>{if(!canConfirm(s))return;const id=s.nextOrder;act('confirm');if(ordersLab&&s.scenario==='open'&&(!paymentsLab||selectedModes.includes(d.mode)))playNotice();setPanel(false);if(receive&&r.pay&&s.scenario!=='uncertain'&&s.scenario!=='conflict')setDialog({kind:'payment',id})}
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
  const cartButton=d&&<button hidden={sheetOpen} ref={cartTrigger} className="pdv-cart-trigger pdv-primary" aria-expanded={panel} aria-controls="pdv-current-order" onClick={panel?closeSheet:openSheet}><FiShoppingCart/> {count(d)} unidades · {money(total(d))} · {panel?'Recolher pedido':'Ver carrinho'}</button>
  return <section ref={pdvRoot} className={'pdv fc'+(attendance?' pdv-attendance':'')+(tabletUI?' pdv-tablet-ui':' pdv-desktop-ui')} aria-label="PDV — laboratório QA">
    <header className="pdv-header">{attendance?<div className="pdv-attendance-context"><small>Hoje: {today} · Operador: {operator}</small><small>Simulação QA · {profiles[s.role]}</small>{fullscreenState.message&&<small role="status" className="pdv-fullscreen-status">{fullscreenState.message}</small>}</div>:<div><h1>PDV</h1><small>Unidade fictícia · Prévia QA</small></div>}<div className="pdv-actions">{ordersLab?<><button aria-pressed={screen==='pdv'} onClick={()=>switchScreen('pdv')}>PDV</button><button aria-pressed={screen==='orders'} disabled={!centralAllowed} onClick={()=>switchScreen('orders')}>Pedidos <strong>{scopedRows.filter(isActive).length}</strong></button></>:<button disabled={!r.operate||['expired','offline'].includes(s.scenario)} onClick={()=>setDialog({kind:'central'})}>Pedidos em andamento</button>}<CashIndicator label={indicator} detailAllowed={r.details&&s.scenario!=='expired'&&s.scenario!=='offline'} expanded={dialog?.kind==='cash'} onClick={()=>setDialog({kind:'cash'})}/><button className="pdv-attendance-toggle" aria-pressed={attendance} disabled={fullscreenState.pending} onClick={toggleAttendance}>{attendance?<FiMinimize aria-hidden="true"/>:<FiMaximize aria-hidden="true"/>}{attendance?'Sair da tela cheia':'Tela cheia'}</button></div></header>
    <details className="pdv-lab"><summary>Laboratório QA — controles de cenário (sem venda, cobrança ou impressão real)</summary><div className="pdv-controls"><label>Perfil simulado<select value={s.role} disabled={!!s.unknown||s.scenario==='expired'} onChange={e=>changeScope('profile',{role:e.target.value})}>{Object.entries(profiles).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Dispositivo simulado<select value={s.device} disabled={!!s.unknown||s.scenario==='expired'} onChange={e=>changeScope('device',{device:e.target.value})}><option value="computer">Computador</option><option value="tablet">Tablet</option></select></label><label>Cenário<select value={s.scenario} disabled={!!s.unknown||s.scenario==='expired'} onChange={e=>{setDialog(null);act('scenario',{value:e.target.value})}}>{Object.entries(scenarios).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{r.configure&&<label>Modalidade padrão do dispositivo<select value={s.preferences[s.device]} onChange={e=>act('preference',{device:s.device,mode:e.target.value})}><option value="salao">Salão</option><option value="delivery">Delivery</option></select></label>}<label>Item do cenário<select value={fixture} onChange={e=>setFixture(e.target.value)}>{[...s.products,...s.extras].filter(p=>p.active).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button onClick={()=>act('price',{id:fixture})}>Simular aumento de R$ 1</button><button onClick={()=>act('block',{id:fixture})}>Alternar disponibilidade</button><button onClick={()=>changeScope('reset',{device:initialDevice})}>Reiniciar prévia</button></div></details>
    {s.notice&&<p className="pdv-notice" role="status">{s.notice}</p>}
    {s.unknown&&<div className="pdv-warning" role="alert">Resultado de {s.unknown.kind} desconhecido. Não repita a operação. <button onClick={()=>act('recover')}>Consultar situação</button></div>}
    <div className="orders-lab-pdv" hidden={ordersLab&&(screen==='orders'&&centralAllowed)}>
    {s.scenario==='expired'?<div className="pdv-warning" role="alert">Sessão expirada no cenário; rascunhos descartados. <button onClick={()=>act('reauth')}>Simular nova autenticação</button></div>:!r.operate?<p role="alert">Perfil simulado sem direito de vendas.</p>:d&&<>
    {!s.unknown&&blocked&&<div className="pdv-warning" role="alert">{indicator}. Operações bloqueadas; rascunhos preservados. {s.scenario==='offline'&&<button onClick={()=>act('scenario',{value:'open'})}>Simular reconexão</button>}{s.scenario==='closed'&&['owner','manager','supervisor'].includes(s.role)&&<button onClick={()=>act('scenario',{value:'open'})}>Simular abertura</button>}{s.scenario==='closed'&&s.role==='reception'&&<button onClick={()=>act('scenario',{value:'requested'})}>Simular solicitação</button>}</div>}
    {draftBar}
    <div className="pdv-columns">{catalogView}
    {sheetOpen?<TabletSheet onClose={closeSheet} closeRef={sheetClose}>{cart}</TabletSheet>:cart}</div>{tabletUI&&narrow?<div className="pdv-tablet-bottom" hidden={sheetOpen}>{cartButton}{catalogPastTop&&!sheetOpen&&topButton}</div>:cartButton}
    </>}
    </div>
    {ordersLab&&centralAllowed&&<OrdersCenter orders={orderRows} selectedModes={paymentsLab?selectedModes:undefined} defaultModes={defaults} onModesChange={setSelectedModes} visible={screen==='orders'} blocked={blocked||!r.details} onStage={(id,stage)=>act('qa-stage',{id,stage})} onEdit={id=>{setEditId(id)}} onPay={(id,initialKind)=>setDialog({kind:'payment',id,initialKind})} paymentsLab={paymentsLab} onArrival={()=>{const mode=paymentsLab?(selectedModes.find(m=>m!=='delivery'||r.delivery)??(r.delivery?'delivery':'viagem')):'viagem';act('qa-arrival',{mode});if(s.scenario==='open'&&s.orders.length<500&&(!paymentsLab||selectedModes.includes(mode)))playNotice()}} sound={sound} onSound={toggleSound}/>}
    {ordersLab&&editing&&screen==='orders'&&<OrdersQaEdit key={editing.id} order={paymentsLab?orders.find(o=>o.id===editing.id):editing} state={s} financial={paymentsLab} blocked={blocked||s.scenario==='conflict'} onCancel={()=>setEditId(null)} onSave={(values,reason)=>{if(s.scenario==='conflict')return;if(paymentsLab){act('fin-edit',{id:editing.id,...values});setEditId(null)}else if(window.confirm('Salvar a alteração fictícia no mesmo pedido?')){act('qa-edit',{id:editing.id,quantities:values,reason});setEditId(null)}}}/>}
    {product&&d&&!blocked&&['add','edit'].includes(dialog?.kind)&&<Personalize key={dialog.kind+dialog.id} state={s} product={product} line={selectedLine} onClose={()=>setDialog(null)} onSave={values=>{act(dialog.kind==='edit'?'edit':'add',{...values,id:selectedLine?.id,productId:product.id});setDialog(null)}}/>}
    {paymentOrder&&!s.unknown&&r.pay&&paymentsLab&&<PaymentsQaPanel key={paymentOrder.id+':'+(dialog.initialKind??'receive')} state={s} order={paymentOrder} initialKind={dialog.initialKind} onClose={()=>setDialog(null)} act={act}/>}
    {paymentOrder&&!s.unknown&&r.pay&&!paymentsLab&&<Payment key={paymentOrder.id} state={s} order={paymentOrder} onClose={()=>setDialog(null)} onPay={fields=>{const done=fields.amount===total(paymentOrder)-paid(paymentOrder);act('pay',fields);if(s.scenario==='paymentUnknown'||done&&s.scenario!=='conflict')setDialog(null)}}/>}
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
  const legacy=window.location.hash.startsWith('#qa-legacy-')?window.location.hash.slice(11):null;
  return access&&access!=='denied'?<Simulation operator={access.operator} ordersLab={legacy!=='pdv'} paymentsLab={!['pdv','orders'].includes(legacy)}/>:<p role="status">Verificando ambiente de laboratório…</p>
}
