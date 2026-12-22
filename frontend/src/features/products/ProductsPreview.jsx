/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/ProductsPreview.jsx
 * @module Products
 * @layer UI
 * @description EN: Interactive catalog screens for QA / PT: Telas interativas do catálogo no QA
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Experimental
 * @scope QA only
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.2 | Matheus Rodrigues | REFACTOR | Reuse shared presentation in isolated preview / Reutilizar apresentação compartilhada na prévia isolada
 * @history 2026-12-21 | 0.1.1 | Matheus Rodrigues | FIX | Floating actions / Ações flutuantes
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Visual QA / Prévia visual
 */
import { useState } from 'react'
import { Modal, Actions, ProductRows } from './ProductPresentation.jsx'
import { statusText } from './productDisplay.js'
import { categories, fillings, roles, initialPreview, codeLabel, money, validateDraft, filteredRows, applyPreview } from './previewModel.js'
import { paginateRows } from '../../utils/pagination.js'
import './products.css'

const initialFilters={search:'',category:'',filling:'',status:'all',sort:'code',ascending:true}
const emptyDraft={name:'',category:'Salgados',filling:'',description:'',brand:'',flavor:'',volume:'',price:''}
const draftOf=p=>p?{...p,price:(p.priceCents/100).toFixed(2).replace('.',',')}:{...emptyDraft}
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
      <ProductRows {...{result,listed,view,kind,operational,tools,size,setSize,setPage}}/>

    </div>
    {modal&&(['new','edit'].includes(modal.type)?<Editor record={modal.record} kind={modal.kind} onSave={save} onClose={()=>setModal(null)}/>:modal.type==='history'?<HistoryDialog record={modal.record} onClose={()=>setModal(null)}/>:modal.type==='availability'?<AvailabilityDialog record={modal.record} onClose={()=>setModal(null)} onSave={value=>apply({type:'availability',kind:modal.kind,id:modal.record.id,value},'Disponibilidade atualizada na simulação.')}/>:<Modal title={modal.type==='status'?(modal.record.active?'Inativar cadastro':'Reativar cadastro'):modal.type==='shift'?'Iniciar próximo expediente simulado':'Restaurar exemplos'} onClose={()=>setModal(null)}><div className="fp-dialog-body"><p>{modal.type==='status'?(modal.record.active?'O produto será retirado do cardápio. O código e o histórico permanecem.':'O cadastro será reativado, mas exige liberação de disponibilidade.')+' '+modal.record.name:modal.type==='shift'?'Apenas itens marcados até o próximo expediente serão liberados. Inativos e liberações manuais permanecem.':'As alterações desta simulação serão descartadas.'}</p></div><footer><button onClick={()=>setModal(null)}>Cancelar</button><button className="fp-primary" onClick={()=>{if(modal.type==='reset'){setState(initialPreview());setModal(null);setNotice('Exemplos restaurados.');setError('');setPage(1)}else apply(modal.type==='shift'?{type:'shift'}:{type:'status',kind:modal.kind,id:modal.record.id},'Operação simulada concluída.')}}>Confirmar</button></footer></Modal>)}
  </section>
}
