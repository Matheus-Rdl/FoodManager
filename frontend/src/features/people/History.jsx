/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/History.jsx
 * @module People
 * @layer UI
 * @description EN: Read-only individual history / PT: Histórico individual somente leitura
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 */
import { useEffect,useRef,useState } from 'react'
import { request,message,code } from './model.js'
import { emptyHistoryFilters,historyPayload,eventLabels,eventTitle,snapshotFields,timeText,dateText } from './historyModel.js'

// EN: Render only approved text in a separate print document, never raw HTML.
// PT: Renderizar apenas texto autorizado em documento de impressão separado, nunca HTML bruto.
function printHistory(win,data,filters){
  const doc=win.document
  doc.title='Histórico individual'
  const add=(parent,tag,value)=>{const el=doc.createElement(tag);el.textContent=value;parent.append(el);return el}
  const style=doc.createElement('style');style.textContent='body{font:14px Arial,sans-serif;color:#182d28;padding:24px}article{border-top:1px solid #ccc;padding:12px 0;break-inside:avoid}h1{font-size:23px}h2{font-size:16px}p{margin:5px 0;overflow-wrap:anywhere}@media print{button{display:none}body{padding:0}}';doc.head.append(style)
  doc.body.replaceChildren()
  add(doc.body,'h1','FoodManager — Histórico individual')
  add(doc.body,'p',`${data.person.name} · Código ${code(data.person.code)}`)
  add(doc.body,'p',`Gerado em ${timeText(Date.now())} · ${data.rows.length} eventos dos filtros aplicados`)
  add(doc.body,'p',`Período: ${filters.from?dateText(filters.from):'Sem início'} a ${filters.to?dateText(filters.to):'Sem fim'} · Evento: ${filters.type==='all'?'Todos':eventLabels[filters.type]||({person:'Cadastro',bond:'Vínculo e funções',lifecycle:'Situação profissional',account:'Acesso ao sistema'})[filters.type]} · Operador: ${filters.actor||'Todos'}`)
  const print=add(doc.body,'button','Imprimir / Salvar como PDF');print.onclick=()=>win.print()
  for(const row of data.rows){const item=add(doc.body,'article','');add(item,'h2',eventTitle(row));add(item,'p',`${timeText(row.at)} · Operador: ${row.operator||'Não identificado'}`);if(row.effectiveDate)add(item,'p','Data da operação: '+dateText(row.effectiveDate));for(const [title,value] of [['Antes',row.before],['Depois',row.after]]){add(item,'strong',title);const fields=snapshotFields(value);if(!fields.length)add(item,'p','Não registrado / não aplicável.');for(const [k,v] of fields)add(item,'p',`${k}: ${v}`)}}
  win.focus();win.print()
}
function Snapshot({title,value}){const fields=snapshotFields(value);return <div><h4>{title}</h4>{fields.length?<dl>{fields.map(([label,v])=><div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}</dl>:<p>Não registrado / não aplicável.</p>}</div>}
export default function History({id}){
  const [draft,setDraft]=useState(emptyHistoryFilters)
  const [filters,setFilters]=useState(emptyHistoryFilters)
  const [cursor,setCursor]=useState(null)
  const [back,setBack]=useState([])
  const [data,setData]=useState(null)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [reload,setReload]=useState(0)
  const exportWindow=useRef(null)
  const exportController=useRef(null)
  useEffect(()=>()=>{exportController.current?.abort();if(exportWindow.current&&!exportWindow.current.closed)exportWindow.current.close()},[])
  useEffect(()=>{
    const controller=new AbortController()
    request('/history',historyPayload(id,filters,cursor),controller.signal).then(result=>{if(!controller.signal.aborted)setData(result)}).catch(e=>{if(!controller.signal.aborted)setError(message(e))})
    return ()=>controller.abort()
  },[id,filters,cursor,reload])
  const update=(key,value)=>setDraft(old=>({...old,[key]:value}))
  function apply(next){if(busy)return;try{historyPayload(id,next);setError('');setData(null);setCursor(null);setBack([]);setFilters({...next})}catch(e){setError(e.message)}}
  function page(next,stack){if(busy)return;setData(null);setError('');setCursor(next);setBack(stack)}
  async function exportPdf(){
    if(busy||!data)return
    const win=window.open('','_blank')
    if(!win){setError('Permita a abertura da janela de impressão e tente novamente.');return}
    win.opener=null;win.document.body.textContent='Consultando histórico autorizado…';exportWindow.current=win
    const controller=new AbortController();exportController.current=controller;setBusy(true);setError('')
    try{const report=await request('/history',historyPayload(id,filters,null,true),controller.signal);if(!controller.signal.aborted&&!win.closed){printHistory(win,report,filters);exportWindow.current=null}}
    catch(e){if(!win.closed)win.close();if(!controller.signal.aborted)setError(e.status===422?'O PDF aceita até 300 eventos. Restrinja o período ou o tipo de evento.':message(e))}
    finally{if(!controller.signal.aborted)setBusy(false)}
  }
  return <section className="p-card p-history">
    <div className="p-bar"><div><h2>Histórico individual</h2><p>Registros de cadastro, vínculo, situação profissional e acesso desta unidade.</p></div><button type="button" onClick={exportPdf} disabled={!data||busy}>Salvar PDF</button></div>
    <form className="p-filters" onSubmit={e=>{e.preventDefault();apply(draft)}}>
      <label>De<input type="date" value={draft.from} onChange={e=>update('from',e.target.value)}/></label>
      <label>Até<input type="date" value={draft.to} onChange={e=>update('to',e.target.value)}/></label>
      <label>Tipo de evento<select value={draft.type} onChange={e=>update('type',e.target.value)}><option value="all">Todos</option><option value="person">Cadastro</option><option value="bond">Vínculo e funções</option><option value="lifecycle">Situação profissional</option><option value="account">Acesso ao sistema</option><optgroup label="Eventos específicos">{Object.entries(eventLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</optgroup></select></label>
      <label>Operador (identificador)<input value={draft.actor} maxLength={80} onChange={e=>update('actor',e.target.value)}/></label>
      <button className="p-main" type="submit" disabled={busy}>Filtrar</button><button type="button" disabled={busy} onClick={()=>{const empty=emptyHistoryFilters();setDraft(empty);apply(empty)}}>Limpar</button>
    </form>
    <p className="p-history-note">Somente leitura. Valores anteriores de eventos antigos podem não ter sido registrados. Observações restritas e credenciais não são exibidas. O PDF usa a impressão do navegador, com os filtros aplicados.</p>
    {error&&<div role="alert">{error} <button type="button" onClick={()=>{setError('');setData(null);setReload(n=>n+1)}}>Consultar novamente</button></div>}
    {!data&&!error&&<p role="status">Consultando histórico…</p>}
    {data&&<><p>{data.rows.length} eventos nesta página · Página {back.length+1}</p>{!data.rows.length&&<p>Nenhum evento encontrado.</p>}
      <div className="p-history-list">{data.rows.map(row=><article key={row.source+':'+row.id}>
        <div className="p-bar"><strong>{eventTitle(row)}</strong><small>{timeText(row.at)}</small></div>
        <p>Operador: {row.operator||'Não identificado'} {row.actor&&<button type="button" disabled={busy} onClick={()=>{const next={...filters,actor:row.actor};setDraft(next);apply(next)}}>Filtrar operador</button>}</p>
        {row.effectiveDate&&<p>Data da operação: {dateText(row.effectiveDate)}</p>}
        <details><summary>Consultar antes e depois</summary><div className="p-history-comparison"><Snapshot title="Antes" value={row.before}/><Snapshot title="Depois" value={row.after}/></div></details>
      </article>)}</div><div className="p-flex"><button type="button" disabled={busy||!back.length} onClick={()=>page(back.at(-1),back.slice(0,-1))}>Anterior</button><button type="button" disabled={busy||!data.next} onClick={()=>page(data.next,[...back,cursor])}>Próxima</button></div></>}
  </section>
}
