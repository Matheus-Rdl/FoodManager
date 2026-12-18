/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/components/ParameterPanel.jsx
 * @module Parameters
 * @layer UI
 * @description EN: Parameter center / PT: Central de parâmetros
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
 */

import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FiClock, FiEdit2, FiRefreshCw, FiRotateCcw, FiX } from 'react-icons/fi'
import { profiles } from '../services/catalogs.js'
import { readParameters, readVersions, saveParameter, filterFunctions, failureMessage } from '../services/parameters.js'
import './catalogs.css'
import './parameters.css'

function History({ code, id }) {
  const [page,setPage] = useState(null)
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(true)
  const [cursor,setCursor] = useState({before:null})
  useEffect(()=>{
    const controller = new AbortController()
    readVersions(code,id,cursor.before,controller.signal).then(result=>{
      if (!controller.signal.aborted) setPage(old=>({
        versions:[...(old?.versions ?? []),...result.versions],nextBefore:result.nextBefore,
      }))
    }).catch(e=>{ if (!controller.signal.aborted) setError(failureMessage(e)) })
      .finally(()=>{ if (!controller.signal.aborted) setLoading(false) })
    return ()=>controller.abort()
  },[code,id,cursor])
  return <div className="param-history">
    <p>Versões da função, inclusive edições que mantiveram o perfil.</p>
    {page?.versions.map(v=><div key={v.revision}>
      <strong>{v.previous === null ? 'Cadastro' : profiles[v.previous]} → {profiles[v.value]}</strong>
      <small>{new Date(v.at).toLocaleString('pt-BR')} · Revisão {v.revision}</small>
      <small>Operador {v.actor}</small>
    </div>)}
    {page?.versions.length===0 && <p>Sem versões registradas.</p>}
    {loading && <p role="status">Consultando histórico…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && (error || page?.nextBefore) && <button type="button" onClick={()=>{
      setError(''); setLoading(true); setCursor({before:page?.nextBefore ?? null})
    }}>{error?'Tentar novamente':'Ver versões anteriores'}</button>}
  </div>
}

function ParameterDialog({data,row,historyOnly,guardRef,close,refresh,saved}) {
  const dialog = useRef(null)
  const [value,setValue] = useState(row.value)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState(null)
  const [showHistory,toggle] = useState(historyOnly)
  const dirty = value !== row.value
  const definition = data.definition
  const locked = error && error.status !== 422
  useEffect(()=>{
    const node = dialog.current
    node.showModal()
    return ()=>node.close()
  },[])
  useEffect(()=>{
    // EN: One router blocker. PT: Compartilhar o bloqueio de saída com a tela de configurações.
    guardRef.current = ()=> !busy && (!dirty || window.confirm('Descartar a alteração do perfil sugerido?'))
    function warn(event) { event.preventDefault(); event.returnValue = true }
    if (dirty || busy) window.addEventListener('beforeunload',warn)
    return ()=>{ guardRef.current = null; window.removeEventListener('beforeunload',warn) }
  },[guardRef,busy,dirty])
  function cancel() { if (guardRef.current?.()) close() }
  async function submit(event) {
    event.preventDefault()
    if (busy || !dirty || locked || historyOnly || !row.active) return
    setBusy(true)
    try { saved(await saveParameter(data,row.id,value),row.name) }
    catch (e) { setBusy(false); setError(e) }
  }
  return <dialog ref={dialog} aria-labelledby="param-title" className="cat-modal"
    onCancel={e=>{e.preventDefault();cancel()}}>
    <form className="pref-card" onSubmit={submit}>
      <div className="pref-header"><div><small>{historyOnly?'Histórico':'Parâmetros da função'}</small>
        <h2 id="param-title">{row.name}</h2></div>
        <button type="button" disabled={busy} aria-label="Fechar" onClick={cancel}><FiX/></button></div>
      {!historyOnly && <>
        <label>{definition.label}<select value={value} disabled={busy || !!locked} onChange={e=>{
          setValue(e.target.value);setError(null)
        }}>{definition.options.map(code=><option key={code} value={code}>{profiles[code]}</option>)}</select></label>
        <p>{definition.description}</p>
        <div className="param-tools">
          <small>Padrão · {profiles[definition.defaultValue]}</small>
          <button type="button" disabled={busy || !!locked || value===definition.defaultValue}
            onClick={()=>{setValue(definition.defaultValue);setError(null)}}><FiRotateCcw/>Restaurar padrão</button>
        </div>
        {data.history && <button type="button" aria-expanded={showHistory} onClick={()=>toggle(!showHistory)}>
          <FiClock/>{showHistory?'Ocultar histórico':'Ver histórico'}</button>}
      </>}
      {showHistory && <History code={definition.key} id={row.id}/>}
      {error && <div role="alert">{failureMessage(error)}
        {locked && <button type="button" onClick={refresh}>Descartar e atualizar</button>}</div>}
      {!historyOnly && <div className="pref-actions">
        <button type="button" disabled={busy} onClick={cancel}>Cancelar</button>
        <button type="submit" disabled={busy || !dirty || !!locked}>{busy?'Salvando…':'Salvar'}</button>
      </div>}
    </form>
  </dialog>
}

