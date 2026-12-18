/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/components/PaymentPanel.jsx
 * @module Catalogs
 * @layer UI
 * @description EN: Payment methods and terminals / PT: Meios de pagamento e maquininhas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 */

import { useState, useEffect, useRef } from 'react'
import { FiCreditCard, FiDollarSign, FiSmartphone, FiPlus, FiEdit2, FiClock } from 'react-icons/fi'
import { methods, channels, accepted, uses, describe, compatibleChannels, paymentDraft, paymentRows, requestCatalog } from '../services/payments.js'
import { normalized } from '../services/catalogs.js'
import './payments.css'

const events = { created:'Cadastro', edited:'Edição', enabled:'Reativação', disabled:'Inativação' }
const problem = status => [401,403].includes(status) ? 'Sessão ou autorização indisponível. Confira seu acesso.' :
  status === 422 ? 'Confira os campos, o código e as opções selecionadas.' :
  status === 409 ? 'Código ou nome já usado, ou outra alteração foi salva. Confira o cadastro. Se necessário, copie as alterações e atualize a lista.' :
  'Falha de comunicação. Atualize a lista antes de tentar novamente.'

function Details({ row }) {
  return row.method ? <p>{methods[row.method]} · Ordem {row.position} · {describe(row.channels,channels)}</p> :
    <p>{row.operator} · {describe(row.accepted,accepted)} · {describe(row.uses,uses)}</p>
}
function History({ kind, id }) {
  const [rows,setRows] = useState(null)
  useEffect(()=>{
    const controller = new AbortController()
    requestCatalog(kind+'/history',{id},AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]))
      .then(setRows).catch(()=>{ if (!controller.signal.aborted) setRows(false) })
    return ()=>controller.abort()
  },[kind,id])
  if (!rows) return <p>{rows === null ? 'Consultando…' : 'Histórico indisponível.'}</p>
  return <div className="pay-history"><small>Últimas 20 alterações deste cadastro</small>
    {rows.map(({record:r,at,actor,action,revision})=><div key={revision}>
      <b>{events[action]} · {new Date(at).toLocaleString('pt-BR')}</b>
      <p>{r.code && r.code+' · '}{r.name} · {r.active?'Ativo':'Inativo'}</p><Details row={r}/>
      {r.code && <p>Modelo {r.model || '—'} · Série {r.serial || '—'} · Observações {r.notes || '—'}</p>}
      <small>Responsável · {actor}</small>
    </div>)}</div>
}

function Form({ kind, item, data, close, saved }) {
  const ref = useRef(null)
  const terminal = kind==='terminals'
  const existing = !!item.id
  const start = paymentDraft(existing ? item : null,item.method)
  const [draft,setDraft] = useState(start)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  const dirty = JSON.stringify(start)!==JSON.stringify(draft)
  const update = (key,value) => { setDraft({...draft,[key]:value}); setError('') }
  const duplicated = data.entries.some(row=>row.id!==item.id && (terminal ?
    row.code === draft.code.trim().toUpperCase() : normalized(row.name)===normalized(draft.name)))
  const valid = draft.name.trim() && (terminal ? draft.code.trim() && draft.operator.trim() &&
    draft.accepted.length && draft.uses.length : draft.channels.length)
  useEffect(()=>{
    const modal=ref.current
    modal.showModal()
    return ()=>modal.close()
  },[])
  useEffect(()=>{
    if (!dirty) return
    const warn=e=>{ e.preventDefault(); e.returnValue=true }
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty])
  function cancel() {
    if (!busy && (!dirty || window.confirm('Descartar as alterações?'))) close()
  }
  async function submit(event) {
    event.preventDefault()
    if (!valid || duplicated || busy) return
    if (item.active && !draft.active && !window.confirm('Inativar este cadastro e preservar o histórico?')) return
    setBusy(true)
    try {
      const value = terminal ? draft : {...draft,position:Number(draft.position)}
      const result = await requestCatalog(kind,{ value,id:item.id ?? null,revision:data.revision })
      saved(result,draft.name.trim())
    } catch (e) { setError(problem(e.status)) }
    finally { setBusy(false) }
  }
  const field = (key,label,required=false,limit=80) => <label>{label}{required?' *':''}
    <input type="text" required={required} maxLength={limit} value={draft[key]}
      {...(key==='code'?{pattern:'[a-zA-Z0-9][a-zA-Z0-9._\\-]{0,31}',placeholder:'MQ-01'}:{})}
      onChange={e=>update(key,e.target.value)}/></label>
  const options = (key,title,map) => <fieldset><legend>{title} *</legend>
    {Object.entries(map).map(([id,label])=><label className="pref-toggle" key={id}>
      <input type="checkbox" checked={draft[key].includes(id)} onChange={e=>update(key,e.target.checked ?
        [...draft[key],id] : draft[key].filter(v=>v!==id))}/>{label}</label>)}
    {!draft[key].length && <small role="alert">Selecione ao menos uma opção.</small>}</fieldset>
  return <dialog ref={ref} className="cat-modal" aria-labelledby="pay-title" onCancel={e=>{e.preventDefault();cancel()}}>
    <form className="pref-card" onSubmit={submit}>
      <div><small>Configurações da unidade</small><h2 id="pay-title">{terminal ?
        (existing?'Editar maquininha':'Nova maquininha') : 'Configurar · '+methods[item.method]}</h2></div>
      <fieldset className="cat-fields" disabled={busy}>
        {terminal ? <>
          {field('code','Código físico',true,32)}
          <small>Use letras, números, ponto, hífen ou sublinhado. Códigos anteriores ficam reservados.</small>
          {field('name','Apelido',true)}{field('operator','Operadora',true)}
          {options('accepted','Meios aceitos',accepted)}{options('uses','Uso permitido',uses)}
          {field('model','Modelo')}{field('serial','Número de série')}{field('notes','Observações',false,300)}
          <small>Não informe senhas nem dados de cartões.</small>
        </> : <>
          {field('name','Nome visível',true)}
          <label>Ordem dos botões *<input type="number" min="1" max="9999" required value={draft.position}
            onChange={e=>update('position',e.target.value)}/></label>
          <small>Menores números aparecem primeiro. Em empate, a ordem é Dinheiro, Pix, Crédito e Débito.</small>
          {options('channels','Disponibilidade',channels)}
        </>}
        {existing && <label className="pref-toggle"><input type="checkbox" checked={draft.active}
          disabled={item.active && !data.disable} onChange={e=>update('active',e.target.checked)}/>
          {terminal?'Maquininha ativa':'Meio ativo'}</label>}
      </fieldset>
      {duplicated && <p role="alert">{terminal?'Código já utilizado nesta unidade.':'Nome já utilizado nesta unidade.'}</p>}
      {error && <p role="alert">{error}</p>}
      <div className="pref-actions"><button type="button" disabled={busy} onClick={cancel}>Cancelar</button>
        <button type="submit" disabled={busy || !valid || duplicated || (existing && !dirty)}>{busy?'Salvando…':'Salvar'}</button></div>
    </form>
  </dialog>
}

