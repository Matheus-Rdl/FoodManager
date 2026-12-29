/* ERP COMPANY — FOODMANAGER
 * @file src/features/cash/CashIntegrated.jsx
 * @module Cash
 * @layer UI
 * @description EN: Persistent cash interface / PT: Interface persistente do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.7
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.7 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
 * @history 2026-12-27 | 0.1.6 | Matheus Rodrigues | FIX | Use explicit device profile / Usar perfil explícito do dispositivo
 * @history 2026-12-27 | 0.1.5 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.4 | Matheus Rodrigues | FEAT | Shared persistent PDV and Orders in QA / PDV e Pedidos persistentes em QA
 * @history 2026-12-24 | 0.1.3 | Matheus Rodrigues | FEAT | Integrate authorized cart / Integrar carrinho autorizado
 * @history 2026-12-24 | 0.1.2 | Matheus Rodrigues | FEAT | Integrated read-only PDV / PDV integrado somente leitura
 * @history 2026-12-23 | 0.1.1 | Matheus Rodrigues | FIX | Defer initial cash refresh and cancel on cleanup / Adiar consulta inicial e cancelar na desmontagem
 */
import {useCallback,useContext,useEffect,useEffectEvent,useRef,useState} from 'react'
import {FiMaximize,FiMinimize} from 'react-icons/fi'
import PdvIntegrated from '../pdv/PdvIntegrated.jsx'
import OrdersCenter from '../orders/OrdersCenter.jsx'
import {useOrdersIntegration} from '../orders/useOrdersIntegration.js'
import {isActive,defaultModalities,scopeModalities} from '../orders/ordersView.js'
import {createPdvCatalogApi,catalogError,samePdvScope} from '../pdv/pdvCatalogApi.js'
import {createAttendanceFullscreen} from '../pdv/attendanceFullscreen.js'
import {DeviceAccess} from '../auth/services/session.js'
import {CashDialog,CashIndicator,ClosedCash,ShiftDetails} from './CashPresentation.jsx'
import PaymentsIntegrated from '../payments/PaymentsIntegrated.jsx'
import {createPaymentsApi,deviceProfile} from '../payments/paymentsApi.js'
import {money} from '../products/productDisplay.js'
import {createCashApi} from './cashApi.js'
import './cash.css'
import '../pdv/pdv.css'
const api=createCashApi(),catalogApi=createPdvCatalogApi(),paymentsApi=createPaymentsApi()
function qaProfile(){return deviceProfile(window.location.hostname,window.__fmQaDeviceProfile)}
const displayDate=date=>date.split('-').reverse().join('/')
const label={closed:'Caixa fechado',open:'Caixa aberto',checking:'Em conferência'}
export default function CashIntegrated(){
  const {lock,api:sessionApi,scope,cart}=useContext(DeviceAccess)??{}
  const [snapshot,setSnapshot]=useState(null),[dialog,setDialog]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[checked,setChecked]=useState(false)
  const [screen,setScreen]=useState('pdv'),[financialDialog,setFinancialDialog]=useState(null)
  const [defaults]=useState(()=>defaultModalities(qaProfile())),[selectedModes,setSelectedModes]=useState(()=>[...defaults])
  const [catalog,setCatalog]=useState(null),[menuError,setMenuError]=useState('')
  const [fullscreenState,setFullscreenState]=useState({active:false,pending:false,message:''}),[narrow,setNarrow]=useState(false)
  const fullscreen=useRef(null),pdvRoot=useRef(null)
  const running=useRef(null),live=useRef(false),uncertain=useRef(false)
  // EN: Single in-flight read or write; never repeat a mutation. PT: Uma consulta ou gravação por vez; não repetir mutações.
  async function operate(action,revision){
    if(running.current||!live.current||navigator.onLine===false)return
    if(action&&(!snapshot||uncertain.current||!snapshot.rights[action]||snapshot.revision!==revision))return
    const controller=new AbortController();running.current=controller;setBusy(true)
    try{
      const next=action?await api.change(action,revision,controller.signal):await api.read(controller.signal)
      if(!live.current||controller.signal.aborted)return
      // EN: Publish only a confirmed session. Cash and menu are independent server reads, not an atomic snapshot.
      // PT: Publicar somente sessão confirmada. Caixa e cardápio são leituras independentes, não um snapshot atômico.
      if(!scope||next.operator!==scope.operator){setSnapshot(null);setCatalog(null);setDialog(null);setChecked(true);lock?.(true);return}
      let menu=null,menuMessage=''
      if(next.status==='open'){
        try{menu=await catalogApi.read(next,controller.signal)}catch(e){
          if(!live.current||controller.signal.aborted)return
          if(e.status===401){setSnapshot(null);setCatalog(null);setDialog(null);setChecked(true);lock?.(true);return}
          // EN: A menu failure does not make a confirmed cash opening uncertain.
          // PT: Falha do cardápio não torna incerta uma abertura confirmada.
          setCatalog(null);menuMessage=catalogError(e)
        }
        if(!live.current||controller.signal.aborted)return
      }
      const session=await sessionApi?.read(controller.signal)
      if(!live.current||controller.signal.aborted)return
      if(!session?.operator||!samePdvScope(scope,session)){
        setSnapshot(null);setCatalog(null);setDialog(null);setChecked(true);lock?.(!!session?.operator||session?.denied===true);return
      }
      if(!session.pages.includes('sales')){
        setSnapshot(null);setCatalog(null);setDialog(null);setChecked(true);setError('Acesso não autorizado. Consulte novamente seus acessos.');return
      }
      setSnapshot(next);setCatalog(menu);setMenuError(menuMessage);setChecked(true)
      if(!next.detail)setDialog(previous=>previous?.action==='details'?null:previous)
      if(action){setDialog(null);setError('')}else if(!uncertain.current)setError('')
      if(uncertain.current){setError('Situação consultada. Confira o expediente ou solicitação antes de realizar outra operação.');uncertain.current=false}
    }catch(e){
      if(!live.current||controller.signal.aborted)return
      setSnapshot(null);setCatalog(null);setMenuError('');setDialog(null);setChecked(true)
      if(e.status===401){lock?.(true);setError('Sessão encerrada. Entre novamente.')}else if(e.status===403)setError('Acesso não autorizado. Consulte novamente seus acessos.')
      else {if(action)uncertain.current=true;setError(action?'Resultado não confirmado. Consulte a situação do Caixa antes de repetir.':'Não foi possível confirmar o Caixa. Operações bloqueadas.')}
    }finally{if(running.current===controller){running.current=null;if(live.current)setBusy(false)}}
  }
  const refresh=useEffectEvent((force=false)=>{if((force||document.visibilityState==='visible')&&navigator.onLine!==false)void operate()})
  useEffect(()=>{
    live.current=true
    // EN: Defer initial I/O until after effect setup. PT: Adiar consulta inicial até concluir o efeito.
    const initialTimer=setTimeout(()=>refresh(true),0)
    const timer=setInterval(()=>refresh(),10000)
    const visible=()=>refresh(),offline=()=>{running.current?.abort();running.current=null;uncertain.current=true;setSnapshot(null);setCatalog(null);setMenuError('');setBusy(false);setDialog(null);setChecked(true);setError('Conexão interrompida. Operações bloqueadas até nova consulta.')}
    document.addEventListener('visibilitychange',visible);window.addEventListener('focus',visible);window.addEventListener('online',visible);window.addEventListener('offline',offline)
    return()=>{live.current=false;running.current?.abort();running.current=null;clearTimeout(initialTimer);clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('focus',visible);window.removeEventListener('online',visible);window.removeEventListener('offline',offline)}
  },[])
  useEffect(()=>{const controller=createAttendanceFullscreen(document,setFullscreenState);fullscreen.current=controller;return()=>{fullscreen.current=null;controller.dispose()}},[])
  useEffect(()=>{const node=pdvRoot.current;const measure=()=>setNarrow(node.clientWidth<=800);measure();const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect()},[])
  const view=snapshot?{...snapshot,detail:snapshot.detail?{...snapshot.detail,date:displayDate(snapshot.detail.date)}:null,open:snapshot.rights.open&&!busy,request:snapshot.rights.request&&!busy}:null
  const canConfirm=dialog&&view&&snapshot.revision===dialog.revision&&view[dialog.action]===true
  const integrated=view?.status==='open',attendance=fullscreenState.active
  const pdvLayout=integrated||attendance
  const accessDenied=error.startsWith('Acesso não autorizado')||menuError.startsWith('Catálogo não autorizado')
  useEffect(()=>{if(accessDenied)cart?.deny()},[accessDenied,cart])
  // EN: Keep commercial builds unchanged; backend independently enforces synthetic scope.
  // PT: Preservar builds comerciais; backend valida o escopo sintético de forma independente.
  const ordersLab=import.meta.env.MODE==='qa-orders-integrated'&&scope?.company==='alpha'&&/^lab_[a-f0-9]{24}$/.test(scope?.unit??'')&&!!scope?.operator
  const orderScope=ordersLab?JSON.stringify([scope.company,scope.unit,scope.operator]):''
  const orderSync=useOrdersIntegration(!!(ordersLab&&integrated&&!accessDenied),orderScope,()=>lock?.(true),selectedModes)
  const orderState=orderSync.state,orderRows=orderState.verified&&integrated&&!accessDenied?orderState.orders:[]
  const showOrders=ordersLab&&screen==='orders'&&integrated&&!accessDenied
  const orderReady=ordersLab&&integrated&&!accessDenied&&orderState.verified
  const openFinancial=useCallback((id,number,kind='receive')=>setFinancialDialog({id,number,kind,scope:orderScope}),[orderScope])
  const openFromOrder=(id,kind='receive')=>{const o=orderRows.find(r=>r.id===id);if(orderReady&&o?.canViewPayment)openFinancial(id,o.number,kind)}
  const openReceive=useCallback((id,number)=>openFinancial(id,number),[openFinancial])
  useEffect(()=>{setFinancialDialog(null)},[orderScope])

  return <section ref={pdvRoot} className={pdvLayout?'fc pdv pdv-integrated '+(narrow?'pdv-tablet-ui':'pdv-desktop-ui')+(attendance?' pdv-attendance':''):'fc'} aria-label="Caixa — integrado">
    <header className={pdvLayout?'pdv-header':'fc-sticky'}><div className={attendance?'pdv-attendance-context':undefined}>{!attendance&&<><p className="fc-eyebrow">VENDAS / PDV</p><h1>PDV</h1></>}{view&&<small>Unidade: {view.unit} · Operador: {view.operator} · {displayDate(view.serverDate)} {view.serverTime}</small>}{fullscreenState.message&&<small role="status" className="pdv-fullscreen-status">{fullscreenState.message}</small>}</div><div className="pdv-actions">{integrated&&(ordersLab?<><button aria-pressed={!showOrders} onClick={()=>setScreen('pdv')}>PDV</button><button aria-pressed={!!showOrders} onClick={()=>setScreen('orders')}>Pedidos <strong>{orderState.verified?scopeModalities(orderRows,selectedModes).filter(isActive).length:'—'}</strong></button></>:<button disabled>Pedidos em andamento</button>)}<CashIndicator label={view?label[view.status]:checked?(error.startsWith('Conexão interrompida')?'Sem conexão':'Não confirmado'):'Consultando Caixa'} detailAllowed={!!view?.detail} expanded={dialog?.action==='details'&&!!view?.detail} onClick={()=>setDialog({action:'details'})}/>{pdvLayout&&<button className="pdv-attendance-toggle" aria-pressed={attendance} disabled={fullscreenState.pending} onClick={()=>{void fullscreen.current?.toggle()}}>{attendance?<FiMinimize aria-hidden="true"/>:<FiMaximize aria-hidden="true"/>}{attendance?'Sair da tela cheia':'Tela cheia'}</button>}</div></header>
    {error&&<p role="alert" className="fc-notice">{error}</p>}
    {view?.previousPending&&<p role="status" className="fc-notice">Expediente anterior encerrado, aguardando aprovação.</p>}
    {!view?<section className="fc-card fc-closed"><h2>{checked?'Caixa indisponível':'Consultando Caixa…'}</h2><p>Vendas bloqueadas até confirmação do servidor.</p><button disabled={busy} onClick={()=>operate()}>Consultar novamente</button></section>:view.status==='closed'?<ClosedCash view={view} onOpen={()=>setDialog({action:'open',revision:view.revision})} onRequest={()=>setDialog({action:'request',revision:view.revision})}/>:<>
      {view.status==='checking'&&<p role="status" className="fc-notice">Caixa em conferência. Novas vendas bloqueadas.</p>}
      {integrated?(<>{ordersLab&&<small role="status">QA integrado · unidade e dados fictícios · sem cobrança ou impressão real</small>}
        <div className="orders-lab-pdv" hidden={!!showOrders}>{cart?<PdvIntegrated controller={cart} cashOpen={integrated} accessDenied={accessDenied} onExpired={()=>lock?.(true)} catalog={catalog} error={menuError} busy={busy} narrow={narrow} onRefresh={()=>operate()} ordersEnabled={ordersLab} ordersReady={orderReady} visible={!showOrders} onConfirmed={orderSync.confirmed} onConfirmReceive={ordersLab?openReceive:undefined}/>:<p role="alert">Carrinho indisponível.</p>}</div>
        {ordersLab&&<>{orderState.error&&<p role="alert" className="pdv-warning">{orderState.error} <button disabled={orderState.busy} onClick={orderSync.refresh}>Consultar pedidos</button></p>}{showOrders&&!orderState.verified&&!orderState.error&&<p role="status">Consultando pedidos…</p>}<OrdersCenter persistent paymentsLab selectedModes={selectedModes} defaultModes={defaults} onModesChange={setSelectedModes} onPay={openFromOrder} onEdit={id=>openFromOrder(id,'edit')} clockOffset={orderState.clockOffset} orders={orderRows} visible={!!showOrders} blocked={!orderReady||orderState.busy} printingBlocked={!orderReady} onStage={orderSync.change} sound={orderSync.sound} onSound={orderSync.toggleSound}/></>}
      </>):<section className="fc-card fc-closed"><h2>Atendimento bloqueado</h2><p>Aguarde a liberação do Caixa.</p><button disabled>Finalização bloqueada</button></section>}
    </>}
    {dialog?.action==='details'&&view?.detail&&<ShiftDetails integrated view={view} onClose={()=>setDialog(null)} receipts={ordersLab&&integrated&&orderReady?<CashReceipts shift={orderState.shift} onExpired={()=>lock?.(true)}/>:null}/>}
    {ordersLab&&financialDialog?.scope===orderScope&&<PaymentsIntegrated key={orderScope+financialDialog.id} orderId={financialDialog.id} number={financialDialog.number} initialKind={financialDialog.kind} enabled={!!orderReady&&orderRows.find(o=>o.id===financialDialog.id)?.canViewPayment!==false} knownRevision={orderRows.find(o=>o.id===financialDialog.id)?.revision} catalog={catalog} tabletUI={qaProfile()==='tablet'} onClose={()=>setFinancialDialog(null)} onChanged={orderSync.confirmed} onExpired={()=>lock?.(true)}/>}
    {dialog&&['open','request'].includes(dialog.action)&&view&&<CashDialog title={dialog.action==='open'?'Abrir Caixa':'Solicitar abertura do Caixa'} onClose={()=>{if(!busy)setDialog(null)}}><dl className="fc-data"><div><dt>Unidade</dt><dd>{view.unit}</dd></div><div><dt>Data e horário do servidor</dt><dd>{displayDate(view.serverDate)} · {view.serverTime}</dd></div><div><dt>Responsável</dt><dd>{view.operator}</dd></div></dl><p>{dialog.action==='open'?'O expediente será compartilhado entre os profissionais autorizados.':'A solicitação ficará disponível aos profissionais autorizados a abrir o Caixa.'}</p>{!canConfirm&&!busy&&<p role="alert">Situação alterada. Feche e consulte novamente.</p>}<div className="fc-dialog-actions"><button disabled={busy} onClick={()=>setDialog(null)}>Cancelar</button><button disabled={!canConfirm||busy} className="fc-primary" onClick={()=>operate(dialog.action,dialog.revision)}>{dialog.action==='open'?'Confirmar abertura':'Enviar solicitação'}</button></div></CashDialog>}
  </section>
}

