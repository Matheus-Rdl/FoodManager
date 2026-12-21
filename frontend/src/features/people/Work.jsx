/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/Work.jsx
 * @module People
 * @layer UI
 * @description EN: Employment and functions / PT: Vínculos profissionais e funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.1.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 */

import {useEffect,useState} from 'react'
import { JobPermissionSummary } from './Account.jsx'
import {request,message} from './model.js'

const empty={kind:'',start:'',jobIds:[]}
const date=s=>s.split('-').reverse().join('/')
const feedback=e=>({
  404:'Cadastro indisponível nesta unidade.',
  409:'Outro operador alterou o cadastro ou o catálogo. Recarregue e confira antes de salvar.',
  422:'Confira o tipo de vínculo, a data e as funções ativas.',
}[e.status] || message(e))

export function Source({data,onSaved}){
  const [source,set]=useState(null)
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)
  async function lookup(e){
    e.preventDefault()
    wait(true);fail('');set(null)
    try {set(await request('/source',{code:Number(e.target.elements.code.value)}))}
    catch(e){fail(feedback(e))}
    finally {wait(false)}
  }
  return <details className="p-card"><summary>Vincular pessoa de outra unidade</summary>
    <form className="p-flex" onSubmit={lookup}>
      <label>Código da pessoa<input required type="number" min="1" name="code" onChange={()=>set(null)}/></label>
      <button disabled={busy}>Consultar cadastro</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {source && <><h3>{source.name}</h3><Work key={source.id} id={source.id} data={data} onSaved={onSaved}/></>}
  </details>
}

export default function Work({id,data,onSaved}){
  const [work,set]=useState(null)
  const [draft,change]=useState(empty)
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    const c=new AbortController()
    request('/work',{id},c.signal).then(w=>{
      if(!c.signal.aborted){set(w);change(w.value || empty)}
    }).catch(e=>{if(!c.signal.aborted) fail(feedback(e))})
    return ()=>c.abort()
  },[id,attempt])
  const problem=error && <div role="alert">{error} <button type="button" onClick={()=>{
    fail('');set(null);retry(attempt+1)
  }}>Recarregar vínculo</button></div>
  if(!work) return problem || <p role="status">Consultando vínculo…</p>
  const {jobs,history,value,editable,kinds}=work
  const {access}=data
  const locked=!editable || (!access.multiple && value?.jobIds.length>1)
  const update=patch=>change({...draft,...patch})
  const toggle=key=>update({jobIds:draft.jobIds.includes(key)
    ?draft.jobIds.filter(id=>id!==key):access.multiple?[...draft.jobIds,key]:[key]})
  const changed=work.review || [...draft.jobIds].sort().join()!==[...(value?.jobIds || [])].sort().join()
  async function submit(e){
    e.preventDefault()
    if(busy || locked) return
    if (changed && value && !window.confirm(draft.jobIds.length
      ? 'Aplicar as permissões combinadas das funções selecionadas? A alteração vale também para sessões abertas.'
      : 'Retirar todas as permissões das funções? A conta continuará cadastrada.')) return
    wait(true);fail('')
    try {await request('/assign',{id,revision:work.revision,value:draft});onSaved(id)}
    catch(e){fail(feedback(e))}
    finally {wait(false)}
  }
  const options=kinds.map(k=><option key={k} value={k}>{k}</option>)
  const label=j=>j.name+(j.sector?' · '+j.sector:'')
  return <section className="p-card p-work">
    <div className="p-bar"><h2>Vínculo profissional</h2><span className={value?'p-badge':'p-muted'}>{value?'Ativo':'Sem vínculo'}</span></div>
    <p>Unidade {data.unit} · As permissões das funções se somam. O login é criado na aba Acesso.</p>
    {!jobs.length?<p>Cadastre uma função ativa em Configurações → Funções e cargos.</p>:
      !value && locked?<p>Você tem acesso somente à consulta.</p>:
      <form onSubmit={submit}>
        <fieldset disabled={locked || busy}>
          <div className="p-grid">
            <label>Tipo de vínculo{access.fields?
              <><input list="work-types" required maxLength={60} placeholder="Selecione ou escreva um tipo" value={draft.kind} onChange={e=>update({kind:e.target.value})}/>
                <datalist id="work-types">{options}</datalist></>:
              <select required value={draft.kind} onChange={e=>update({kind:e.target.value})}><option value="">Selecione</option>{options}</select>}</label>
            <label>Data de início<input type="date" required value={draft.start} onChange={e=>update({start:e.target.value})}/></label>
          </div>
          <div className="p-functions-picker" role="group" aria-label="Funções">
            <h3>Funções · {draft.jobIds.length}</h3>
            <small>{access.multiple?'Marque todas as funções que a pessoa exerce.':'Selecione uma função.'}</small>
            <div className="p-flex">{jobs.map(j=>
              <button key={j.id} type="button" aria-pressed={draft.jobIds.includes(j.id)}
                onClick={()=>toggle(j.id)}><i style={{background:j.color}}/>{draft.jobIds.includes(j.id)?'✓ ':''}{label(j)}</button>)}</div>
            {!draft.jobIds.length && <small>Sem função. Nenhuma permissão profissional será concedida.</small>}
            {work.review && <p>Vínculo antigo. Confira as funções e salve para combinar as permissões.</p>}
          </div>
          {access.manageAccount && draft.jobIds.length>0 &&
            <JobPermissionSummary jobs={jobs.filter(job=>draft.jobIds.includes(job.id))} preview/>}
          {!locked && <div className="p-flex">
            <button className="p-main" disabled={!changed && draft.start===(value || empty).start && draft.kind===(value || empty).kind}>{busy?'Salvando…':work.review?'Confirmar funções':value?'Salvar vínculo':'Criar vínculo'}</button>
            <button type="button" onClick={()=>change(value || empty)}>Descartar alterações</button>
          </div>}
        </fieldset>
        {locked && <p>Somente consulta para o seu perfil neste vínculo.</p>}
        {problem}
      </form>}
    {history.length>0 && <details><summary>Histórico do vínculo ({history.length})</summary>
      {history.map((row,i)=><article key={i}>
        <b>{[row.primary,...row.extra].filter(Boolean).join(', ') || 'Sem função'} · {row.kind}</b>
        <p>Início em {date(row.start)}</p>
        <small>{new Date(row.at).toLocaleString('pt-BR')} · Operador {row.actor}</small>
      </article>)}</details>}
  </section>
}
