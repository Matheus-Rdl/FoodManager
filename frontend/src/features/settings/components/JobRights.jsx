/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/components/JobRights.jsx
 * @module Catalogs
 * @layer UI
 * @description EN: Job permission sets / PT: Conjuntos de permissões por função
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 */

import { useEffect, useState } from 'react'
import { groupsFor, jobRequest, selectActions, summary } from '../services/jobRights.js'
import './jobRights.css'

const list = items=>items.join(', ') || 'Nenhum'
const labels = (choices,keys)=>keys.map(key=>choices.find(c=>c.key===key)?.label ?? key).join(', ')

export function JobRights({choices,initial,value,onChange,disabled}) {
  const [query,setQuery]=useState('')
  const groups=groupsFor(choices,query)
  const diff=summary(choices,initial,value)
  const update=(targets,checked)=>onChange(selectActions(choices,value,targets,checked))
  return <div className="job-rights">
    <div className="job-info"><strong>Menus previstos · {list(diff.menus)}</strong>
      <p>As ações definem os menus. Salvar este conjunto ainda não altera as contas.</p></div>
    {disabled && <p>Para mudar permissões, salve a função ativa e abra a edição novamente.</p>}
    <label>Pesquisar permissão<input type="search" placeholder="Menu ou ação" value={query}
      onKeyDown={e=>{if(e.key==='Enter')e.preventDefault()}} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="job-line"><strong>{value.length} de {choices.length} selecionadas</strong>
      <button type="button" disabled={disabled || !choices.some(c=>c.editable && value.includes(c.key))}
        onClick={()=>update(choices.map(c=>c.key),false)}>Limpar seleção</button></div>
    {!groups.length && <p>Nenhuma permissão encontrada.</p>}
    {groups.map(([name,items])=>{
      const keys=items.filter(c=>c.editable).map(c=>c.key)
      const all=keys.every(key=>value.includes(key))
      return <details key={name} open className="job-group">
        <summary>{name} · {items.filter(c=>value.includes(c.key)).length}/{items.length}</summary>
        {keys.length>1 && <button type="button" disabled={disabled} onClick={()=>update(keys,!all)}>
          {all?'Desmarcar':'Selecionar'} {query?'visíveis':'grupo'}</button>}
        {items.map(c=><label key={c.key} className="pref-toggle">
          <input type="checkbox" disabled={!c.editable || disabled} checked={value.includes(c.key)}
            onChange={e=>update([c.key],e.target.checked)}/>{c.label}{!c.editable && ' · Restrita'}</label>)}
        {name==='Caixa' && <p>O total respeita a conferência cega. Esta ação sozinha não abre o Financeiro.</p>}
      </details>
    })}
    {!!(diff.added.length || diff.removed.length) && <div className="job-info"><strong>Resumo das alterações</strong>
      {!!diff.added.length && <p>Incluir · {list(diff.added)}</p>}
      {!!diff.removed.length && <p>Remover · {list(diff.removed)}</p>}</div>}
  </div>
}

const names={name:'nome',sector:'setor',position:'ordem',color:'cor',description:'descrição',active:'situação'}
const events={created:'Cadastro',edited:'Edição',disabled:'Inativação',enabled:'Reativação'}
export function JobHistory({id,choices}) {
  const [rows,setRows]=useState([])
  const [page,setPage]=useState({before:null})
  const [next,setNext]=useState(null)
  const [state,setState]=useState('loading')
  useEffect(()=>{
    const controller=new AbortController()
    jobRequest('history',{id,before:page.before},controller.signal).then(result=>{
      if (controller.signal.aborted) return
      setRows(old=>[...old,...result.versions]);setNext(result.next);setState('done')
    }).catch(()=>{if (!controller.signal.aborted) setState('error')})
    return ()=>controller.abort()
  },[id,page])
  return <div className="job-rights">
    {rows.map(v=><div className="job-group" key={v.revision}>
      <strong>{events[v.action]} · {v.name}</strong>
      <small>{new Date(v.at).toLocaleString('pt-BR')} · Revisão {v.revision}</small>
      <p>Operador · {v.actor}</p>
      {!!v.fields.length && <p>Campos · {v.fields.map(f=>names[f]).join(', ')}</p>}
      {!!v.added.length && <p>Incluídas · {labels(choices,v.added)}</p>}
      {!!v.removed.length && <p>Removidas · {labels(choices,v.removed)}</p>}
    </div>)}
    {state==='loading' && <p role="status">Consultando histórico…</p>}
    {state==='error' && <p role="alert">Falha ao consultar o histórico.</p>}
    {state==='done' && !rows.length && <p>Nenhum registro disponível.</p>}
    {state!=='loading' && (state==='error' || next) && <button type="button" onClick={()=>{
      setState('loading');setPage({before:state==='error'?page.before:next})
    }}>{state==='error'?'Tentar novamente':'Ver anteriores'}</button>}
  </div>
}

// EN: Use persisted IDs only. PT: Simulação isolada de contas e sessões.
export function JobPreview({rows,choices}) {
  const [ids,setIds]=useState([])
  const [result,setResult]=useState(null)
  useEffect(()=>{
    if (!ids.length) return
    const controller=new AbortController()
    jobRequest('preview',{ids},controller.signal).then(data=>{
      if (!controller.signal.aborted) setResult(data)
    }).catch(()=>{if(!controller.signal.aborted)setResult(false)})
    return ()=>controller.abort()
  },[ids])
  return <details className="job-group">
    <summary>Simular combinação de funções</summary>
    <p>Selecione funções ativas para conferir a soma das permissões salvas. Esta simulação não concede acesso.</p>
    <div className="job-choice">{rows.filter(r=>r.active).map(r=><label key={r.id} className="pref-toggle">
      <input type="checkbox" checked={ids.includes(r.id)} onChange={e=>{
        setResult(null);setIds(e.target.checked?[...ids,r.id]:ids.filter(id=>id!==r.id))
      }}/>{r.name}</label>)}</div>
    {!!ids.length && <div className="job-info" aria-live="polite">
      {result===null?<p>Simulando…</p>:result===false?<p role="alert">Atualize o cadastro e tente novamente.</p>:<>
        <strong>Menus previstos · {list(result.menus)}</strong>
        <p>Ações ({result.actions.length}) · {labels(choices,result.actions) || 'Nenhuma'}</p>
      </>}
    </div>}
  </details>
}
