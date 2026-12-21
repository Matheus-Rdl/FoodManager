/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/Work.jsx
 * @module People
 * @layer UI
 * @description EN: Employment and functions / PT: Vínculos profissionais e funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 1.3.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 1.2.0 | ERP Company | FEAT | Professional dialogs / Diálogos profissionais
 * @history 2026-12-21 | 1.1.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 */

import {useEffect,useState,useRef} from 'react'
import WorkDialog from './WorkDialog.jsx'
import WorkFields from './WorkFields.jsx'
import LifecyclePanel,{LifecycleDialog} from './LifecyclePanel.jsx'
import {actionLabels,formatDate,lifecycleView,workChanged} from './lifecycleModel.js'
import {request,message} from './model.js'

const empty={kind:'',start:'',jobIds:[]}
const date=formatDate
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

function EditBond({id,work,access,onClose,onSaved,onReload}){
  const {jobs,value,kinds}=work
  const [draft,change]=useState(()=>structuredClone(value || empty))
  const [error,fail]=useState('')
  const [busy,wait]=useState(false)
  const [conflict,setConflict]=useState(false)
  const committed=useRef(false)
  const dirty=workChanged(value || empty,draft)
  const changed=workChanged(value || empty,draft,work.review)
  const update=patch=>{change(old=>({...old,...patch}));fail('')}
  async function submit(e){
    e.preventDefault()
    if(busy || conflict || !changed || work.editable!==true || draft.jobIds.some(id=>!jobs.some(j=>j.id===id)))return
    const different=work.review || JSON.stringify([...draft.jobIds].sort())!==JSON.stringify([...(value?.jobIds || [])].sort())
    if(different && value && !window.confirm(draft.jobIds.length?'Aplicar as permissões combinadas das funções selecionadas? A alteração vale também para sessões abertas.':'Retirar todas as permissões das funções? A conta continuará cadastrada.'))return
    wait(true);fail('')
    try{await request('/assign',{id,revision:work.revision,value:draft});committed.current=true;onSaved(id)}
    catch(e){setConflict(e.status===409);fail(feedback(e))}
    finally{wait(false)}
  }
  const unavailable=draft.jobIds.some(id=>!jobs.some(j=>j.id===id))
  return <WorkDialog title={value?'Editar vínculo':'Criar vínculo'} dirty={dirty} busy={busy} committed={committed} error={error} onClose={onClose} onSubmit={submit} submitDisabled={!changed || unavailable || conflict} submitLabel={value?'Salvar vínculo':'Criar vínculo'}>
    <WorkFields {...{draft,update,jobs,kinds,access}} review={work.review} startLocked={work.startLocked===true}/>
    {conflict && <button type="button" onClick={()=>{if(!dirty || window.confirm('Descartar as alterações e recarregar o vínculo?'))onReload()}}>Recarregar vínculo</button>}
  </WorkDialog>
}

export default function Work({id,data,onSaved}){
  const [work,set]=useState(null)
  const [error,fail]=useState('')
  const [attempt,retry]=useState(0)
  const [action,selectAction]=useState('')
  const [menu,setMenu]=useState(false)
  const menuRef=useRef(null)
  useEffect(()=>{
    const c=new AbortController()
    request('/work',{id},c.signal).then(w=>{if(!c.signal.aborted)set(w)})
      .catch(e=>{if(!c.signal.aborted)fail(feedback(e))})
    return ()=>c.abort()
  },[id,attempt])
  useEffect(()=>{
    if(!menu)return
    const close=e=>{if(!menuRef.current?.contains(e.target))setMenu(false)}
    const escape=e=>{if(e.key==='Escape'){setMenu(false);menuRef.current?.querySelector('button')?.focus()}}
    document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape)
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}
  },[menu])
  const problem=error && <div role="alert">{error} <button type="button" onClick={()=>{fail('');set(null);retry(n=>n+1)}}>Recarregar vínculo</button></div>
  if(!work)return problem || <p role="status">Consultando vínculo…</p>
  const {jobs,history,value,editable}=work
  const {access}=data
  const view=lifecycleView(work)
  const locked=editable!==true || (!access.multiple && (value?.jobIds.length || 0)>1) || view.status==='terminated'
  const menuActions=view.actions.filter(a=>a==='terminate' || a==='rehire')
  const open=a=>{setMenu(false);selectAction(a)}
  const saved=target=>{selectAction('');onSaved(target)}
  const reload=()=>{selectAction('');fail('');set(null);retry(n=>n+1)}
  const jobName=key=>jobs.find(j=>j.id===key)?.name || 'Função indisponível'
  return <section className="p-card p-work">
    <div className="p-bar"><h2>Vínculo profissional</h2><div className="p-flex">
      {!locked && jobs.length>0 && <button className="p-main" type="button" onClick={()=>open('edit')}>{value?'Editar vínculo':'Criar vínculo'}</button>}
      {menuActions.length>0 && <div className="p-work-menu" ref={menuRef}><button type="button" aria-label="Mais ações do vínculo" aria-expanded={menu} onClick={()=>setMenu(v=>!v)}>•••</button>{menu && <div className="p-work-menu-items">{menuActions.map(a=><button key={a} type="button" onClick={()=>open(a)}>{actionLabels[a]}</button>)}</div>}</div>}
    </div></div>
    <p>Unidade {data.unit} · As permissões das funções se somam. O login é criado na aba Acesso.</p>
    {value?<dl><div><dt>Tipo de vínculo</dt><dd>{value.kind}</dd></div><div><dt>Data de início</dt><dd>{date(value.start)}</dd></div><div><dt>Funções</dt><dd>{value.jobIds.map(jobName).join(' · ') || 'Sem função'}</dd></div></dl>:<p>Sem vínculo profissional.</p>}
    {view.terminationBlock && <p role="status">{{pendingProviders:'Encerramento disponível apenas no laboratório isolado: verificações operacionais ainda não integradas.',protectedAccount:'Encerramento indisponível: conta protegida, multiunidade ou fora da sua autoridade.',responsibilities:'Encerramento bloqueado: existem responsabilidades de vínculo a resolver.'}[view.terminationBlock]}</p>}
    {work.review && <p>Vínculo antigo. Confira as funções antes de salvar para combinar as permissões.</p>}
    {!jobs.length && <p>Cadastre uma função ativa em Configurações → Funções e cargos.</p>}
    {locked && view.status!=='terminated' && <p>Somente consulta para o seu perfil neste vínculo.</p>}
    <LifecyclePanel view={view} onAction={open}/>
    {history.length>0 && <details><summary>Histórico do vínculo ({history.length})</summary>{history.map((row,i)=><article key={i}><b>{row.lifecycleEvent ? actionLabels[row.lifecycleEvent.type] : null}{row.lifecycleEvent ? ' · ' : ''}{[row.primary,...row.extra].filter(Boolean).join(', ') || 'Sem função'} · {row.kind}</b><p>{row.lifecycleEvent ? 'Data da operação: '+date(row.lifecycleEvent.effectiveDate) : 'Início em '+date(row.start)}</p><small>{new Date(row.at).toLocaleString('pt-BR')} · Operador {row.actor}</small></article>)}</details>}
    {action==='edit' && !locked && <EditBond {...{id,work,access}} onClose={()=>selectAction('')} onSaved={saved} onReload={reload}/>}
    {view.actions.includes(action) && <LifecycleDialog key={action} {...{id,view,action,work,access}} revision={work.revision} onClose={()=>selectAction('')} onSaved={saved}/>}
  </section>
}
