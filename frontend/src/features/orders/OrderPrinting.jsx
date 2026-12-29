/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/OrderPrinting.jsx
 * @module Orders
 * @layer UI
 * @description EN: Compact manual print dialog / PT: Diálogo compacto de impressão manual
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope Synthetic current shift; simulation only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FIX | Stable print history during refresh / Histórico de impressão estável durante consulta
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | FEAT | Manual print dialogue / Diálogo de impressão manual
 */
import {useEffect,useRef,useState} from 'react'
import {createOrdersApi,printingChoices} from './ordersApi.js'
import {numberLabel} from './ordersView.js'
const labels={original:'Pedido original',change:'Alteração',cancel:'Cancelamento'},vias={kitchen:'Via de produção',customer:'Via do cliente'}
const states={pendingIntegration:'Aguardando integração',pending:'Na fila',reserved:'Reservada',sending:'Enviando',accepted:'Aceita pelo transporte',failed:'Falha confirmada',uncertain:'Resultado incerto',cancelled:'Tarefa cancelada',notRequested:'Não solicitada',confirmedFound:'Via localizada pelo operador'}
const key=e=>JSON.stringify([e.event,e.eventRevision])
const date=n=>new Date(n).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})
export default function OrderPrinting({order,blocked,mutationBlocked=blocked,onClose}){
  const ref=useRef(null),[api]=useState(()=>createOrdersApi()),flight=useRef(false),alive=useRef(false),read=useRef(null),write=useRef(null),pendingRef=useRef(null)
  const [recovery,setRecovery]=useState(null),[decision,setDecision]=useState(''),[observation,setObservation]=useState('');
  const [data,setData]=useState(null),[selection,setSelection]=useState(''),[selected,setSelected]=useState([]),[reason,setReason]=useState(''),[pending,setPending]=useState(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[failed,setFailed]=useState(false),[refresh,setRefresh]=useState(0)
  useEffect(()=>{const d=ref.current;d.showModal();alive.current=true;return()=>{alive.current=false;read.current?.abort();write.current?.abort();if(d.open)d.close()}},[])
  useEffect(()=>{
    let active=true;let timer;const load=async()=>{if(!active||flight.current||blocked||navigator.onLine===false)return;const controller=new AbortController();read.current=controller;flight.current=true;try{const result=await api.printing(order.id,controller.signal);if(active){setData(result);setFailed(false);if(pendingRef.current&&result.manual.some(r=>r.operationId===pendingRef.current.operationId)){pendingRef.current=null;setPending(null);setSelected([]);setReason('');setRecovery(null);setDecision('');setObservation('');setNotice('Solicitação localizada no histórico. Nenhum reenvio realizado.')}}}catch{if(active){setData(null);setFailed(true)}}finally{flight.current=false;if(read.current===controller)read.current=null}};
    const first=setTimeout(()=>void load(),0);timer=setInterval(()=>{if(document.visibilityState==='visible')void load()},2500);
    return()=>{active=false;clearTimeout(first);clearInterval(timer);read.current?.abort()}
  },[api,order.id,blocked,refresh])
  const current=!blocked&&data?.orderRevision===order.revision,choices=data?printingChoices(data):[],chosen=selection?choices.find(e=>key(e)===selection):choices[0],available=chosen?.vias.filter(v=>v.enabled).map(v=>v.via)??[]
  const valid=current&&!mutationBlocked&&!recovery&&!busy&&!pending&&data.canRequest&&selected.length>0&&selected.every(v=>available.includes(v))&&reason.trim().length>0&&reason.trim().length<=250&&!/\p{Cc}/u.test(reason.trim())
  const submit=async()=>{
    if(!valid||!chosen||navigator.onLine===false)return
    if(flight.current){setNotice('Aguarde a consulta em andamento antes de solicitar a via.');return}
    const request={operationId:crypto.randomUUID(),expectedRevision:data.orderRevision,event:chosen.event,eventRevision:chosen.eventRevision,vias:[...selected],reason:reason.trim()}
    flight.current=true;setBusy(true);pendingRef.current=request;setPending(request);setNotice('');const controller=new AbortController();write.current=controller;
    try{await api.print(order.id,request,controller.signal);if(alive.current){pendingRef.current=null;setPending(null);setData(null);setSelected([]);setReason('');setNotice('Solicitação registrada. Acompanhe o estado no histórico.')}}catch{if(alive.current){setNotice('Solicitação não confirmada. Consulte o histórico antes de qualquer nova impressão.');setData(null)}}finally{flight.current=false;write.current=null;if(alive.current){setBusy(false);setRefresh(x=>x+1)}}
  }
  const target=recovery&&chosen?.vias.find(v=>v.via===recovery.via&&v.targetOperationId===recovery.targetOperationId&&v.state===recovery.state&&v.recoverable&&key(chosen)===recovery.eventKey);
  const recoveryValid=current&&!mutationBlocked&&target&&!busy&&!pending&&!!decision&&observation.trim().length>0&&observation.trim().length<=250&&!/\p{Cc}/u.test(observation.trim());
  const submitRecovery=async()=>{
    if(!recoveryValid||!chosen||navigator.onLine===false)return;
    if(flight.current){setNotice('Aguarde a consulta em andamento.');return;}
    const request={operationId:crypto.randomUUID(),expectedRevision:data.orderRevision,event:chosen.event,eventRevision:chosen.eventRevision,via:target.via,targetOperationId:target.targetOperationId,expectedState:target.state,decision,reason:observation.trim()};
    flight.current=true;setBusy(true);pendingRef.current=request;setPending(request);setNotice('');const controller=new AbortController();write.current=controller;
    try{await api.recoverPrint(order.id,request,controller.signal);if(alive.current){pendingRef.current=null;setPending(null);setData(null);setRecovery(null);setDecision('');setObservation('');setSelected([]);setNotice(decision==='missing'?'Recuperação registrada. Consulte o histórico e vincule uma nova sessão do agente se bloqueado.':'Conferência registrada. Nenhuma nova impressão solicitada.')}}catch{if(alive.current){setNotice('Conferência não confirmada. Consulte o histórico antes de nova intervenção.');setData(null)}}finally{flight.current=false;write.current=null;if(alive.current){setBusy(false);setRefresh(x=>x+1)}}
  };
  const close=()=>{if(!busy)onClose()}
  return <dialog className="fm-order-print-dialog" ref={ref} aria-label={'Reimpressão — Pedido '+numberLabel(order.number)} onCancel={e=>{e.preventDefault();e.stopPropagation();close()}} onClick={e=>e.stopPropagation()}>
    <header><h2>Reimpressão — Pedido {numberLabel(order.number)}</h2><button type="button" aria-label="Fechar reimpressão" disabled={busy} onClick={close}>×</button></header>
    <section className="fm-order-print-body">
      <p className="fm-order-print-caption">Vias manuais: despacho apenas no laboratório integrado simulado. Aceite pelo transporte não confirma saída em papel.</p>
      {notice&&<p role="status">{notice}</p>}
      {(!current||failed)&&<p role="status">{blocked?'Pedido indisponível.':failed?'Consulta não confirmada.':'Consultando situação atual do pedido…'}</p>}
      {pending&&<div role="alert">Existe uma solicitação sem confirmação. Nenhum reenvio automático será feito.<button type="button" disabled={busy||blocked} onClick={()=>setRefresh(n=>n+1)}>Consultar resultado</button></div>}
      {current&&<><label>Evento<select value={chosen?key(chosen):''} disabled={busy||!!pending} onChange={e=>{setSelection(e.target.value);setSelected([]);setRecovery(null);setDecision('');setObservation('')}}>{!chosen&&<option value="">{choices.length?'Selecione um evento':'Nenhum evento disponível'}</option>}{choices.map(e=><option key={key(e)} value={key(e)}>{labels[e.event]} · revisão {e.eventRevision}</option>)}</select></label>
      {chosen?.vias.map(v=><label className="fm-order-print-via" key={v.via}><input type="checkbox" checked={selected.includes(v.via)} disabled={!v.enabled||busy||!!pending} onChange={e=>{setSelection(key(chosen));setSelected(old=>e.target.checked?[...old,v.via]:old.filter(x=>x!==v.via))}}/><span>{vias[v.via]}<small>{states[v.state]}</small></span></label>)}
      {chosen&&chosen.eventRevision<order.revision&&<p className="fm-order-print-caption">Via de uma revisão anterior. Confira o evento escolhido; não produzir novamente sem conferência.</p>}
      {chosen?.vias.some(v=>['failed','uncertain','cancelled'].includes(v.state))&&<p role="status">Via bloqueada. Confira a tentativa anterior antes de nova impressão.</p>}
      {chosen?.vias.filter(v=>v.recoverable).map(v=><button key={'recover'+v.via} type="button" disabled={busy||!!pending} onClick={()=>{setRecovery({via:v.via,targetOperationId:v.targetOperationId,state:v.state,eventKey:key(chosen)});setDecision('');setObservation('');setSelected([])}}>Recuperar — {vias[v.via]}</button>)}
      {recovery&&<section aria-label="Conferência de impressão"><strong>Conferência — {vias[recovery.via]}</strong><p className="fm-order-print-caption">Confira a tentativa anterior. Se não for possível confirmar, mantenha o bloqueio.</p>
        {!target&&<p role="status">A tentativa não está mais disponível para esta conferência. Consulte o histórico.</p>}
        <fieldset disabled={busy||!!pending||!target}><legend>Resultado da conferência</legend>{[['found','Localizei a via impressa'],['missing','Confirmei que a via não saiu'],['unknown','Não consegui confirmar']].map(([value,label])=><label className="fm-order-print-via" key={value}><input type="radio" name="recovery-decision" value={value} checked={decision===value} onChange={()=>setDecision(value)}/><span>{label}</span></label>)}<label>Observação obrigatória<input type="text" value={observation} onChange={e=>setObservation(e.target.value)} maxLength={250}/></label></fieldset>
        <button type="button" className="pdv-primary" disabled={!recoveryValid} onClick={()=>void submitRecovery()}>{decision==='missing'?'Solicitar recuperação':'Registrar conferência'}</button><button type="button" disabled={busy||!!pending} onClick={()=>{setRecovery(null);setDecision('');setObservation('')}}>Cancelar conferência</button>
      </section>}
      {data.canRequest&&!recovery&&<><label>Motivo da reimpressão<input type="text" value={reason} onChange={e=>setReason(e.target.value)} disabled={busy||!!pending} maxLength={250}/></label><button className="pdv-primary" type="button" disabled={!valid} onClick={()=>void submit()}>Solicitar impressão</button></>}
      </>}
      {/* EN: Keep native disclosure mounted across refresh; never display stale rows. PT: Manter expansão nativa durante consulta, sem exibir registros desatualizados. */}
      <details><summary>Histórico de impressões{current?` (${data.automatic.length+data.manual.reduce((n,r)=>n+r.items.length,0)})`:''}</summary>
        {current?<>
        {data.automatic.map((j,i)=><div className="fm-order-print-history" key={'auto'+i}><strong>{labels[j.event]} · {vias[j.via]}</strong><small>{states[j.state]} · {date(j.createdAt)}{j.resolution&&' · Conferida: '+(j.resolution==='found'?'via localizada':'via ausente')}</small></div>)}
        {data.manual.map(r=>r.items.map(i=><div className="fm-order-print-history" key={r.operationId+i.via}><strong>{i.kind==='conference'?'Conferência':i.kind==='recovery'?'Recuperação':i.kind==='reprint'?'Reimpressão':'Primeira via manual'} · {labels[r.event]} · {vias[i.via]}</strong><small>{states[i.state]} · {date(r.at)}{i.resolution&&' · Conferida: '+(i.resolution==='found'?'via localizada':'via ausente')}</small>{r.decision&&<small>Conferência: {({found:'Via localizada',missing:'Via ausente',unknown:'Não confirmada'})[r.decision]}</small>}<small>Responsável: {r.actor}</small>{r.reason&&<small>Motivo: {r.reason}</small>}</div>))}
        </>:<p className="fm-order-print-caption">Histórico indisponível até a próxima consulta confirmada.</p>}
      </details>
      <button type="button" disabled={busy} onClick={close}>Voltar ao pedido</button>
    </section>
  </dialog>
}
