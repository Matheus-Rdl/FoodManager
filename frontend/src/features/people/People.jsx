/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/People.jsx
 * @module People
 * @layer UI
 * @description EN: People directory, personal records and account linking / PT: Cadastro, consulta de pessoas e vinculação de contas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.7.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.7.1 | Matheus Rodrigues | STYLE | Independent profile cards / Cartões independentes do perfil
 * @history 2026-12-21 | 1.7.0 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 * @history 2026-12-21 | 1.6.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 1.5.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 1.4.1 | ERP Company | FIX | Simplify directory without removing filters / Simplifica listagem sem remover filtros
 * @history 2026-12-19 | 1.4.0 | ERP Company | FEAT | Sticky profile navigation / Navegação fixa do perfil
 * @history 2026-12-19 | 1.3.1 | Matheus Rodrigues | FIX | Repeated tab navigation / Navegação repetida entre abas
 * @history 2026-12-19 | 1.3.0 | Matheus Rodrigues | FIX | Account tab authorization and profile navigation / Autorização da aba de conta e navegação entre perfis
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { FiPlus, FiEdit2, FiArrowLeft, FiChevronLeft, FiChevronRight, FiUsers } from 'react-icons/fi'
import { displayPhone, directory, code, initials, pageOf, details, request, message, validCpf, canManageAccount, canReadHistory, validProfileTab, visibleProfileTabs } from './model.js'
import Work,{Source} from './Work.jsx'
import {statusLabels} from './lifecycleModel.js'
import Editor from './Editor.jsx'
import Account from './Account.jsx'
import History from './History.jsx'
import './people.css'

const path='/cadastros'
const main=()=>document.getElementById('main-content')

const names=(row,jobs)=>jobs.filter(j=>row?.jobIds?.includes(j.id)).map(j=>j.name).join(', ')
const accessLabels={active:'Com acesso',none:'Sem acesso',suspended:'Suspenso'}

function Face({row}){
  return row.photo?<img alt="" className="p-face" src={row.photo}/>:
    <span className="p-face" aria-hidden="true">{initials(row.name)}</span>
}
function Badge({active,professionalStatus}){
  const label=professionalStatus==='unassigned'?'Sem vínculo':statusLabels[professionalStatus] || 'Situação profissional indisponível'
  return <span className={active && professionalStatus==='active'?'p-badge':'p-muted'}>{active?label:'Cadastro inativo · '+label}</span>
}
function Card({title,items}){
  return <section className="p-card"><h3>{title}</h3>
    <dl>{items.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}</dl>
  </section>
}

