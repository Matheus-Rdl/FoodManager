/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/ProductsPreview.jsx
 * @module Products
 * @layer UI
 * @description EN: Interactive catalog screens for QA / PT: Telas interativas do catálogo no QA
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Experimental
 * @scope QA only
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.1 | Matheus Rodrigues | FIX | Floating actions / Ações flutuantes
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Visual QA / Prévia visual
 */
import { useState, useRef, useEffect, useId } from 'react'
import { categories, fillings, roles, initialPreview, codeLabel, money, validateDraft, filteredRows, applyPreview } from './previewModel.js'
import { paginateRows, PAGE_SIZE_OPTIONS } from '../../utils/pagination.js'
import './products.css'

const initialFilters={search:'',category:'',filling:'',status:'all',sort:'code',ascending:true}
const emptyDraft={name:'',category:'Salgados',filling:'',description:'',brand:'',flavor:'',volume:'',price:''}
const draftOf=p=>p?{...p,price:(p.priceCents/100).toFixed(2).replace('.',',')}:{...emptyDraft}
const statusText=p=>!p.active?'Inativo':p.availability==='available'?'Disponível':p.availability==='next'?'Até próximo expediente':'Até liberação manual'
const Chip=({p,operational=false})=><span className={'fp-chip '+(!p.active?'muted':operational&&p.availability!=='available'?'warning':'good')}>{operational?statusText(p):p.active?'Ativo':'Inativo'}</span>
function Modal({title,children,onClose}) {
  const ref=useRef(null)
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>{if(d.open)d.close()}},[])
  return <dialog ref={ref} className="fp-dialog" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}}><header><h2>{title}</h2><button type="button" className="fp-icon" aria-label="Fechar" onClick={onClose}>×</button></header>{children}</dialog>
}
function Editor({record,kind,onSave,onClose}) {
  const [draft,setDraft]=useState(()=>draftOf(record)); const [error,setError]=useState('');const [confirm,setConfirm]=useState(false)
  const field=(key,value)=>{setDraft(old=>({...old,[key]:value}));setConfirm(false);setError('')}
  const submit=e=>{e.preventDefault();try{const validated=validateDraft(draft,kind);if(record&&validated.priceCents!==record.priceCents&&!confirm){setConfirm(true);return}onSave(draft,confirm)}catch(err){setError(err.message)}}
  return <Modal title={(record?'Editar ':'Novo ')+(kind==='extras'?'acréscimo':'produto')} onClose={onClose}>
    <form onSubmit={submit}><div className="fp-dialog-body">
      <p className="fp-code">Código: {record?codeLabel(record.code):'gerado automaticamente'}</p>
      {kind!=='extras'&&<label>Categoria *<select value={draft.category} onChange={e=>field('category',e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>}
      <label>Nome *<input required maxLength={120} value={draft.name} onChange={e=>field('name',e.target.value)} placeholder="Nome comercial"/></label>
      {kind!=='extras'&&(draft.category==='Bebidas'?<div className="fp-fields">{[['brand','Marca'],['flavor','Sabor'],['volume','Tamanho / volume']].map(([k,label])=><label key={k}>{label} *<input required maxLength={80} value={draft[k]} onChange={e=>field(k,e.target.value)}/></label>)}</div>:<label>Recheio principal<select value={draft.filling} onChange={e=>field('filling',e.target.value)}><option value="">Não informado</option>{fillings.map(f=><option key={f}>{f}</option>)}</select></label>)}
      <label>Descrição<textarea rows={3} maxLength={500} value={draft.description} onChange={e=>field('description',e.target.value)}/></label>
      <label>Preço de venda (R$) *<input required inputMode="decimal" value={draft.price} onChange={e=>field('price',e.target.value)} placeholder="0,00"/></label>
      {!record&&<p>Cadastro inicial ativo e disponível.</p>}
      {kind==='extras'&&<p>Permitido em todos os pastéis; não se aplica a bebidas.</p>}
      {confirm&&<div className="fp-notice" role="status"><strong>Confirmar alteração de preço</strong><p>{money(record.priceCents)} → {money(validateDraft(draft,kind).priceCents)}. A alteração simulada será registrada no histórico; valores de vendas anteriores não seriam alterados.</p></div>}
      {error&&<p role="alert" className="fp-error">{error}</p>}
    </div><footer><button type="button" onClick={onClose}>Cancelar</button><button className="fp-primary" type="submit">{confirm?'Confirmar alteração':'Salvar'}</button></footer></form>
  </Modal>
}
function AvailabilityDialog({record,onSave,onClose}) {
  const [value,setValue]=useState(record.availability==='available'?'next':'available')
  return <Modal title="Alterar disponibilidade" onClose={onClose}><form onSubmit={e=>{e.preventDefault();onSave(value)}}><div className="fp-dialog-body"><strong>{record.name}</strong><p>Situação atual: {statusText(record)}</p>
    { [['available','Disponível agora'],['next','Indisponível até o próximo expediente'],['manual','Indisponível até liberação manual']].map(([v,t])=><label className="fp-radio" key={v}><input type="radio" name="availability" checked={value===v} onChange={()=>setValue(v)}/>{t}</label>)}
    <p>A restauração de expediente é simulada neste laboratório.</p></div><footer><button type="button" onClick={onClose}>Cancelar</button><button className="fp-primary">Confirmar</button></footer></form></Modal>
}
function HistoryDialog({record,onClose}) {
  return <Modal title="Histórico de preços" onClose={onClose}><div className="fp-dialog-body"><strong>{record.name} · {codeLabel(record.code)}</strong><p>Preço atual: {money(record.priceCents)}</p>{record.history.length?record.history.map((h,i)=><div className="fp-history" key={i}><strong>{money(h.from)} → {money(h.to)}</strong><small>{new Date(h.at).toLocaleString('pt-BR')} · {h.operator} (simulado)</small></div>):<p>Nenhuma alteração nesta sessão de laboratório.</p>}</div><footer><button onClick={onClose}>Fechar</button></footer></Modal>
}
function Actions({p,access,kind,open}) {
  const triggerRef=useRef(null), menuRef=useRef(null), menuId=useId()
  const canOpen=access.manage||access.history
  useEffect(()=>{
    if(!canOpen)return
    const menu=menuRef.current, trigger=triggerRef.current
    // EN: Native top layer avoids clipping by scrollable tables. / PT: A camada superior evita recorte pelas tabelas roláveis.
    const onToggle=e=>trigger.setAttribute('aria-expanded',String(e.newState==='open'))
    const closeOnMove=e=>{if(!(e.target instanceof Node&&menu.contains(e.target))&&menu.matches(':popover-open'))menu.hidePopover()}
    menu.addEventListener('beforetoggle',onToggle)
    window.addEventListener('scroll',closeOnMove,true)
    window.addEventListener('resize',closeOnMove)
    return ()=>{menu.removeEventListener('beforetoggle',onToggle);window.removeEventListener('scroll',closeOnMove,true);window.removeEventListener('resize',closeOnMove)}
  },[canOpen])
  const toggle=event=>{
    event.preventDefault()
    const menu=menuRef.current, trigger=triggerRef.current
    if(menu.matches(':popover-open')){menu.hidePopover();return}
    menu.style.maxHeight=''
    menu.showPopover({source:trigger})
    const anchor=trigger.getBoundingClientRect(), bounds=menu.getBoundingClientRect(), gap=6, edge=8
    const below=window.innerHeight-anchor.bottom-gap-edge, above=anchor.top-gap-edge
    const opensAbove=below<bounds.height&&above>below
    const space=Math.max(0,opensAbove?above:below)
    menu.style.maxHeight=`${Math.max(0,space)}px`
    const height=menu.getBoundingClientRect().height
    menu.style.left=`${Math.max(edge,Math.min(anchor.right-bounds.width,window.innerWidth-edge-bounds.width))}px`
    menu.style.top=`${Math.max(edge,Math.min(opensAbove?anchor.top-gap-height:anchor.bottom+gap,window.innerHeight-edge-height))}px`
    menu.querySelector('button')?.focus({preventScroll:true})
  }
  const choose=type=>{menuRef.current.hidePopover();triggerRef.current.focus({preventScroll:true});open(type,p,kind)}
  if(!canOpen)return null
  return <div className="fp-actions">{access.manage&&<button className="fp-icon" title="Editar" aria-label={'Editar '+p.name} onClick={()=>open('edit',p,kind)}>✎</button>}
    <button ref={triggerRef} type="button" className="fp-icon" aria-label={'Mais ações de '+p.name} title="Mais ações" aria-expanded="false" aria-controls={menuId} popoverTarget={menuId} onClick={toggle}>⋮</button>
    <div ref={menuRef} id={menuId} popover="auto" className="fp-more-menu" role="group" aria-label={'Ações de '+p.name}>{access.history&&<button onClick={()=>choose('history')}>Histórico de preços</button>}{access.manage&&<><button onClick={()=>choose('status')}>{p.active?'Inativar':'Reativar'}</button>{kind==='extras'&&p.active&&<button onClick={()=>choose('availability')}>Disponibilidade</button>}</>}</div>
  </div>
}
export default function ProductsPreview() {
  const [state,setState]=useState(initialPreview);const [role,setRole]=useState('owner');const [tab,setTab]=useState('products');const [view,setView]=useState('list');const [filters,setFilters]=useState(initialFilters);const [page,setPage]=useState(1);const [size,setSize]=useState(10);const [modal,setModal]=useState(null);const [notice,setNotice]=useState('');const [error,setError]=useState('')
  const access=roles[role],kind=tab==='extras'?'extras':'products',operational=tab==='menu'
  const rows=state[kind], visible=operational?rows.filter(p=>p.active):rows
  const listed=filteredRows(visible,filters), result=paginateRows(listed,page,size)
  const setFilter=(key,value)=>{setFilters(old=>({...old,[key]:value}));setPage(1)}
  const switchTab=t=>{setTab(t);setFilters(initialFilters);setPage(1);setNotice('');setError('');setModal(null)}
  const open=(type,record=null,selectedKind=kind)=>setModal({type,record,kind:selectedKind})
  const apply=(action,message)=>{try{setState(applyPreview(state,action,role));setModal(null);setNotice(message);setError('');return true}catch(err){setError(err.message);return false}}
  const save=(draft,confirmPrice)=>{if(!apply({type:modal.type==='new'?'create':'edit',id:modal.record?.id,kind:modal.kind,draft,confirmPrice},'Cadastro atualizado na simulação.'))throw new Error('Não foi possível salvar na simulação.')}
  const counts=operational?[['all','Total no cardápio',visible.length],['available','Disponíveis',visible.filter(p=>p.availability==='available').length],['unavailable','Indisponíveis',visible.filter(p=>p.availability!=='available').length]]:[['all','Total',rows.length],['active','Ativos',rows.filter(p=>p.active).length],['inactive','Inativos',rows.filter(p=>!p.active).length]]
  const tools=p=>operational?<button disabled={!access.availability} onClick={()=>open('availability',p)} aria-label={'Alterar disponibilidade de '+p.name}>{p.availability==='available'?'Indisponibilizar':'Alterar disponibilidade'}</button>:<Actions p={p} kind={kind} access={access} open={open}/>
  return <section className="fp" aria-label="Produtos — laboratório QA">
    <div className="fp-lab"><div><strong>LAB QA · Produtos e Cardápio</strong><p>Dados de exemplo, alterações em memória. Recarregar ou sair da tela restaura os exemplos.</p></div><label>Perfil simulado<select value={role} onChange={e=>{setRole(e.target.value);setModal(null);setNotice('');setError('')}}>{Object.entries(roles).map(([id,r])=><option value={id} key={id}>{r.label}</option>)}</select></label><button onClick={()=>open('reset')}>Restaurar exemplos</button></div>
    <div className="fp-heading"><div><h1>Produtos</h1><p>Cadastro comercial e disponibilidade do cardápio.</p></div>{access.manage&&!operational&&<button className="fp-primary" onClick={()=>open('new')}>＋ {kind==='extras'?'Novo acréscimo':'Novo produto'}</button>}</div>
    <nav className="fp-tabs" aria-label="Seções de Produtos">{[['products','Produtos'],['menu','Cardápio'],['extras','Acréscimos']].map(([id,label])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>switchTab(id)}>{label}</button>)}</nav>
    {kind==='extras'&&<div className="fp-shift"><div><strong>Complementos comerciais</strong><p>Acréscimos permitidos em todos os pastéis, não em bebidas. Preços e disponibilidade são independentes.</p></div></div>}
    {operational&&<div className="fp-shift"><div><strong>Expediente de teste {state.shift}</strong><p>Produtos temporariamente indisponíveis retornam no próximo turno simulado.</p></div>{access.manage&&<button onClick={()=>open('shift')}>Simular próximo expediente</button>}</div>}
    <div className="fp-indicators">{counts.map(([id,label,n])=><button key={id} className="fp-stat" aria-pressed={filters.status===id} onClick={()=>setFilter('status',id)}><span>{label}</span><strong>{n}</strong></button>)}</div>
    {notice&&<p className="fp-success" role="status">{notice}</p>}{error&&<p className="fp-error" role="alert">{error}</p>}
    <div className="fp-panel"><div className="fp-filter"><label>Pesquisar<input value={filters.search} onChange={e=>setFilter('search',e.target.value)} placeholder="Nome ou código"/></label>
      {kind==='products'&&<><label>Categoria<select value={filters.category} onChange={e=>{setFilters(old=>({...old,category:e.target.value,filling:''}));setPage(1)}}><option value="">Todas</option>{categories.map(c=><option key={c}>{c}</option>)}</select></label><label>Recheio<select value={filters.filling} disabled={filters.category==='Bebidas'} onChange={e=>setFilter('filling',e.target.value)}><option value="">Todos</option>{fillings.map(f=><option key={f}>{f}</option>)}</select></label></>}
      <label>Situação<select value={filters.status} onChange={e=>setFilter('status',e.target.value)}>{counts.map(([id,label])=><option value={id} key={id}>{id==='all'?'Todas':label}</option>)}</select></label>
      <label>Ordenar por<select value={filters.sort} onChange={e=>setFilter('sort',e.target.value)}><option value="code">Código</option><option value="name">Nome</option><option value="price">Preço</option></select></label><button aria-label="Alternar direção da ordenação" onClick={()=>setFilter('ascending',!filters.ascending)}>{filters.ascending?'↑':'↓'}</button>
      <div className="fp-view" aria-label="Visualização"><button aria-pressed={view==='list'} onClick={()=>setView('list')}>Lista</button><button aria-pressed={view==='cards'} onClick={()=>setView('cards')}>Cards</button></div><button onClick={()=>{setFilters(initialFilters);setPage(1)}}>Limpar filtros</button></div>
      {result.rows.length===0?<div className="fp-empty">Nenhum registro encontrado.</div>:view==='list'?<div className="fp-table-wrap"><table><thead><tr><th>Código</th><th>{kind==='extras'?'Acréscimo':'Produto'}</th>{kind==='products'&&<th>Categoria / recheio</th>}<th>Preço</th><th>Situação</th><th>Ações</th></tr></thead><tbody>{result.rows.map(p=><tr key={p.id}><td className="fp-number">{codeLabel(p.code)}</td><td><strong>{p.name}</strong>{p.description&&<small>{p.description}</small>}</td>{kind==='products'&&<td>{p.category}<small>{p.filling||[p.brand,p.flavor,p.volume].filter(Boolean).join(' · ')}</small></td>}<td className="fp-number">{money(p.priceCents)}</td><td><Chip p={p} operational={operational}/></td><td>{tools(p)}</td></tr>)}</tbody></table></div>:<div className="fp-cards">{result.rows.map(p=><article key={p.id}><div className="fp-card-top">{operational?<><span className="fp-code">{codeLabel(p.code)}</span><Chip p={p} operational/></>:<><div className="fp-card-meta"><span className="fp-code">{codeLabel(p.code)}</span><Chip p={p}/></div>{tools(p)}</>}</div><h3>{p.name}</h3><p>{p.category}{p.filling?' · '+p.filling:''}</p>{p.description&&<small>{p.description}</small>}<strong className="fp-price">{money(p.priceCents)}</strong>{operational&&tools(p)}</article>)}</div>}
      <div className="fp-pagination"><span>{result.first}–{result.last} de {listed.length}</span><label>Por página<select value={size} onChange={e=>{setSize(Number(e.target.value));setPage(1)}}>{PAGE_SIZE_OPTIONS.map(n=><option key={n}>{n}</option>)}</select></label><button aria-label="Página anterior" disabled={result.page<=1} onClick={()=>setPage(result.page-1)}>‹</button><span>{result.page} / {result.pageCount}</span><button aria-label="Próxima página" disabled={result.page>=result.pageCount} onClick={()=>setPage(result.page+1)}>›</button></div>
    </div>
    {modal&&(['new','edit'].includes(modal.type)?<Editor record={modal.record} kind={modal.kind} onSave={save} onClose={()=>setModal(null)}/>:modal.type==='history'?<HistoryDialog record={modal.record} onClose={()=>setModal(null)}/>:modal.type==='availability'?<AvailabilityDialog record={modal.record} onClose={()=>setModal(null)} onSave={value=>apply({type:'availability',kind:modal.kind,id:modal.record.id,value},'Disponibilidade atualizada na simulação.')}/>:<Modal title={modal.type==='status'?(modal.record.active?'Inativar cadastro':'Reativar cadastro'):modal.type==='shift'?'Iniciar próximo expediente simulado':'Restaurar exemplos'} onClose={()=>setModal(null)}><div className="fp-dialog-body"><p>{modal.type==='status'?(modal.record.active?'O produto será retirado do cardápio. O código e o histórico permanecem.':'O cadastro será reativado, mas exige liberação de disponibilidade.')+' '+modal.record.name:modal.type==='shift'?'Apenas itens marcados até o próximo expediente serão liberados. Inativos e liberações manuais permanecem.':'As alterações desta simulação serão descartadas.'}</p></div><footer><button onClick={()=>setModal(null)}>Cancelar</button><button className="fp-primary" onClick={()=>{if(modal.type==='reset'){setState(initialPreview());setModal(null);setNotice('Exemplos restaurados.');setError('');setPage(1)}else apply(modal.type==='shift'?{type:'shift'}:{type:'status',kind:modal.kind,id:modal.record.id},'Operação simulada concluída.')}}>Confirmar</button></footer></Modal>)}
  </section>
}
