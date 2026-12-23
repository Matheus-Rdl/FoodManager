/* ERP COMPANY — FOODMANAGER
 * @file src/features/cash/CashPreview.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Interactive cash preview / PT: Prévia interativa do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Interactive cash preview / Prévia interativa do Caixa
 */
import {useContext,useEffect,useReducer,useState} from 'react'
import {FiAlertTriangle,FiPlus,FiRefreshCw} from 'react-icons/fi'
import {DeviceAccess} from '../auth/services/session.js'
import {actorName,cartTotal,initialPreview,isLabSession,money,products,roles,scenarios,transition,viewFor} from './previewModel.js'
import {CashDialog,CashIndicator,Cart,ClosedCash,ShiftDetails} from './CashPresentation.jsx'
import './cash.css'

function Simulation() {
  const [state,dispatch]=useReducer(transition,undefined,initialPreview)
  const [role,setRole]=useState('owner'), [scenario,setScenario]=useState('closed'), [dialog,setDialog]=useState(null), [mode,setMode]=useState('salao'), [search,setSearch]=useState(''),[two,setTwo]=useState(false)
  const view=viewFor(state,role)
  const act=(type,fields={})=>dispatch({type,role,...fields})
  const changeRole=next=>{setDialog(null);setSearch('');setRole(next);setMode('salao')}
  const reset=()=>{act('reset');changeRole('owner');setScenario('closed');setTwo(false)}
  const rows=products.filter(p=>view.cart[p.id]).map(p=>({...p,quantity:view.cart[p.id]}))
  return <section className="fc" aria-label="Caixa — laboratório QA">
    <header className="fc-sticky"><div><p className="fc-eyebrow">VENDAS / PDV</p><h1>PDV</h1><small>Pastelaria fictícia · Unidade Matriz</small></div><CashIndicator label={view.indicator} detailAllowed={!!view.detail} expanded={dialog==='details'&&!!view.detail} onClick={()=>setDialog('details')}/></header>
    <aside className="fc-lab" aria-label="Controles de laboratório"><div className="fc-lab-heading"><strong>Laboratório QA — Caixa</strong><span>Simulação · sem venda, cobrança ou impressão real</span></div>
      <div className="fc-controls"><label>Perfil simulado<select value={role} onChange={e=>changeRole(e.target.value)}>{Object.entries(roles).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label>Cenário<select value={scenario} onChange={e=>{setDialog(null);setScenario(e.target.value);act('scenario',{id:e.target.value})}}>{Object.entries(scenarios).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <button onClick={reset}><FiRefreshCw aria-hidden="true"/> Reiniciar prévia</button></div>
      <p>Operador fictício: <strong>{actorName(role)}</strong> · {state.clock}</p>
      <label className="fc-check"><input type="checkbox" checked={two} onChange={e=>setTwo(e.target.checked)}/> Simular dois dispositivos</label>
      {two&&<div className="fc-devices" aria-label="Dispositivos simulados">{['owner','reception'].map(id=><div key={id}><strong>{id==='owner'?'Computador':'Tablet'}</strong><span>{actorName(id)}</span><span>{viewFor(state,id).indicator}</span><small>Mesmo estado em memória</small><button onClick={()=>changeRole(id)}>Usar {id==='owner'?'computador':'tablet'}</button></div>)}</div>}
    </aside>
    {state.previousPending&&!view.expired&&!state.offline&&<p className="fc-notice" role="status"><FiAlertTriangle aria-hidden="true"/> Expediente anterior encerrado, aguardando aprovação. Novo expediente permitido.</p>}
    {state.notice&&!view.expired&&!state.offline&&<p className="fc-info" role="status">{state.notice}</p>}
    {view.expired?<section className="fc-card fc-closed" role="status"><h2>Sessão expirada</h2><p>Entre novamente. O Caixa compartilhado permanece ativo para outros profissionais.</p><button onClick={()=>{act('reauth');setScenario('normal')}}>Simular nova autenticação</button></section>:state.offline?<section className="fc-card fc-closed" role="status"><h2>Conexão interrompida</h2><p>Operações bloqueadas. O pedido atual permanece em memória enquanto a sessão estiver disponível.</p><button onClick={()=>{act('reconnect');setScenario('normal')}}>Simular reconexão</button></section>:state.status==='closed'?<ClosedCash view={view} onOpen={()=>setDialog('open')} onRequest={()=>setDialog('request')}/>:state.status==='checking'?<p role="status" className="fc-notice">Caixa em conferência. Novas vendas bloqueadas em todos os dispositivos simulados.</p>:null}
    {state.status!=='closed'&&!view.expired&&<>
      <div className="fc-modes" aria-label="Modalidade ilustrativa">{[['salao','Salão'],['delivery','Delivery']].map(([id,label])=><button key={id} type="button" aria-pressed={mode===id||id==='salao'&&mode==='viagem'} disabled={view.blocked||(id==='delivery'&&!view.delivery)} onClick={()=>setMode(id)}>{label}</button>)}{mode!=='delivery'&&<label className="fc-check"><input type="checkbox" checked={mode==='viagem'} disabled={view.blocked} onChange={e=>setMode(e.target.checked?'viagem':'salao')}/> Para viagem</label>}</div>
      <div className="fc-columns"><section className="fc-card" aria-label="Produtos ilustrativos"><h2>Produtos</h2><small>Representação do futuro PDV</small><label>Pesquisar produto<input value={search} disabled={view.blocked} onChange={e=>setSearch(e.target.value)} placeholder="Nome do produto"/></label><div className="fc-products">{products.filter(p=>p.name.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR'))).map(p=><button key={p.id} type="button" disabled={view.blocked} aria-label={'Adicionar '+p.name} onClick={()=>act('add',{id:p.id})}><strong>{p.name}</strong><span>{money(p.cents)} <FiPlus aria-hidden="true"/></span></button>)}</div></section><Cart rows={rows} total={cartTotal(view.cart)} blocked={view.blocked} onRemove={id=>act('remove',{id})}/></div>
    </>}
    {dialog==='details'&&view.detail&&<ShiftDetails view={view} onClose={()=>setDialog(null)}/>}
    {((dialog==='open'&&view.open)||(dialog==='request'&&view.request))&&<CashDialog title={dialog==='open'?'Abrir Caixa':'Solicitar abertura do Caixa'} onClose={()=>setDialog(null)}><dl className="fc-data"><div><dt>Unidade</dt><dd>Matriz</dd></div><div><dt>Data e horário simulados</dt><dd>{state.clock}</dd></div><div><dt>Responsável</dt><dd>{actorName(role)}</dd></div></dl><p>{dialog==='open'?'O expediente será compartilhado entre todos os profissionais autorizados.':'A solicitação ficará disponível aos profissionais autorizados a abrir o Caixa.'}</p><div className="fc-dialog-actions"><button onClick={()=>setDialog(null)}>Cancelar</button><button className="fc-primary" onClick={()=>{act(dialog);setDialog(null)}}>{dialog==='open'?'Confirmar abertura':'Enviar solicitação'}</button></div></CashDialog>}
  </section>
}

export default function CashPreview() {
  const {api}=useContext(DeviceAccess)??{}
  const [access,setAccess]=useState('checking')
  useEffect(()=>{
    let active=true
    // EN: Use the existing session endpoint, never a simulated identity. PT: Usar sessão existente, nunca identidade simulada.
    if(import.meta.env.MODE==='qa-cash'&&window.location.hostname==='127.0.0.1'&&api) {
      api.read().then(result=>{if(active)setAccess(isLabSession(result)?'allowed':'denied')},()=>{if(active)setAccess('denied')})
    }
    return()=>{active=false}
  },[api])
  if(import.meta.env.MODE!=='qa-cash'||window.location.hostname!=='127.0.0.1'||!api||access==='denied')return <section role="alert">Prévia exclusiva do laboratório autenticado.</section>
  if(access!=='allowed')return <p role="status">Verificando ambiente de laboratório…</p>
  return <Simulation/>
}
