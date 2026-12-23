/* ERP COMPANY — FOODMANAGER
 * @file src/features/cash/CashIntegrated.jsx
 * @module Cash
 * @layer UI
 * @description EN: Persistent cash interface / PT: Interface persistente do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.1 | Matheus Rodrigues | FIX | Defer initial cash refresh and cancel on cleanup / Adiar consulta inicial e cancelar na desmontagem
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Persistent cash interface / Interface persistente do Caixa
 */
import {useContext,useEffect,useEffectEvent,useRef,useState} from 'react'
import {DeviceAccess} from '../auth/services/session.js'
import {CashDialog,CashIndicator,ClosedCash,ShiftDetails} from './CashPresentation.jsx'
import {createCashApi} from './cashApi.js'
import './cash.css'
const api=createCashApi()
const displayDate=date=>date.split('-').reverse().join('/')
const label={closed:'Caixa fechado',open:'Caixa aberto',checking:'Em conferência'}
export default function CashIntegrated(){
  const {lock}=useContext(DeviceAccess)??{}
  const [snapshot,setSnapshot]=useState(null),[dialog,setDialog]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[checked,setChecked]=useState(false)
  const running=useRef(null),live=useRef(false),uncertain=useRef(false)
  // EN: Single in-flight read or write; never repeat a mutation. PT: Uma consulta ou gravação por vez; não repetir mutações.
  async function operate(action,revision){
    if(running.current||!live.current)return
    if(action&&(!snapshot||uncertain.current||!snapshot.rights[action]||snapshot.revision!==revision))return
    const controller=new AbortController();running.current=controller;setBusy(true)
    try{
      const next=action?await api.change(action,revision,controller.signal):await api.read(controller.signal)
      if(!live.current||controller.signal.aborted)return
      setSnapshot(next);setChecked(true);if(action){setDialog(null);setError('')}else if(!uncertain.current)setError('')
      if(uncertain.current){setError('Situação consultada. Confira o expediente ou solicitação antes de realizar outra operação.');uncertain.current=false}
    }catch(e){
      if(!live.current||controller.signal.aborted)return
      setSnapshot(null);setDialog(null);setChecked(true)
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
    const visible=()=>refresh(),offline=()=>{running.current?.abort();running.current=null;uncertain.current=true;setSnapshot(null);setBusy(false);setDialog(null);setChecked(true);setError('Conexão interrompida. Operações bloqueadas até nova consulta.')}
    document.addEventListener('visibilitychange',visible);window.addEventListener('focus',visible);window.addEventListener('online',visible);window.addEventListener('offline',offline)
    return()=>{live.current=false;running.current?.abort();running.current=null;clearTimeout(initialTimer);clearInterval(timer);document.removeEventListener('visibilitychange',visible);window.removeEventListener('focus',visible);window.removeEventListener('online',visible);window.removeEventListener('offline',offline)}
  },[])
  const view=snapshot?{...snapshot,detail:snapshot.detail?{...snapshot.detail,date:displayDate(snapshot.detail.date)}:null,open:snapshot.rights.open&&!busy,request:snapshot.rights.request&&!busy}:null
  const canConfirm=dialog&&view&&snapshot.revision===dialog.revision&&view[dialog.action]===true
  return <section className="fc" aria-label="Caixa — integrado">
    <header className="fc-sticky"><div><p className="fc-eyebrow">VENDAS / PDV</p><h1>PDV</h1>{view&&<small>Unidade: {view.unit}</small>}</div><CashIndicator label={view?label[view.status]:checked?(error.startsWith('Conexão interrompida')?'Sem conexão':'Não confirmado'):'Consultando Caixa'} detailAllowed={!!view?.detail} expanded={dialog?.action==='details'&&!!view?.detail} onClick={()=>setDialog({action:'details'})}/></header>
    {error&&<p role="alert" className="fc-notice">{error}</p>}
    {view?.previousPending&&<p role="status" className="fc-notice">Expediente anterior encerrado, aguardando aprovação.</p>}
    {!view?<section className="fc-card fc-closed"><h2>{checked?'Caixa indisponível':'Consultando Caixa…'}</h2><p>Vendas bloqueadas até confirmação do servidor.</p><button disabled={busy} onClick={()=>operate()}>Consultar novamente</button></section>:view.status==='closed'?<ClosedCash view={view} onOpen={()=>setDialog({action:'open',revision:view.revision})} onRequest={()=>setDialog({action:'request',revision:view.revision})}/>:<>
      {view.status==='checking'&&<p role="status" className="fc-notice">Caixa em conferência. Novas vendas bloqueadas.</p>}
      <div className="fc-columns"><section className="fc-card"><h2>Produtos</h2><p>Área do PDV — integração nas etapas 34–37.</p><button disabled>Salão</button><button disabled>Delivery</button></section><section className="fc-card fc-cart"><h2>Pedido atual</h2><p>Nenhum pedido disponível nesta etapa.</p><button disabled className="fc-primary">Finalização bloqueada</button></section></div>
      <p className="fc-info">Sessão compartilhada persistida. Vendas ainda indisponíveis nesta etapa.</p>
    </>}
    {dialog?.action==='details'&&view?.detail&&<ShiftDetails integrated view={view} onClose={()=>setDialog(null)}/>}
    {dialog&&['open','request'].includes(dialog.action)&&view&&<CashDialog title={dialog.action==='open'?'Abrir Caixa':'Solicitar abertura do Caixa'} onClose={()=>{if(!busy)setDialog(null)}}><dl className="fc-data"><div><dt>Unidade</dt><dd>{view.unit}</dd></div><div><dt>Data e horário do servidor</dt><dd>{displayDate(view.serverDate)} · {view.serverTime}</dd></div><div><dt>Responsável</dt><dd>{view.operator}</dd></div></dl><p>{dialog.action==='open'?'O expediente será compartilhado entre os profissionais autorizados.':'A solicitação ficará disponível aos profissionais autorizados a abrir o Caixa.'}</p>{!canConfirm&&!busy&&<p role="alert">Situação alterada. Feche e consulte novamente.</p>}<div className="fc-dialog-actions"><button disabled={busy} onClick={()=>setDialog(null)}>Cancelar</button><button disabled={!canConfirm||busy} className="fc-primary" onClick={()=>operate(dialog.action,dialog.revision)}>{dialog.action==='open'?'Confirmar abertura':'Enviar solicitação'}</button></div></CashDialog>}
  </section>
}
