/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/components/CatalogPanel.jsx
 * @module Catalogs
 * @layer UI
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.5.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.5.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-18 | 1.4.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 1.3.0 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import { useEffect, useRef, useState } from 'react'
import { FiPlus, FiEdit2, FiChevronRight } from 'react-icons/fi'
import { catalogs, draftFor, normalized, ordered, suggestions, titles, visibleRows } from '../services/catalogs.js'
import './catalogs.css'
import { JobRights, JobHistory, JobPreview } from './JobRights.jsx'
import { summary } from '../services/jobRights.js'

function CatalogForm({ data, form, close, saved }) {
  const dialog = useRef(null)
  const { type, item, initial } = form
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const job = type === 'job_function'
  const options = job && data.jobOptions
  const [tab,setTab] = useState('Dados gerais')
  const [actions,setActions] = useState(item?.actions ?? [])
  const diff = options && summary(options.choices,item?.actions ?? [],actions)
  const rightsChanged = !!(diff && (diff.added.length || diff.removed.length))
  const label = job ? 'função' : 'categoria'
  const rows = data.entries.filter(r => r.type === type)
  const byId = id => data.entries.find(r => r.id === id)
  const changed = rightsChanged || JSON.stringify(initial) !== JSON.stringify(draft)
  const duplicate = rows.some(r => r.id !== item?.id && r.parentId === draft.parentId && normalized(r.name) === normalized(draft.name))
  const dependencies = item && data.entries.filter(r => r.active && (r.parentId === item.id || r.expenseId === item.id))
  const conflict = rightsChanged && !draft.active ? 'Salve as permissões antes de inativar a função.' :
    duplicate ? 'Já existe um cadastro com esse nome neste grupo e nível.' :
    !draft.active && (item?.primaryCount || item?.extraCount) ? 'Transfira os vínculos ativos antes de inativar esta função.' :
    !draft.active && dependencies?.length ? 'Vínculos ativos impedem a inativação. Confira ' + dependencies.map(r => r.name).join(', ') + '.' :
    draft.active && draft.parentId && !byId(draft.parentId)?.active ? 'Reative primeiro a categoria principal.' :
    draft.active && draft.expenseId && !byId(draft.expenseId)?.active ? 'Selecione uma despesa ativa ou retire o vínculo.' : ''
  useEffect(() => {
    const modal = dialog.current
    modal.showModal()
    return () => modal.close()
  }, [])
  useEffect(() => {
    if (!changed) return
    const warn = e => { e.preventDefault(); e.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [changed])
  function cancel() {
    if (!busy && (!changed || window.confirm('Descartar as alterações deste cadastro?'))) close()
  }
  const field = key => ({ value:draft[key], onChange:e => {
    setDraft({...draft, [key]:e.target.value})
    setError('')
  } })
  async function submit(e) {
    e.preventDefault()
    if (busy || conflict || !draft.name.trim()) return
    if (initial.active && !draft.active && !window.confirm('Inativar este cadastro e manter o histórico?')) return
    if (rightsChanged) {
      const lines = ['Confirmar permissões de '+draft.name+'?']
      if (diff.added.length) lines.push('Incluir · '+diff.added.join(', '))
      if (diff.removed.length) lines.push('Remover · '+diff.removed.join(', '))
      lines.push('As contas atuais permanecem iguais.')
      if (!window.confirm(lines.join('\n'))) return
    }
    setBusy(true)
    try {
      const result = await catalogs({ type, id:item?.id ?? null, revision:data.revision, value:{...draft,...(rightsChanged?{actions}:{}),position:Number(draft.position)} })
      saved(result, draft.name)
    } catch (failure) {
      setError(({409:'Houve uma alteração simultânea ou conflito de cadastro. Copie seu rascunho, cancele e use Atualizar antes de tentar novamente.',
        403:'Sem autorização para esta ação.',401:'Sessão encerrada. Entre novamente.',422:'Revise os campos, os vínculos e o nome informado.'})[failure.status] ??
        'Gravação não confirmada. Confira a conexão e atualize a lista antes de repetir.')
    } finally { setBusy(false) }
  }
  return <dialog className={job?'cat-modal job-modal':'cat-modal'} ref={dialog} aria-labelledby="cat-title" onCancel={e=>{e.preventDefault();cancel()}}>
    <form className="pref-card" onSubmit={submit}>
      <div><small>{titles[type]}</small><h2 id="cat-title">{item ? 'Editar ' : 'Nova '}{label}</h2></div>
      {options && <div className="cat-tabs" role="group" aria-label="Seções da função">
        {['Dados gerais','Permissões',...(item && options.history?['Histórico']:[])].map(name=>
          <button key={name} type="button" disabled={busy} aria-pressed={tab===name}
            onClick={()=>setTab(name)}>{name}</button>)}
      </div>}
      {tab==='Permissões' && <JobRights choices={options.choices} initial={item?.actions ?? []}
        disabled={busy || !draft.active || item?.active===false} value={actions} onChange={setActions}/>}
      {tab==='Histórico' && <JobHistory id={item.id} choices={options.choices}/>}
      <fieldset hidden={tab!=='Dados gerais'} disabled={busy} className="cat-fields"
        onInvalidCapture={()=>setTab('Dados gerais')}>
        <label>Nome *<input type="text" required maxLength={80} {...field('name')} /></label>
        {!job && <label>Categoria principal<select disabled={!!item} {...field('parentId')}>
          <option value="">Nenhuma · primeiro nível</option>
          {ordered(rows.filter(r=>!r.parentId && r.id !== item?.id && (r.active || r.id===draft.parentId))).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
        </select></label>}
        {type === 'purchase_category' && <label>Despesa associada<select {...field('expenseId')}>
          <option value="">Sem vínculo</option>
          {ordered(data.entries.filter(r=>r.type==='expense_category' && (r.active || r.id===draft.expenseId))).map(r=>
            <option key={r.id} value={r.id}>{r.parentId ? byId(r.parentId)?.name + ' › ' : ''}{r.name}{r.active?'':' (inativa)'}</option>)}
        </select></label>}
        {job && <>
          <label>Setor<input type="text" maxLength={80} list="catalog-sectors" {...field('sector')} /></label>
          <datalist id="catalog-sectors">{[...new Set(rows.map(r=>r.sector).filter(Boolean))].map(s=><option key={s}>{s}</option>)}</datalist>
        </>}
        <label>Descrição<input type="text" maxLength={300} {...field('description')} /></label>
        <div className="cat-duo"><label>Ordem<input required type="number" min="1" max="9999" {...field('position')} /></label>
        <label>Cor<input type="color" {...field('color')} /></label></div>
        {item && <label className="pref-toggle"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})} />Cadastro ativo</label>}
      </fieldset>
      {tab==='Dados gerais' && item && <small>Código interno · {item.id}</small>}
      {tab==='Dados gerais' && item?.changedAt && <small>Última alteração · {new Date(item.changedAt).toLocaleString('pt-BR')} · Operador {item.changedBy}</small>}
      {(conflict || error) && <small role="alert">{conflict || error}</small>}
      <div className="pref-actions"><button type="button" onClick={cancel} disabled={busy}>Cancelar</button>
        <button type="submit" disabled={busy || !!conflict || !normalized(draft.name) || (item && !changed)}>{busy?'Salvando…':'Salvar'}</button></div>
    </form>
  </dialog>
}