export default function PaymentPanel({kind}) {
  const terminal = kind==='terminals'
  const [data,setData] = useState(null)
  const [form,setForm] = useState(null)
  const [history,setHistory] = useState(null)
  const [notice,setNotice] = useState('')
  const [search,setSearch] = useState('')
  const [place,setPlace] = useState('')
  const [version,setVersion] = useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    requestCatalog(kind,null,AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]))
      .then(setData).catch(e=>{ if (!controller.signal.aborted) {setData(false); setNotice(problem(e.status))} })
    return ()=>controller.abort()
  },[kind,version])
  function reload() { setData(null); setNotice(''); setHistory(null); setVersion(version+1) }
  function saved(result,name) { setForm(null); setData(result); setHistory(null); setNotice(name+' · Cadastro salvo.') }
  if (!data) return <section className="pref-card">{data===null?'Carregando…':
    <><p role="alert">{notice}</p><button onClick={reload}>Tentar novamente</button></>}</section>
  const rows = terminal ? data.entries.filter(r=>(!place || r.uses.includes(place)) && normalized([r.code,r.name,r.operator].join(' ')).includes(normalized(search)))
    .sort((a,b)=>a.code.localeCompare(b.code,'pt-BR',{numeric:true})) : paymentRows(data.entries)
  const uncovered = data.available?.filter(e=>!e.methods.length).map(e=>e.channel) ?? []
  return <section className="pref-card cat-list">
    <div className="pref-header"><div><h2>{terminal?'Maquininhas':'Meios de pagamento'}</h2>
      <p>{terminal?'Identifique cada equipamento pelo código físico.':'Defina a ordem e os canais de atendimento de cada meio.'}</p></div>
      {terminal && data.create && <button className="cat-add" onClick={()=>setForm({})}><FiPlus/>Nova maquininha</button>}</div>
    <div className="cat-filters">{terminal && <label>Pesquisar<input type="search" value={search}
      placeholder="Código, apelido ou operadora" onChange={e=>setSearch(e.target.value)}/></label>}
      {terminal && <label>Uso permitido<select value={place} onChange={e=>setPlace(e.target.value)}>
        <option value="">Todos</option><option value="counter">Balcão</option><option value="delivery">Delivery</option>
      </select></label>}
      <small>Ativos · {data.entries.filter(r=>r.active).length} de {data.entries.length}</small>
      <button onClick={reload}>Atualizar</button></div>
    {!terminal && !!uncovered.length && <small className="pref-amber">Sem meio ativo em {describe(uncovered,channels)}.</small>}
    {notice && <p role="status">{notice}</p>}
    {!rows.length && <p>{(search || place)?'Nenhum resultado para essa pesquisa.':'Nenhuma maquininha cadastrada nesta unidade.'}</p>}
    {rows.map(row=>{
      const compatible = terminal && data.available ? compatibleChannels(row,data.available) : []
      const Icon=terminal?FiSmartphone:row.method==='cash'?FiDollarSign:FiCreditCard
      return <div key={row.id || row.method} className="pay-line">
        <div className="cat-item"><Icon className="pay-symbol"/><div><strong>{terminal && row.code+' · '}{row.name}</strong>
          {row.id && <Details row={row}/>}
          {terminal && data.available && row.active && <small className={compatible.length?'':'pref-amber'}>
            {compatible.length?'Canais compatíveis · '+describe(compatible,channels):'Sem meio ativo compatível nesta unidade.'}
          </small>}</div>
          <span className={'pay-state'+(row.active?' enabled':'')}>{!row.id?'Não configurado':row.active?'Ativo':'Inativo'}</span>
          {row.id && data.history && <button aria-label={'Histórico de '+row.name} aria-expanded={history===row.id}
            onClick={()=>setHistory(history===row.id?null:row.id)}><FiClock/>Histórico</button>}
          {(row.id?data.edit:data.create) && <button aria-label={(row.id?'Editar ':'Configurar ')+row.name}
            onClick={()=>setForm(row)}><FiEdit2/>{row.id?'Editar':'Configurar'}</button>}
        </div>
        {history===row.id && <History kind={kind} id={row.id}/>}
      </div>
    })}
    {form && <Form {...{kind,data,saved}} item={form} close={()=>setForm(null)}/>}
  </section>
}
