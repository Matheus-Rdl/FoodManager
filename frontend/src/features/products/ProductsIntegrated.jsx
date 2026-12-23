/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/ProductsIntegrated.jsx
 * @module Products
 * @layer UI
 * @description EN: Persistent product management / PT: Gestão persistente de produtos
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-23
 * @version 0.5.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.5.0 | Matheus Rodrigues | UI | Clarify real shift restoration / Esclarecer restauração real por expediente
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Persistent extras and fresh tab revisions / Acréscimos persistentes e revisão atualizada por aba
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Persistent product interface / Interface persistente de produtos
 */
import {useContext,useEffect,useEffectEvent,useRef,useState} from 'react'
import {DeviceAccess} from '../auth/services/session.js'
import {PageAccess} from '../auth/services/pageAccess.js'
import {paginateRows} from '../../utils/pagination.js'
import {codeLabel,money,statusText,filteredRows} from './productDisplay.js'
import {Modal,Actions,ProductRows} from './ProductPresentation.jsx'
import {createProductsApi,createExtrasApi,createMenuApi,productError} from './productsApi.js'
import {displayRows,listProducts,productDraft,productValue,kinds,extraDraft,extraValue,menuDestinations,menuTabs} from './integratedModel.js'

const api=createProductsApi(),extrasApi=createExtrasApi(),menuApi=createMenuApi()
const initialFilters={search:'',category:'',subcategory:'',filling:'',status:'all',sort:'code',ascending:true}
const selectOptions=(rows)=>rows.map(r=><option key={r.id} value={r.id}>{r.name}{r.active?'':' (inativo)'}</option>)
// EN: Review the exact payload before the only write. PT: Conferir o payload exato antes da única gravação.
function PriceConfirmation({record,value,busy,back,save}){
  const {previousCents,newCents}=value.priceChange
  return <Modal title="Confirmar alteração de preço" onClose={()=>{if(!busy)back()}}><div className="fp-dialog-body">
    <p>{codeLabel(record.code)} — {record.name}</p><p>Preço anterior: <strong>{money(previousCents)}</strong></p><p>Novo preço: <strong>{money(newCents)}</strong></p>
    <p>O novo valor será usado em futuras inclusões de itens em pedidos. A alteração será registrada internamente.</p>
    {Object.keys(value).length>1&&<p>As alterações cadastrais também serão salvas na mesma operação.</p>}
    </div><footer><button disabled={busy} onClick={back}>Cancelar</button><button className="fp-primary" disabled={busy} onClick={()=>save(value)}>{busy?'Salvando…':'Confirmar alteração'}</button></footer></Modal>
}
function ProductEditor({snapshot,record,save,close,busy}){
  const [draft,setDraft]=useState(()=>productDraft(record)),[error,setError]=useState(''),[confirmation,setConfirmation]=useState(null)
  const details=!record||snapshot.rights.edit, classification=!record||snapshot.rights.classify
  const field=(key,value)=>{setDraft(d=>({...d,[key]:value,...(key==='categoryId'?{subcategoryId:''}:{}),...(key==='kind'&&value!=='prepared'?{fillingId:''}:{})}));setError('')}
  const roots=snapshot.categories.filter(c=>!c.parentId&&(c.active||c.id===draft.categoryId))
  const subs=snapshot.categories.filter(c=>c.parentId===draft.categoryId&&(c.active||c.id===draft.subcategoryId))
  const submit=e=>{e.preventDefault();if(busy)return;try{const value=productValue(draft,snapshot,record);if(value.priceChange)setConfirmation(value);else save(value)}catch(err){setError(err.message)}}
  if(confirmation)return <PriceConfirmation record={record} value={confirmation} busy={busy} back={()=>setConfirmation(null)} save={save}/>
  return <Modal title={record?'Editar produto':'Novo produto'} onClose={close}><form onSubmit={submit}><div className="fp-dialog-body">
    <p className="fp-code">Código: {record?codeLabel(record.code):'gerado automaticamente pelo servidor'}</p>
    <label>Categoria *<select required disabled={!classification||busy} value={draft.categoryId} onChange={e=>field('categoryId',e.target.value)}><option value="">Selecione</option>{selectOptions(roots)}</select></label>
    <label>Subcategoria<select disabled={!classification||busy} value={draft.subcategoryId} onChange={e=>field('subcategoryId',e.target.value)}><option value="">Não informada</option>{selectOptions(subs)}</select></label>
    <label>Tipo *<select disabled={!classification||busy} value={draft.kind} onChange={e=>field('kind',e.target.value)}>{kinds.filter(([id])=>details||id===draft.kind||id!=='beverage'&&record?.kind!=='beverage').map(([id,label])=><option value={id} key={id}>{label}</option>)}</select></label>
    <label>Nome *<input required maxLength={120} disabled={!details||busy} value={draft.name} onChange={e=>field('name',e.target.value)}/></label>
    {draft.kind==='beverage'?<div className="fp-fields">{[['brand','Marca',80],['flavor','Sabor',80],['volume','Tamanho / volume',40]].map(([key,label,max])=><label key={key}>{label} *<input required maxLength={max} disabled={!details||busy} value={draft[key]} onChange={e=>field(key,e.target.value)}/></label>)}</div>:draft.kind==='prepared'&&<label>Recheio principal<select disabled={!classification||busy} value={draft.fillingId} onChange={e=>field('fillingId',e.target.value)}><option value="">Não informado</option>{selectOptions(snapshot.fillings.filter(f=>f.active||f.id===draft.fillingId))}</select></label>}
    <label>Descrição<textarea rows={3} maxLength={500} disabled={!details||busy} value={draft.description} onChange={e=>field('description',e.target.value)}/></label>
    <label>Preço de venda (R$) *<input required inputMode="decimal" readOnly={!!record&&snapshot.rights.price!==true} disabled={busy} value={draft.price} onChange={e=>field('price',e.target.value)}/></label>
    <p>{record?(snapshot.rights.price===true?'Mudanças de preço exigem confirmação.':'Sem permissão para alterar o preço.'):'Cadastro ativo; libere a disponibilidade no Cardápio.'}</p>
    {error&&<p role="alert" className="fp-error">{error}</p>}
    </div><footer><button type="button" disabled={busy} onClick={close}>Cancelar</button><button className="fp-primary" disabled={busy} type="submit">{busy?'Salvando…':'Salvar'}</button></footer></form></Modal>
}
function ExtraEditor({snapshot,record,save,close,busy}){
  const [draft,setDraft]=useState(()=>extraDraft(record)),[error,setError]=useState(''),[confirmation,setConfirmation]=useState(null)
  const field=(key,value)=>{setDraft(d=>({...d,[key]:value}));setError('')}
  const submit=e=>{e.preventDefault();if(busy)return;try{const value=extraValue(draft,snapshot,record);if(value.priceChange)setConfirmation(value);else save(value)}catch(err){setError(err.message)}}
  if(confirmation)return <PriceConfirmation record={record} value={confirmation} busy={busy} back={()=>setConfirmation(null)} save={save}/>
  return <Modal title={record?'Editar acréscimo':'Novo acréscimo'} onClose={close}><form onSubmit={submit}><div className="fp-dialog-body">
    <p className="fp-code">Código: {record?codeLabel(record.code):'gerado automaticamente pelo servidor'}</p>
    <label>Nome *<input required maxLength={120} disabled={busy||!!record&&snapshot.rights.edit!==true} value={draft.name} onChange={e=>field('name',e.target.value)}/></label>
    <label>Descrição<textarea maxLength={500} disabled={busy||!!record&&snapshot.rights.edit!==true} value={draft.description} onChange={e=>field('description',e.target.value)}/></label>
    <label>Preço de venda (R$) *<input required inputMode="decimal" readOnly={!!record&&snapshot.rights.price!==true} disabled={busy} value={draft.price} onChange={e=>field('price',e.target.value)}/></label>
    <p>{record?(snapshot.rights.price===true?'Mudanças de preço exigem confirmação.':'Sem permissão para alterar o preço.'):'Cadastro ativo; libere a disponibilidade no Cardápio.'}</p>
    {error&&<p role="alert" className="fp-error">{error}</p>}</div><footer><button type="button" disabled={busy} onClick={close}>Cancelar</button><button className="fp-primary" disabled={busy} type="submit">{busy?'Salvando…':'Salvar'}</button></footer></form></Modal>
}
function FillingEditor({snapshot,save,close,busy}){
  const [id,setId]=useState(''),[name,setName]=useState(''),[active,setActive]=useState(true)
  return <Modal title="Gerenciar recheios" onClose={close}><form onSubmit={e=>{e.preventDefault();if(!busy&&name.trim())save(id||null,{name:name.trim(),active})}}><div className="fp-dialog-body">
    <label>Recheio<select disabled={busy} value={id} onChange={e=>{const f=snapshot.fillings.find(x=>x.id===e.target.value);setId(e.target.value);setName(f?.name??'');setActive(f?.active??true)}}><option value="">Novo recheio</option>{selectOptions(snapshot.fillings)}</select></label>
    <label>Nome *<input required maxLength={80} disabled={busy} value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Situação<select disabled={!id||busy} value={String(active)} onChange={e=>setActive(e.target.value==='true')}><option value="true">Ativo</option><option value="false">Inativo</option></select></label><p>Recheios vinculados a produtos ativos não podem ser inativados.</p></div><footer><button type="button" disabled={busy} onClick={close}>Cancelar</button><button className="fp-primary" disabled={busy}>Salvar</button></footer></form></Modal>
}
const availabilityLabels={available:'Disponível agora',next:'Até o próximo expediente',manual:'Até liberação manual'}
function AvailabilityEditor({record,rights,busy,stale,save,close}){
  const choices=menuDestinations(record,rights),[value,setValue]=useState(choices[0]??'')
  return <Modal title="Alterar disponibilidade" onClose={close}><form onSubmit={e=>{e.preventDefault();if(!busy&&!stale&&choices.includes(value))save(value)}}><div className="fp-dialog-body">
    <p>{codeLabel(record.code)} — {record.name}</p><p>Atual: <strong>{statusText(record)}</strong></p>
    <label>Disponibilidade<select value={value} disabled={busy||stale} onChange={e=>setValue(e.target.value)}>{choices.map(v=><option key={v} value={v}>{availabilityLabels[v]}</option>)}</select></label>
    {value==='next'&&<p>Até a abertura de um expediente posterior, quando o Caixa estiver integrado, ou liberação manual.</p>}
    {stale&&<p role="alert">Cardápio atualizado. Feche e abra a alteração novamente.</p>}
    </div><footer><button type="button" disabled={busy} onClick={close}>Cancelar</button><button className="fp-primary" disabled={busy||stale||!choices.includes(value)}>Confirmar</button></footer></form></Modal>
}
export default function ProductsIntegrated(){
  const pages=useContext(PageAccess),tabs=menuTabs(pages)
  if(!tabs.length)return <p role="alert">Acesso a Produtos não autorizado.</p>
  return <ProductsWorkspace key={tabs.join(',')} tabs={tabs}/>
}
function ProductsWorkspace({tabs}){
  const access=useContext(DeviceAccess)
  const [snapshot,setSnapshot]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[refreshing,setRefreshing]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[tab,setTab]=useState(tabs[0]),[view,setView]=useState('list'),[filters,setFilters]=useState(initialFilters),[page,setPage]=useState(1),[size,setSize]=useState(10),[modal,setModal]=useState(null),[menuKind,setMenuKind]=useState('product')
  const current=useRef(null),inFlight=useRef(true),writing=useRef(false)
  const isExtra=tab==='extras',isMenu=tab==='menu',selectedApi=isMenu?menuApi:isExtra?extrasApi:api
  const Editor=isExtra?ExtraEditor:ProductEditor
  const expire=useEffectEvent(()=>access?.lock(true))
  // EN: Invalidate requests when the scoped application unmounts. PT: Invalidar requisições ao desmontar o aplicativo do escopo.
  useEffect(()=>{const c=new AbortController();current.current=c;inFlight.current=true;selectedApi.read(c.signal).then(data=>{if(!c.signal.aborted)setSnapshot(data)}).catch(err=>{if(!c.signal.aborted){setError(productError(err));if(err.status===401)expire()}}).finally(()=>{if(!c.signal.aborted){inFlight.current=false;setLoading(false)}});return()=>{current.current?.abort();current.current=null}},[selectedApi,tab])
  function start(){if(inFlight.current)return null;inFlight.current=true;const c=new AbortController();current.current?.abort();current.current=c;return c}
  async function reload(){const c=start();if(!c)return;setLoading(true);setSnapshot(null);setModal(null);setError('');setNotice('');try{const data=await selectedApi.read(c.signal);if(!c.signal.aborted)setSnapshot(data)}catch(err){if(!c.signal.aborted){setError(productError(err));if(err.status===401)access?.lock(true)}}finally{if(!c.signal.aborted){inFlight.current=false;setLoading(false)}}}
  async function mutate(run){if(!snapshot||busy||loading)return;const c=start();if(!c)return;writing.current=true;setBusy(true);setError('');setNotice('');try{const data=await run(c.signal);if(!c.signal.aborted){setSnapshot(data);setModal(null);setNotice('Operação registrada.')}}catch(err){if(!c.signal.aborted){setSnapshot(null);setModal(null);setError(productError(err,true));if(err.status===401)access?.lock(true)}}finally{if(!c.signal.aborted){inFlight.current=false;writing.current=false;setBusy(false)}}}
  const syncMenu=useEffectEvent(async()=>{
    if(!isMenu||!snapshot||loading||busy||error||document.visibilityState!=='visible')return
    const c=start();if(!c)return;setRefreshing(true)
    try{const data=await menuApi.read(c.signal);if(!c.signal.aborted)setSnapshot(data)}
    catch(err){if(!c.signal.aborted){setSnapshot(null);setModal(null);setError(productError(err));if(err.status===401)access?.lock(true)}}
    finally{if(!c.signal.aborted){inFlight.current=false;setRefreshing(false)}}
  })
  useEffect(()=>{
    if(!isMenu)return
    const refresh=()=>{void syncMenu()}
    const timer=window.setInterval(refresh,10000)
    window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
    return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh)}
  },[isMenu])
  const close=()=>{if(!busy)setModal(null)}
  // EN: Discard the shared revision on every tab change. PT: Descartar a revisão compartilhada em cada troca de aba.
  const switchTab=t=>{if(busy||writing.current||t===tab||!tabs.includes(t))return;current.current?.abort();inFlight.current=true;setSnapshot(null);setLoading(true);setError('');setNotice('');setTab(t);setRefreshing(false);setModal(null);setFilters(initialFilters);setPage(1)}
  const setFilter=(key,value)=>{setFilters(old=>({...old,[key]:value,...(key==='category'?{subcategory:''}:{})}));setPage(1)}
  const rows=snapshot?(isMenu?snapshot.rows.filter(p=>p.kind===menuKind):isExtra?snapshot.rows:displayRows(snapshot)):[],listed=isMenu?filteredRows(rows,filters):listProducts(rows,filters),result=paginateRows(listed,page,size),rights=snapshot?.rights
  const counts=isMenu?[['all','Total',rows.length],['available','Disponíveis',rows.filter(p=>p.availability==='available').length],['unavailable','Indisponíveis',rows.filter(p=>p.availability!=='available').length]]:[['all','Total',rows.length],['active','Ativos',rows.filter(p=>p.active).length],['inactive','Inativos',rows.filter(p=>!p.active).length]]
  const open=(type,record)=>{if(!busy&&!inFlight.current&&snapshot)setModal({type,record,revision:snapshot.revision})}
  const tools=p=>isMenu?(menuDestinations(p,rights).length>0&&<button disabled={busy||refreshing} aria-label={'Alterar disponibilidade de '+p.name} onClick={()=>open('availability',p)}>Disponibilidade</button>):<Actions p={p} kind={isExtra?'extras':'products'} access={{edit:rights.edit||rights.classify||rights.price===true,disable:rights.disable,enable:rights.enable,history:false}} open={open}/>
  const lab=import.meta.env.MODE==='qa-products-integrated'&&window.location.hostname==='127.0.0.1'
  return <section className="fp" aria-label="Produtos — integrado">
    {lab&&<div className="fp-lab"><div><strong>LAB QA · Produtos integrados</strong><p>Dados fictícios persistidos nesta unidade de teste. A recarga preserva os cadastros; encerrar o laboratório limpa somente esta unidade.</p></div></div>}
    <div className="fp-heading"><div><h1>Produtos</h1><p>Cadastro comercial e disponibilidade do cardápio.</p></div><div className="fp-actions">{tab==='products'&&rights?.fillings&&<button disabled={busy} onClick={()=>open('fillings')}>Gerenciar recheios</button>}{tab==='products'&&rights?.create&&<button className="fp-primary" disabled={busy||!snapshot.categories.some(c=>c.active&&!c.parentId)} onClick={()=>open('new')}>＋ Novo produto</button>}{isExtra&&rights?.create&&<button className="fp-primary" disabled={busy} onClick={()=>open('new')}>＋ Novo acréscimo</button>}</div></div>
    <nav className="fp-tabs" aria-label="Seções de Produtos">{[['products','Produtos'],['menu','Cardápio'],['extras','Acréscimos']].filter(([id])=>tabs.includes(id)).map(([id,label])=><button key={id} disabled={busy} aria-current={tab===id?'page':undefined} onClick={()=>switchTab(id)}>{label}</button>)}</nav>
    {loading?<p role="status">Carregando {isMenu?'cardápio':isExtra?'acréscimos':'produtos'}…</p>:error?<div className="fp-panel"><p role="alert" className="fp-error">{error}</p><button onClick={reload}>Consultar novamente</button></div>:!snapshot?<p role="alert">Consulta não confirmada.</p>:<>
    {isMenu&&<div className="fp-notice">Disponibilidade por unidade. Atualização automática a cada 10 segundos enquanto a aba estiver visível. Itens bloqueados até o próximo expediente são liberados na abertura de um novo Caixa. O bloqueio de venda no PDV será integrado em etapa posterior.</div>}
    {!isMenu&&!isExtra&&!snapshot.categories.some(c=>c.active&&!c.parentId)&&<div className="fp-notice">Cadastre uma categoria ativa em Configurações → Categorias antes de criar produtos.</div>}
    <div className="fp-indicators">{counts.map(([id,label,n])=><button key={id} className="fp-stat" aria-pressed={filters.status===id} onClick={()=>setFilter('status',id)}><span>{label}</span><strong>{n}</strong></button>)}</div>
    {isMenu&&refreshing&&<p role="status">Atualizando cardápio…</p>}
    {notice&&<p className="fp-success" role="status">{notice}</p>}
    <div className="fp-panel"><div className="fp-filter"><label>Pesquisar<input value={filters.search} onChange={e=>setFilter('search',e.target.value)} placeholder="Nome ou código"/></label>
      {isMenu&&<><label>Itens<select value={menuKind} onChange={e=>{setMenuKind(e.target.value);setFilters(initialFilters);setPage(1)}}><option value="product">Produtos</option><option value="extra">Acréscimos</option></select></label>{menuKind==='product'&&<label>Categoria<select value={filters.category} onChange={e=>setFilter('category',e.target.value)}><option value="">Todas</option>{[...new Set(rows.map(p=>p.category).filter(Boolean))].sort().map(c=><option key={c}>{c}</option>)}</select></label>}</>}
      {!isMenu&&!isExtra&&<><label>Categoria<select value={filters.category} onChange={e=>setFilter('category',e.target.value)}><option value="">Todas</option>{selectOptions(snapshot.categories.filter(c=>!c.parentId))}</select></label>
      {filters.category&&snapshot.categories.some(c=>c.parentId===filters.category)&&<label>Subcategoria<select value={filters.subcategory} onChange={e=>setFilter('subcategory',e.target.value)}><option value="">Todas</option>{selectOptions(snapshot.categories.filter(c=>c.parentId===filters.category))}</select></label>}
      <label>Recheio<select value={filters.filling} onChange={e=>setFilter('filling',e.target.value)}><option value="">Todos</option>{selectOptions(snapshot.fillings)}</select></label></>}
      <label>Situação<select value={filters.status} onChange={e=>setFilter('status',e.target.value)}>{counts.map(([id,label])=><option value={id} key={id}>{id==='all'?'Todas':label}</option>)}</select></label>
      <label>Ordenar por<select value={filters.sort} onChange={e=>setFilter('sort',e.target.value)}><option value="code">Código</option><option value="name">Nome</option><option value="price">Preço</option></select></label><button aria-label="Alternar direção da ordenação" onClick={()=>setFilter('ascending',!filters.ascending)}>{filters.ascending?'↑':'↓'}</button>
      <div className="fp-view" aria-label="Visualização"><button aria-pressed={view==='list'} onClick={()=>setView('list')}>Lista</button><button aria-pressed={view==='cards'} onClick={()=>setView('cards')}>Cards</button></div><button onClick={()=>{setFilters(initialFilters);setPage(1)}}>Limpar filtros</button><button disabled={busy||refreshing} onClick={reload}>Atualizar</button></div>
      <ProductRows {...{result,listed,view,kind:isExtra||isMenu&&menuKind==='extra'?'extras':'products',operational:isMenu,tools,size,setSize,setPage}}/>
    </div></>}
    {modal&&snapshot&&(modal.type==='availability'?<AvailabilityEditor record={modal.record} rights={snapshot.rights} stale={modal.revision!==snapshot.revision} busy={busy||refreshing} close={close} save={value=>mutate(signal=>menuApi.availability(modal.record.id,modal.revision,modal.record.kind,value,signal))}/>:['new','edit'].includes(modal.type)?<Editor snapshot={snapshot} record={modal.record} busy={busy} close={close} save={value=>mutate(signal=>modal.type==='new'?selectedApi.create(modal.revision,value,signal):selectedApi.edit(modal.record.id,modal.revision,value,signal))}/>:modal.type==='fillings'?<FillingEditor snapshot={snapshot} busy={busy} close={close} save={(id,value)=>mutate(signal=>api.filling(id,modal.revision,value,signal))}/>:<Modal title={modal.record.active?'Inativar cadastro':'Reativar cadastro'} onClose={close}><div className="fp-dialog-body"><p>{modal.record.name} · {money(modal.record.priceCents)}. Código preservado; reativar não libera a disponibilidade.</p></div><footer><button disabled={busy} onClick={close}>Cancelar</button><button className="fp-primary" disabled={busy} onClick={()=>mutate(signal=>selectedApi.status(modal.record.id,modal.revision,!modal.record.active,signal))}>{busy?'Salvando…':'Confirmar'}</button></footer></Modal>)}
  </section>
}
