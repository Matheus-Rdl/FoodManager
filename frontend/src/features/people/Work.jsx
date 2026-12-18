/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/Work.jsx
 * @module People
 * @layer UI
 * @description EN: Employment and functions / PT: Vínculos profissionais e funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 */

import {useEffect,useState} from 'react'
import {request,message,code} from './model.js'

const empty={kind:'',start:'',manager:null,primary:'',extra:[]}
const date=s=>s.split('-').reverse().join('/')
const feedback=e=>({
  404:'Cadastro indisponível nesta unidade.',
  409:'Outro operador alterou o cadastro ou o catálogo. Recarregue e confira antes de salvar.',
  422:'Confira a data, as funções e o responsável. A hierarquia não pode formar um ciclo.',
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
  const locked=!editable || (!access.multiple && !!value?.extra.length)
  const update=patch=>change({...draft,...patch})
  const people=data.team || data.rows
  const supervisor=key=>people.find(r=>r.id===key)?.name || 'Sem responsável'
  function select(primary){
    const extra=draft.extra.filter(k=>k!==primary)
    if(draft.extra.includes(primary) && draft.primary && window.confirm('Manter a função anterior como adicional?')) extra.push(draft.primary)
    update({primary,extra})
  }
  async function submit(e){
    e.preventDefault()
    if(busy || locked) return
    wait(true);fail('')
    try {await request('/assign',{id,revision:work.revision,value:draft});onSaved(id)}
    catch(e){fail(feedback(e))}
    finally {wait(false)}
  }
  const options=kinds.map(k=><option key={k} value={k}>{k}</option>)
  const label=j=>j.name+(j.sector?' · '+j.sector:'')
  return <section className="p-card p-work">
    <div className="p-bar"><h2>Vínculo profissional</h2><span className={value?'p-badge':'p-muted'}>{value?'Ativo':'Sem vínculo'}</span></div>
    <p>Unidade {data.unit} · Atribuir funções não libera acesso ao sistema.</p>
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
            <label>Responsável direto<select value={draft.manager || ''} onChange={e=>update({manager:e.target.value || null})}>
              <option value="">Sem responsável</option>
              {people.filter(r=>r.active && r.id!==id).map(r=><option key={r.id} value={r.id}>{r.name} · {code(r.code)}</option>)}
            </select></label>
            <label>Função principal<select required value={draft.primary} onChange={e=>select(e.target.value)}
              style={{borderLeft:'5px solid '+(jobs.find(j=>j.id===draft.primary)?.color || '#d6cac1')}}>
              <option value="">Selecione</option>{jobs.map(j=><option key={j.id} value={j.id}>{label(j)}</option>)}
            </select></label>
          </div>
          {(access.multiple || draft.extra.length>0) && <><h3>Funções adicionais</h3>
            <div className="p-flex">{jobs.filter(j=>j.id!==draft.primary).map(j=>
              <button key={j.id} type="button" aria-pressed={draft.extra.includes(j.id)}
                onClick={()=>update({extra:draft.extra.includes(j.id)?draft.extra.filter(k=>k!==j.id):[...draft.extra,j.id]})}>
                <i style={{background:j.color}}/>{draft.extra.includes(j.id)?'✓ ':''}{label(j)}</button>)}
              {jobs.length===1 && draft.primary && <small>Nenhuma outra função disponível.</small>}</div></>}
          {!locked && <div className="p-flex">
            <button className="p-main" disabled={JSON.stringify(draft)===JSON.stringify(value || empty)}>{busy?'Salvando…':value?'Salvar vínculo':'Criar vínculo'}</button>
            <button type="button" onClick={()=>change(value || empty)}>Descartar alterações</button>
          </div>}
        </fieldset>
        {locked && <p>Somente consulta para o seu perfil neste vínculo.</p>}
        {problem}
      </form>}
    {history.length>0 && <details><summary>Histórico do vínculo ({history.length})</summary>
      {history.map((row,i)=><article key={i}>
        <b>{row.primary} · {row.kind}</b><p>Início em {date(row.start)} · {supervisor(row.manager)}</p>
        <p>Adicionais · {row.extra.join(', ') || 'Nenhuma'}</p>
        <small>{new Date(row.at).toLocaleString('pt-BR')} · Operador {row.actor}</small>
      </article>)}</details>}
  </section>
}