export default function CatalogPanel({ jobs }) {
  const [data,setData] = useState(null)
  const [attempt,setAttempt] = useState(0)
  const [type,setType] = useState(jobs ? 'job_function' : 'income_category')
  const [query,setQuery] = useState('')
  const [status,setStatus] = useState('active')
  const [sector,setSector] = useState('')
  const [form,setForm] = useState(null)
  const [notice,setNotice] = useState('')
  useEffect(()=>{
    const controller = new AbortController()
    catalogs(null,AbortSignal.any([controller.signal, AbortSignal.timeout(12000)])).then(result=>{
      if (!controller.signal.aborted) setData(result)
    }).catch(()=>{ if (!controller.signal.aborted) setData(false) })
    return ()=>controller.abort()
  },[attempt])
  function refresh(){ setData(null); setAttempt(n=>n+1); setNotice('') }
  function filters(){ setStatus('active');setQuery('');setSector('') }
  if (data === null) return <p role="status">Carregando cadastros…</p>
  if (!data) return <div className="pref-card" role="alert">Falha ao consultar cadastros.<button onClick={refresh}>Tentar novamente</button></div>
  if (!data.rights.includes(type)) return <p role="alert">Acesso restrito a este cadastro.</p>
  const rows = data.entries.filter(r=>r.type===type)
  const nameOf = id => data.entries.find(r=>r.id===id)?.name
  const shown = visibleRows(rows,query,status,sector)
  const options = suggestions[type].filter(s=>!rows.some(r=>!r.parentId && normalized(s)===normalized(r.name)))
  const open = (item=null,name='',parent='') => setForm({type,item,initial:draftFor(type,rows,item,name,parent)})
  return <section className="pref-card cat-list">
    <div className="pref-header"><div><h2>{jobs?'Funções e cargos':'Categorias'}</h2>
      <p>{jobs?'Organize as funções por setor. O vínculo profissional não concede acesso ao sistema.':'Cadastros da unidade · Até dois níveis por grupo.'}</p></div>
      <button className="cat-add" onClick={()=>open()}><FiPlus/>{jobs?'Nova função':'Nova categoria'}</button></div>
    {jobs && data.jobOptions && rows.some(r=>r.active) && <JobPreview key={data.revision} rows={rows} choices={data.jobOptions.choices}/>}
    {!jobs && <div className="cat-tabs">{data.rights.filter(k=>k!=='job_function').map(k=><button key={k} aria-pressed={type===k}
      onClick={()=>{setType(k);filters();setNotice('')}}>{titles[k]}</button>)}</div>}
    <div className="cat-filters"><label>Pesquisar<input type="search" placeholder={jobs?'Nome ou setor':'Nome ou descrição'} value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {jobs && <label>Setor<select value={sector} onChange={e=>setSector(e.target.value)}><option value="">Todos</option>
        {[...new Set(rows.map(r=>r.sector).filter(Boolean))].sort().map(s=><option key={s}>{s}</option>)}</select></label>}
      <label>Situação<select value={status} onChange={e=>setStatus(e.target.value)}><option value="active">Ativos</option><option value="inactive">Inativos</option><option value="all">Todos</option></select></label>
      <button onClick={refresh}>Atualizar</button></div>
    {notice && <p role="status">{notice}</p>}
    {!shown.length && <p>{rows.length?'Nenhum resultado para estes filtros.':'Sem cadastros neste grupo. Crie um item ou escolha uma sugestão.'}</p>}
    {shown.map(row=><div key={row.id} className={'cat-item'+(row.parentId?' child':'')}>
      <div><strong><i style={{background:row.color}}/>{row.parentId && <><span>{nameOf(row.parentId)}</span> <FiChevronRight/> </>}{row.name}</strong>
        <small>{row.active?'Ativo':'Inativo'} · Ordem {row.position}{jobs?' · '+(row.sector||'Sem setor'):''}
          {row.expenseId?' · Despesa: '+nameOf(row.expenseId):''}</small>  {jobs && <small>Pessoas vinculadas · {row.primaryCount+row.extraCount}
            {data.canList && (row.primaryCount+row.extraCount)>0 && <a style={{textDecoration:'underline',marginLeft:10}} href={'/cadastros?funcao='+row.id}>Ver pessoas</a>}</small>}
          {jobs && data.jobOptions && <small>Permissões selecionadas · {row.actions.length}</small>}
          {row.description && <p>{row.description}</p>}</div>
      {!jobs && !row.parentId && row.active && <button aria-label={'Adicionar subcategoria em '+row.name} onClick={()=>open(null,'',row.id)}><FiPlus/>Subcategoria</button>}
      <button aria-label={'Editar '+row.name} onClick={()=>open(row)}><FiEdit2/>Editar</button>
    </div>)}
    {!!options.length && <details open={!rows.length}><summary>Sugestões para cadastrar</summary><div className="cat-tabs">{options.map(s=><button key={s} onClick={()=>open(null,s)}><FiPlus/>{s}</button>)}</div></details>}
    {form && <CatalogForm data={data} form={form} close={()=>setForm(null)} saved={(result,name)=>{
      setData(result);setNotice('Cadastro salvo · '+name);setForm(null);filters();setStatus('all')
    }}/>}
  </section>
}