function Profile({person,tab,data,all,open,edit,back,onSaved}){
  const {value,id}=person
  const index=all.findIndex(r=>r.id===id)
  const listed=index>=0
  // EN: Use the same account authorization contract as the server.
  // PT: Utilizar o mesmo contrato de autorização de contas do servidor.
  const manageAccount=canManageAccount(data,person)
  const visibleTabs=visibleProfileTabs(data,person)
  const historyAllowed=canReadHistory(data,person)
  const [more,setMore]=useState(false)
  const navigation=useRef(null)
  // EN: Reveal the selected tab without moving the main scroll container.
  // PT: Exibir a aba selecionada sem deslocar a rolagem principal.
  useEffect(()=>{
    const nav=navigation.current
    const selected=nav?.querySelector('[aria-current="page"]')
    if (!selected) return
    const item=selected.getBoundingClientRect(), area=nav.getBoundingClientRect()
    if (item.left<area.left) nav.scrollLeft+=item.left-area.left
    else if (item.right>area.right) nav.scrollLeft+=item.right-area.right
  },[tab,id,manageAccount])
  const functions=listed?names(all[index],data.jobs):null
  const display=(key,v)=>{
    if (!v) return ''
    if (key==='birth') return v.split('-').reverse().join('/')
    if (key==='cpf') return v.slice(0,3)+'.'+v.slice(3,6)+'.'+v.slice(6,9)+'-'+v.slice(9)
    return ['phone','emergency'].includes(key)?displayPhone(v):v
  }
  const rows=details.slice(0,data.access.full && !person.shared?details.length:1).map(([title,fields])=>
    <Card key={title} title={title} items={fields.map(([key,label])=>[label,display(key,value[key])])}/>)
  return <article className="p-profile" aria-label={'Perfil de '+value.name}>
    <div className="p-profile-nav">
      <button type="button" className="p-profile-back" aria-label="Voltar à equipe" title="Voltar à equipe" onClick={back}>
        <FiArrowLeft aria-hidden="true"/><span>Voltar à equipe</span>
      </button>
      <strong className="p-profile-name" title={value.name}>{value.name}</strong>
      <nav ref={navigation} aria-label="Seções do perfil">{visibleTabs.map(([k,title])=>
        <button type="button" key={k} aria-current={tab===k?'page':undefined} onClick={()=>open(id,k)}>{title}</button>)}</nav>
      {historyAllowed && <div className="p-work-menu p-history-menu" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMore(false)}} onKeyDown={e=>{if(e.key==='Escape'){setMore(false);e.currentTarget.querySelector('button')?.focus()}}}>
        <button type="button" aria-label="Mais opções do perfil" aria-expanded={more} aria-current={tab==='historico'?'page':undefined} onClick={()=>setMore(v=>!v)}>Mais opções</button>
        {more && <div className="p-work-menu-items"><button type="button" onClick={()=>{setMore(false);open(id,'historico')}}>Histórico individual</button></div>}
      </div>}
      {!person.shared && data.access.edit && <button type="button" className="p-main p-profile-edit"
        aria-label="Editar pessoa" title="Editar pessoa" onClick={edit}><FiEdit2 aria-hidden="true"/><span>Editar</span></button>}
    </div>
    <section className="p-card p-profile-head">
      <div className="p-identity"><Face row={value}/><div>
        <h1>{value.name}</h1><p>Código {code(person.code)} · Unidade {data.unit}{functions && ' · '+functions}</p>
        <Badge active={person.active} professionalStatus={person.professionalStatus}/></div></div>
      {listed && <div className="p-profile-stepper" aria-label="Navegação entre pessoas">
        <button type="button" aria-label="Pessoa anterior" title="Anterior" disabled={!index}
          onClick={()=>open(all[index-1].id,tab)}><FiChevronLeft aria-hidden="true"/></button>
        <small>{index+1} de {all.length}</small>
        <button type="button" aria-label="Próxima pessoa" title="Próximo" disabled={index===all.length-1}
          onClick={()=>open(all[index+1].id,tab)}><FiChevronRight aria-hidden="true"/></button>
      </div>}
    </section>
    <div className="p-profile-body">
    {tab==='historico'?(historyAllowed?<History key={id} id={id}/>:<section className="p-card" role="alert">Histórico indisponível para este perfil.</section>):tab==='conta'?(manageAccount?<Account key={id} id={id}/>:
      <section className="p-card"><p role="alert">Acesso indisponível para este perfil.</p>
        <button onClick={()=>open(id,'resumo')}><FiArrowLeft/>Voltar à visão geral</button></section>):
    tab==='profissional'?<Work key={id} id={id} data={data} onSaved={onSaved}/>:
    <div className={tab==='resumo'?'p-profile-stack':'p-grid'}>{tab==='resumo'?<>
      {rows[0]}<Card title="Cadastro" items={[[ 'Código',code(person.code)],['Unidade atual',data.unit],
        ['Situação cadastral',person.active?'Ativo':'Inativo'],['Situação profissional',person.professionalStatus==='unassigned'?'Sem vínculo':statusLabels[person.professionalStatus] || 'Indisponível'],['Versão',String(person.revision)]]}/>
      {data.access.full && <>{rows[2]}{rows[3]}</>}
    </>:<>{rows}{!person.shared && data.fields.length>0 && <Card title="Campos adicionais"
      items={data.fields.map(f=>[f.label,value.custom?.[f.id]])}/>}</>}</div>}
    </div>
  </article>
}