export default function ParameterPanel({guardRef}) {
  const [params,setParams] = useSearchParams()
  const selected = params.get('funcao')
  const [data,setData] = useState(null)
  const [error,setError] = useState('')
  const [attempt,retry] = useState(0)
  const [query,setQuery] = useState('')
  const [status,setStatus] = useState('active')
  const [notice,setNotice] = useState('')
  const [modal,setModal] = useState(null)
  useEffect(()=>{
    const controller = new AbortController()
    readParameters(controller.signal).then(result=>{
      if (!controller.signal.aborted) setData(result)
    }).catch(e=>{ if (!controller.signal.aborted) setError(failureMessage(e)) })
    return ()=>controller.abort()
  },[attempt])
  function refresh() {
    setData(null);setModal(null);setError('');setNotice('');retry(n=>n+1)
  }
  if (error) return <div className="pref-card" role="alert">{error}<button onClick={refresh}>Tentar novamente</button></div>
  if (!data) return <p role="status">Carregando parâmetros…</p>
  const selectedRow = data.items.find(row=>row.id===selected)
  const rows = selected ? (selectedRow?[selectedRow]:[]) : filterFunctions(data.items,query,status)
  return <section className="pref-card param-center">
    <div className="pref-header"><div><small>Pessoas e equipe</small><h2>Parâmetros por função</h2>
      <p>O perfil sugerido orienta a criação da conta. A sugestão não concede acesso.</p></div>
      <button onClick={refresh}><FiRefreshCw/>Atualizar</button>
    </div>
    {selected ? <div className="param-tools"><button onClick={()=>setParams({}, {replace:true})}>Todas as funções</button>
      <Link to="/configuracoes/funcoes">Voltar para funções e cargos</Link></div> :
      <div className="cat-filters">
        <label>Pesquisar<input type="search" placeholder="Função ou perfil" value={query} onChange={e=>setQuery(e.target.value)}/></label>
        <label>Situação<select value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="active">Ativas</option><option value="inactive">Inativas</option><option value="all">Todas</option>
        </select></label>
      </div>}
    {notice && <p role="status">{notice}</p>}
    {!rows.length && <div><p>{selected?'Função indisponível nesta unidade.':data.items.length?
      'Nenhuma função corresponde aos filtros.':'Cadastre uma função para configurar o perfil sugerido.'}</p>
      {!selected && !data.items.length && <Link to="/configuracoes/funcoes">Ir para funções e cargos</Link>}</div>}
    {!!rows.length && <div>
      <div className="param-row param-head"><span>Função</span><span>{data.definition.label}</span><span>Ações</span></div>
      {rows.map(row=><div className="param-row" key={row.id}>
        <div><strong>{row.name}</strong>{!row.active && <small>Inativa · Somente leitura</small>}</div>
        <div><span className="param-mobile">{data.definition.label} · </span>{profiles[row.value]}
          <small className={'param-origin '+row.origin}>{row.origin==='default'?'Padrão':'Por função'}</small></div>
        <div className="param-tools">
          {data.history && <button aria-label={'Histórico de '+row.name} title="Histórico" onClick={()=>setModal({row,historyOnly:true})}><FiClock/></button>}
          {row.active && <button aria-label={'Editar '+row.name} onClick={()=>setModal({row,historyOnly:false})}><FiEdit2/>Editar</button>}
        </div>
      </div>)}
    </div>}
    {modal && <ParameterDialog {...modal} guardRef={guardRef} data={data} close={()=>setModal(null)}
      refresh={refresh} saved={(result,name)=>{setData(result);setNotice('Perfil sugerido salvo para '+name+'.');setModal(null)}}/>}
  </section>
}