function CashReceipts({shift,onExpired}){
 const [summary,setSummary]=useState(null),[error,setError]=useState(''),[tick,setTick]=useState(0),[busy,setBusy]=useState(false)
 useEffect(()=>{const ac=new AbortController();setSummary(null);setError('');setBusy(true);paymentsApi.summary(ac.signal).then(s=>{if(!ac.signal.aborted){if(s.shift!==shift)throw Error('Expediente alterado');setSummary(s)}}).catch(e=>{if(!ac.signal.aborted){setError(e.status===403?'Recebimentos não autorizados.':'Prévia não confirmada. Consulte novamente.');if(e.status===401)onExpired?.()}}).finally(()=>{if(!ac.signal.aborted)setBusy(false)});return()=>ac.abort()},[shift,tick])
 const names={cash:'Dinheiro',pix:'Pix',credit:'Crédito',debit:'Débito'}
 return <section className="fc-payments" aria-label="Prévia dos recebimentos"><h3>Recebimentos do expediente</h3><p>Prévia de QA · não é fechamento ou liquidação bancária.</p>{error&&<p role="alert">{error}</p>}{summary&&<><div><span>Pedidos</span><strong>{summary.orders}</strong></div><div><span>Vendas líquidas de descontos e cancelamentos</span><strong>{money(summary.salesCents)}</strong></div><div><span>Recebido líquido</span><strong>{money(summary.netCents)}</strong></div><div><span>A receber</span><strong>{money(summary.pendingCents)}</strong></div><div><span>A devolver</span><strong>{money(summary.refundPendingCents)}</strong></div>{summary.methods.map(m=><div key={m.method+':'+m.terminalId}><span>{names[m.method]} {m.terminalCode??''}</span><strong>{money(m.netCents)}</strong></div>)}</>}<button disabled={busy} onClick={()=>setTick(n=>n+1)}>{busy?'Consultando…':'Atualizar recebimentos'}</button></section>
}