function List({data,view,setView,open,create,searchCpf,onSaved}) {
  const {rows,access}=data
  const {rows:visible,all,current,pages}=pageOf(rows,access.manageAccount?view:{...view,accessFilter:''})
  const [cpf,setCpf]=useState(view.cpf)
  const [warning,warn]=useState('')
  return <>
    <div className="p-bar"><div><small>FoodManager / Cadastros</small><h1>Equipe</h1></div>
      {access.create && <button className="p-main" onClick={create}><FiPlus/>Nova pessoa</button>}</div>
    {!access.read?<section className="p-card">Seu perfil permite cadastrar pessoas sem consultar a lista.</section>:<>
      {data.sources && <Source data={data} onSaved={onSaved}/>}
      <section className="p-card">
        <div className="p-filters">
          <label>Pesquisar<input type="search" placeholder="Nome, código ou telefone" value={view.query}
            onChange={e=>setView({query:e.target.value})}/></label>
          <label>Função<select value={view.job} onChange={e=>setView({job:e.target.value})}>
            <option value="">Todas</option><option value="none">Sem função</option>
            {data.jobs.map(j=><option key={j.id} value={j.id}>{j.name}</option>)}</select></label>
          <label>Situação cadastral<select value={view.filter} onChange={e=>setView({filter:e.target.value})}>
            <option value="all">Todos</option><option value="active">Ativos</option>
            <option value="inactive">Inativos</option></select></label>
          {access.manageAccount && <label>Acesso ao sistema<select value={view.accessFilter} onChange={e=>setView({accessFilter:e.target.value})}>
            <option value="">Todos</option><option value="active">Com acesso</option>
            <option value="none">Sem acesso</option><option value="suspended">Suspensos</option></select></label>}
          <label>Ordenar por<select value={view.sort} onChange={e=>setView({sort:e.target.value})}>
            <option value="name">Nome A–Z</option><option value="desc">Nome Z–A</option>
            <option value="recent">Mais recentes</option><option value="code">Código</option>
          </select></label>
          <label>Por página<select value={view.size} onChange={e=>setView({size:Number(e.target.value)})}>
            {[5,10,20,50].map(n=><option key={n}>{n}</option>)}</select></label>
          <button onClick={()=>{setCpf('');warn('');searchCpf('',true)}}>Limpar filtros</button>
        </div>
        {access.full && <details open={!!view.cpf}><summary>Pesquisar por CPF {view.cpf && '· filtro ativo'}</summary>
          <form className="p-flex" onSubmit={e=>{
            e.preventDefault()
            if (!validCpf(cpf.trim())) return warn('CPF inválido.')
            warn('');searchCpf(cpf.trim())
          }}>
            <label>CPF completo<input autoComplete="off" maxLength={14} value={cpf} onChange={e=>setCpf(e.target.value)}/></label>
            <button>Pesquisar CPF</button>
          </form>{warning && <p role="alert">{warning}</p>}</details>}
        <div className={access.manageAccount?'p-team p-with-access':'p-team'}>
        <div className="p-row p-head"><span>Pessoa</span><span>Funções</span><span>Telefone</span><span>Situação</span>{access.manageAccount && <span>Acesso</span>}<span/></div>
        {visible.map(r=><button key={r.id} className="p-row" onClick={()=>open(r.id,'resumo')}>
          <span className="p-identity"><Face row={r}/><span><b>{r.name}</b><small>{code(r.code)}{r.preferred && ' · '+r.preferred}</small></span></span>
          <span className="p-functions">{names(r,data.jobs) || 'Sem função'}{r.review && <small>Revisar funções</small>}</span>
          <span>{displayPhone(r.phone)}</span><Badge active={r.active} professionalStatus={r.professionalStatus}/>
          {access.manageAccount && <span className="p-access-label" data-access={r.accountState}>{accessLabels[r.accountState] ?? '—'}</span>}
          <FiChevronRight/>
        </button>)}</div>
        {!visible.length && <div className="p-empty"><FiUsers/><h3>{rows.length || view.cpf?'Nenhuma pessoa encontrada':'Crie o primeiro cadastro'}</h3>
          <p>{rows.length || view.cpf?'Revise a pesquisa ou limpe os filtros.':'O cadastro começa com nome completo e telefone.'}</p></div>}
        <div className="p-bar p-bottom"><small>{all.length} {all.length===1?'resultado':'resultados'}</small>
          <div className="p-flex"><button aria-label="Página anterior" disabled={!current} onClick={()=>setView({page:current-1})}><FiChevronLeft/></button>
            <small>{current+1} de {pages}</small>
            <button aria-label="Próxima página" disabled={current+1>=pages} onClick={()=>setView({page:current+1})}><FiChevronRight/></button></div>
        </div>
      </section>
    </>}
  </>
}

