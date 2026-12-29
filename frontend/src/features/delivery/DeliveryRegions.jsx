/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/DeliveryRegions.jsx
 * @module Delivery
 * @layer UI
 * @description EN: Administrative regions interface in isolated QA / PT: Interface administrativa de regiões em QA isolado
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Administrative region frontend / Frontend administrativo de regiões
 */
import {useEffect,useRef,useState} from 'react'
import {decimal,draftOf,duplicates,filteredRegions,initialRegions,money,saveMinimum,saveRegion,validateRegion} from './regionsModel.js'
import {paginateRows} from '../../utils/pagination.js'
import './deliveryRegions.css'

function RegionEditor({record,regions,onClose,onSave}) {
  const dialog=useRef(null),[draft,setDraft]=useState(()=>draftOf(record)),[errors,setErrors]=useState({}),[confirmed,setConfirmed]=useState(false),[error,setError]=useState('')
  const matches=duplicates(regions,draft.name,record?.id),feeChanged=record&&validateRegion(draft).value.feeCents!==record.feeCents
  useEffect(()=>{const node=dialog.current;node.showModal();return()=>{if(node.open)node.close()}},[])
  function field(key,value){setDraft(prev=>({...prev,[key]:value}));setErrors(prev=>({...prev,[key]:undefined}));setConfirmed(false);setError('')}
  function submit(event){event.preventDefault();const validation=validateRegion(draft);setErrors(validation.errors);if(Object.keys(validation.errors).length){dialog.current.querySelector(`[name="${Object.keys(validation.errors)[0]}"]`)?.focus();return}
    if((matches.length||feeChanged)&&!confirmed){setConfirmed(true);return}
    try{onSave(draft,record?.id??null,{confirmDuplicate:confirmed,confirmFee:confirmed})}catch(e){setError(e.message)}}
  const title=record?'Editar região':'Nova região'
  return <dialog ref={dialog} className="fd-region-drawer" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}}>
    <header><h2>{title}</h2><button type="button" onClick={onClose} aria-label="Fechar painel">×</button></header>
    <form onSubmit={submit} noValidate>
      <div className="fd-drawer-body">
        <label>Bairro / região <span className="fd-required" aria-hidden="true">*</span><input name="name" autoComplete="off" required maxLength={120} value={draft.name} aria-invalid={!!errors.name} aria-describedby={errors.name?'fd-error-name':undefined} onChange={e=>field('name',e.target.value)}/>{errors.name&&<span id="fd-error-name" className="fd-error">{errors.name}</span>}</label>
        <label>Sub-região / rua (opcional)<input name="sub" maxLength={120} value={draft.sub} aria-invalid={!!errors.sub} onChange={e=>field('sub',e.target.value)}/>{errors.sub&&<span className="fd-error">{errors.sub}</span>}</label>
        <div className="fd-fields"><label>Taxa (R$) <span className="fd-required" aria-hidden="true">*</span><input name="fee" inputMode="decimal" required value={draft.fee} placeholder="0,00" aria-invalid={!!errors.fee} aria-describedby={errors.fee?'fd-error-fee':undefined} onChange={e=>field('fee',e.target.value)}/>{errors.fee&&<span id="fd-error-fee" className="fd-error">{errors.fee}</span>}</label>
        <label>Situação<select name="active" value={String(draft.active)} onChange={e=>field('active',e.target.value==='true')}><option value="true">Ativa</option><option value="false">Inativa</option></select></label></div>
        {matches.length>0&&<div className="fd-warning" role="status"><strong>Possível duplicidade de nome</strong><p>Confira se são regiões distintas. Nenhum registro será excluído.</p><ul>{matches.map(r=><li key={r.id}>{r.name}{r.sub?' — '+r.sub:''} · {money(r.feeCents)} · {r.active?'Ativa':'Inativa'}</li>)}</ul></div>}
        {confirmed&&<div className="fd-warning" role="status"><strong>Confirme as alterações</strong>{feeChanged&&<p>Taxa: {money(record.feeCents)} → {money(validateRegion(draft).value.feeCents)}.</p>}{matches.length>0&&<p>Salvar como região distinta, mesmo com nome semelhante.</p>}</div>}
        <p className="fd-muted">Alterações de taxa serão aplicáveis apenas a pedidos futuros quando houver integração. Esta tela não altera pedidos ou registros reais.</p>
        {error&&<p className="fd-error" role="alert">{error}</p>}
      </div>
      <footer><button type="button" onClick={onClose}>Cancelar</button><button type="submit" className="fd-primary">{confirmed?'Confirmar e salvar':'Salvar região'}</button></footer>
    </form>
  </dialog>
}
function MinimumEditor({minimum,onSave}) {
  const [enabled,setEnabled]=useState(minimum.enabled),[amount,setAmount]=useState(()=>decimal(minimum.cents)),[error,setError]=useState('')
  function submit(e){e.preventDefault();try{onSave(enabled,amount);setError('')}catch(err){setError(err.message)}}
  return <form className="fd-panel" onSubmit={submit}><h2>Configurações da empresa</h2><div className="fd-minimum"><label className="fd-check"><input type="checkbox" checked={enabled} onChange={e=>{setEnabled(e.target.checked);setError('')}}/> Valor mínimo para entrega</label><label>Valor mínimo (R$)<input inputMode="decimal" disabled={!enabled} value={amount} onChange={e=>{setAmount(e.target.value);setError('')}} aria-invalid={!!error}/></label><button className="fd-primary" type="submit">Salvar configuração</button></div><p className="fd-muted">Opcional, simulado. Referência proposta: subtotal de produtos, sem taxa. A regra efetiva será validada na integração.</p>{error&&<p className="fd-error" role="alert">{error}</p>}</form>
}
function History({entries}) {
  return <section className="fd-panel"><h2>Histórico administrativo <small>Simulado</small></h2>{entries.length===0?<p className="fd-muted">Nenhuma alteração nesta sessão.</p>:<ul className="fd-history">{entries.map((h,i)=><li key={`${h.at}-${h.id??'minimum'}-${entries.length-i}`}><strong>{h.type==='minimum'?'Valor mínimo':h.type==='create'?'Cadastro: '+h.to.name:'Alteração: '+h.to.name}</strong><span>{h.type==='minimum'?`${h.from.enabled?money(h.from.cents):'Desativado'} → ${h.to.enabled?money(h.to.cents):'Desativado'}`:h.from?`${h.from.name}${h.from.sub?' / '+h.from.sub:''} · ${money(h.from.feeCents)} · ${h.from.active?'Ativa':'Inativa'} → ${h.to.name}${h.to.sub?' / '+h.to.sub:''} · ${money(h.to.feeCents)} · ${h.to.active?'Ativa':'Inativa'}`:`${money(h.to.feeCents)} · ${h.to.active?'Ativa':'Inativa'}`}</span><small>Proprietário fictício · {new Date(h.at).toLocaleString('pt-BR')}</small></li>)}</ul>}</section>
}
export default function DeliveryRegions() {
  const [state,setState]=useState(initialRegions),[search,setSearch]=useState(''),[status,setStatus]=useState('all'),[page,setPage]=useState(1),[editor,setEditor]=useState(null),[notice,setNotice]=useState('')
  const found=filteredRegions(state.regions,search,status),listed=paginateRows(found,page,10)
  function save(draft,id,options){const next=saveRegion(state,draft,id,{...options,at:new Date().toISOString()});setState(next);setEditor(null);setNotice('Região salva na simulação.');if(id===null){setSearch('');setStatus('all');setPage(Math.ceil(next.regions.length/10))}}
  function minimum(enabled,amount){setState(saveMinimum(state,enabled,amount,new Date().toISOString()));setNotice('Configuração salva na simulação.')}
  return <section className="fd-regions" aria-label="Regiões e taxas — laboratório QA">
    <div className="fd-lab"><strong>LAB QA · Delivery 43.2</strong><p>Dados fictícios em memória. Sem pedidos, API, banco ou impressão. Ao sair desta tela ou recarregar, as alterações são descartadas.</p></div>
    <div className="fd-heading"><div><p className="fd-muted">FoodManager / Delivery</p><h1>Regiões e taxas</h1><p>Cadastre as áreas atendidas pela unidade atual.</p></div><button className="fd-primary" onClick={()=>setEditor({record:null})}>+ Nova região</button></div>
    <div className="fd-tabs" aria-label="Delivery administrativo"><span aria-current="page">Regiões e taxas</span>{[['Central de entregas','44'],['Entregadores','45'],['Controle de valores','46'],['Prestação de contas','47']].map(([label,step])=><button key={step} disabled title={`Etapa ${step}`}>{label} <small>{step}</small></button>)}</div>
    {notice&&<p className="fd-notice" role="status">{notice}</p>}
    <section className="fd-panel" aria-label="Cadastro de regiões"><div className="fd-tools"><label>Pesquisar região<input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Pesquisar bairro, região ou rua"/></label><label>Situação<select value={status} onChange={e=>{setStatus(e.target.value);setPage(1)}}><option value="all">Todas as situações</option><option value="active">Ativas</option><option value="inactive">Inativas</option></select></label></div>
      <div className="fd-table-wrap"><table><thead><tr><th>Bairro / região</th><th>Sub-região / rua</th><th>Taxa</th><th>Situação</th><th>Ações</th></tr></thead><tbody>{listed.rows.map(r=><tr key={r.id}><td data-label="Bairro / região"><strong>{r.name}</strong></td><td data-label="Sub-região / rua">{r.sub||'—'}</td><td data-label="Taxa">{money(r.feeCents)}</td><td data-label="Situação"><span className={`fd-chip ${r.active?'':'fd-inactive'}`}>{r.active?'Ativa':'Inativa'}</span></td><td data-label="Ações"><button onClick={()=>setEditor({record:r})} aria-label={`Editar ${r.name}${r.sub?' — '+r.sub:''}`}>Editar</button></td></tr>)}</tbody></table>{!found.length&&<p className="fd-empty">Nenhuma região encontrada.</p>}</div>
      <div className="fd-pagination"><span>{found.length} região(ões) · {listed.first}–{listed.last}</span><div><button disabled={listed.page<=1} onClick={()=>setPage(listed.page-1)}>Anterior</button><span>{listed.page}/{listed.pageCount}</span><button disabled={listed.page>=listed.pageCount} onClick={()=>setPage(listed.page+1)}>Próxima</button></div></div>
    </section>
    <MinimumEditor minimum={state.minimum} onSave={minimum}/><History entries={state.history}/>
    {editor&&<RegionEditor record={editor.record} regions={state.regions} onClose={()=>setEditor(null)} onSave={save}/>}
  </section>
}