export default function People(){
  const {personId,tab='resumo'}=useParams()
  const navigate=useNavigate()
  const [view,update]=useState(()=>{
    const job=new URLSearchParams(window.location.search).get('funcao')
    return job?{...directory.state,job,accessFilter:'',query:'',cpf:'',filter:'all',page:0}:directory.state
  })
  const [data,setData]=useState(null)
  const [editing,edit]=useState(false)
  const [notice,notify]=useState('')
  const [error,fail]=useState('')
  const [version,retry]=useState(0)
  const setView=patch=>{
    directory.state={...directory.state,page:0,...patch}
    update(directory.state)
  }
  useEffect(()=>{
    const controller=new AbortController()
    const signal=controller.signal
    async function load(){
      if (!validProfileTab(tab)) throw Object.assign(new Error('tab'),{status:404})
      const list=await request(view.cpf?'/search':'',view.cpf?{cpf:view.cpf}:null,signal)
      const person=personId?await request('/detail',{id:personId},signal):null

      if (!signal.aborted) {
        // EN: Never open the account panel without current server authorization.
        // PT: Nunca abrir o painel da conta sem autorização atual do servidor.
        if (person && ((tab==='conta' && !canManageAccount(list,person)) || (tab==='historico' && !canReadHistory(list,person)))) {
          setData(null)
          navigate(path+'/'+person.id+'/resumo',{replace:true})
          return
        }
        fail('')
        setData({...list,person})
      }
    }
    load().catch(e=>{if (!signal.aborted) fail(message(e))})
    return ()=>controller.abort()
  },[personId,tab,view.cpf,version,navigate])
  useEffect(()=>{
    if (data && main()) main().scrollTop=personId?0:directory.state.scroll
  },[data,personId])
  function refresh(){setData(null);fail('');retry(n=>n+1)}
  function open(id,key){
    // EN: Reopening the current tab must not discard its loaded state.
    // PT: Reabrir a aba atual não deve descartar seu estado carregado.
    if (id===personId && key===tab) return
    if (!personId) directory.state={...view,scroll:main()?.scrollTop || 0}
    notify('')
    edit(false)
    fail('')
    // EN: Discard the previous profile before opening another account panel.
    // PT: Descartar o perfil anterior antes de abrir outro painel de conta.
    if (id!==personId || key==='conta' || key==='historico') setData(null)
    navigate(path+'/'+id+'/'+key)
  }
  function saved(row){
    edit(false)
    if (data.access.read) {
      if (!personId) {directory.reset();navigate(path+'/'+row.id+'/resumo')}
      else {notify('Alterações salvas.');refresh()}
    } else {notify('Cadastro '+code(row.code)+' salvo.');refresh()}
  }
  function searchCpf(cpf,clear=false){
    if(clear){directory.reset();update(directory.state);navigate(path,{replace:true})}
    else setView({cpf,scroll:0})
    if (cpf!==view.cpf) refresh()
  }
  function onSaved(id){
    notify('Vínculo profissional salvo.')
    refresh()
    if(!personId) navigate(path+'/'+id+'/profissional')
  }
  const back=()=>{notify('');navigate(path)}
  if (error) return <div className="people"><p role="alert">{error}</p>
    <button onClick={()=>{directory.reset();if (personId) back();else searchCpf('',true);refresh()}}>Voltar à lista</button></div>
  if (!data || (personId && data.person?.id!==personId) || (!personId && data.person)) {
    return <p role="status">Carregando equipe…</p>
  }
  return <div className={data.person?"people p-profile-page":"people"}>
    {notice && <p role="status">{notice}</p>}
    {data.person?<Profile {...{person:data.person,tab,data,open,back}} all={pageOf(data.rows,data.access.manageAccount?view:{...view,accessFilter:''}).all}
      onSaved={onSaved} edit={()=>edit(true)}/>:<List onSaved={onSaved} {...{data,view,setView,open,searchCpf}} create={()=>edit(true)}/>}
    {editing && <Editor person={data.person} access={data.access} definitions={data.fields}
      addField={field=>setData({...data,fields:[...data.fields,field]})} onClose={()=>edit(false)} onSave={saved}/>}
  </div>
}