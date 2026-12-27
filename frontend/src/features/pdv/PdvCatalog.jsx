/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvCatalog.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Shared PDV catalog presentation / PT: Apresentação compartilhada do catálogo PDV
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | FEAT | Operational availability in active catalog / Disponibilidade operacional no catálogo ativo
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Shared PDV catalog presentation / Apresentação compartilhada do catálogo PDV
 */
import {useEffect,useRef,useState} from 'react'
import {FiEdit2,FiGrid,FiList,FiPlus,FiSearch,FiChevronDown,FiChevronRight,FiArrowUp,FiChevronsUp,FiChevronsDown,FiArrowDown} from 'react-icons/fi'
import {money,statusText,codeLabel} from '../products/productDisplay.js'
import {available,filterProducts,groupProducts,contextualFilter} from './catalogModel.js'
const groupKey=(g,sub)=>JSON.stringify(sub===undefined?['category',g]:['detail',g,sub])
const categoryKey=key=>JSON.parse(key)[0]==='category'
export function usePdvCatalog({products,tabletUI=false,narrow=false,blocked=true,readOnly=true,showAvailability=readOnly,resetKey='',onAdd,onPersonalize,footer=null}){
  const search=useRef(null),catalogScroll=useRef(null)
  const [query,setQuery]=useState(''),[selectedCategory,setCategory]=useState(''),[selectedDetail,setDetail]=useState(''),[sort,setSort]=useState('category'),[layout,setLayout]=useState('cards')
  const [groupOverrides,setGroupOverrides]=useState([]),[searchCollapsed,setSearchCollapsed]=useState([])
  const [catalogPastTop,setCatalogPastTop]=useState(false)
  const returnCatalogTop=()=>catalogScroll.current?.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  useEffect(()=>{const key=e=>{if(e.key==='F2'&&!document.querySelector('dialog[open]')){e.preventDefault();search.current?.focus()}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[])
  const categories=[...new Set(products.filter(p=>p.active&&p.category).map(p=>p.category))]
  const category=categories.includes(selectedCategory)?selectedCategory:''
  const context=contextualFilter(category?products.filter(p=>p.active&&p.category===category):[])
  const details=context.values
  const detail=details.includes(selectedDetail)?selectedDetail:''
  if(selectedCategory!==category){setCategory(category);setDetail('')}else if(selectedDetail!==detail)setDetail(detail)
  // EN: Filter changes return to the first result; cart changes do not. PT: Filtros voltam ao início; mudanças no pedido não.
  useEffect(()=>{if(catalogScroll.current){catalogScroll.current.scrollTop=0;setCatalogPastTop(false)}},[query,category,detail,sort,layout,resetKey])
  const rows=filterProducts(products,{query,category,detail,sort})
  const grouped=sort==='category'?groupProducts(rows,products):null
  // EN: Search opens matching groups without overwriting the normal browsing state.
  // PT: Pesquisa abre os grupos encontrados sem sobrescrever o estado normal de navegação.
  const searching=!!query.trim()
  const isCollapsed=key=>searching?searchCollapsed.includes(key):categoryKey(key)!==groupOverrides.includes(key)
  const toggleGroup=key=>{const set=searching?setSearchCollapsed:setGroupOverrides;set(old=>old.includes(key)?old.filter(x=>x!==key):[...old,key])}
  const allGroups=searching?(grouped??[]):groupProducts(filterProducts(products),products)
  const allKeys=allGroups.flatMap(g=>[groupKey(g.key),...g.details.map(sub=>groupKey(g.key,sub.key))])
  const allExpanded=allKeys.length>0&&allKeys.every(key=>!isCollapsed(key))
  const toggleAll=()=>{if(searching)setSearchCollapsed(allExpanded?allKeys:[]);else setGroupOverrides(allExpanded?allKeys.filter(key=>!categoryKey(key)):allKeys.filter(categoryKey))}
  const openGroups=keys=>{if(searching)setSearchCollapsed(old=>old.filter(key=>!keys.includes(key)));else setGroupOverrides(old=>[...old.filter(key=>!keys.includes(key)),...keys.filter(categoryKey)])}
  const selectCategory=value=>{setCategory(value);setDetail('');if(value)openGroups([groupKey(value)])}
  const selectDetail=value=>{setDetail(value);if(category&&value){const visible=groupProducts(filterProducts(products,{category,detail:value}),products);openGroups(visible.flatMap(g=>[groupKey(g.key),...g.details.map(sub=>groupKey(g.key,sub.key))]))}}
  const updateQuery=value=>{setSearchCollapsed([]);setQuery(value)}
  const catalogSearch=<label className="pdv-search"><FiSearch/><input ref={search} aria-label="Pesquisar produto ou código" placeholder="Pesquisar produto ou código · F2" value={query} onChange={e=>updateQuery(e.target.value)}/></label>
  const catalogViews=<div className="pdv-step"><button aria-label="Cards" aria-pressed={layout==='cards'} onClick={()=>setLayout('cards')}><FiGrid/></button><button aria-label="Lista compacta" aria-pressed={layout==='list'} onClick={()=>setLayout('list')}><FiList/></button></div>
  const catalogCategories=<div className="pdv-tabs" aria-label="Categorias">{['',...categories].map(c=><button key={c} aria-pressed={c===category} onClick={()=>selectCategory(c)}>{c||'Todos'}</button>)}</div>
  // EN: Shared stable filter slot and native sort menu. PT: Espaço estável de filtro e ordenação nativa compartilhados.
  const detailLabel=context.label
  const tabletDetail=<div className="pdv-context-slot">{details.length>0&&<select aria-label={detailLabel} title={`${detailLabel}: ${detail||'Todos'}`} value={detail} onChange={e=>selectDetail(e.target.value)}><option value="">{detailLabel}: Todos</option>{details.map(x=><option key={x} value={x}>{detailLabel}: {x}</option>)}</select>}</div>
  const sortOptions=<><option value="category">Por categoria</option><option value="name">Alfabética</option><option value="code">Código</option></>
  const catalogSort=<label className="pdv-sort-control" title={`Ordenar: ${{category:'Por categoria',name:'Alfabética',code:'Código'}[sort]}`}><span className="pdv-sort-face" aria-hidden="true"><span className="pdv-sort-icon"><FiArrowDown/><FiArrowUp/></span><span className="pdv-sort-text">Ordenar</span></span><select aria-label="Ordenar" value={sort} onChange={e=>setSort(e.target.value)}>{sortOptions}</select></label>
  const groupToggle=grouped?.length>0&&<button className="pdv-group-toggle" aria-label={allExpanded?'Recolher tudo':'Expandir tudo'} title={allExpanded?'Recolher tudo':'Expandir tudo'} onClick={toggleAll}>{allExpanded?<FiChevronsUp aria-hidden="true"/>:<FiChevronsDown aria-hidden="true"/>}</button>
  const topButton=<button className="pdv-catalog-top" aria-label="Voltar ao topo dos produtos" title="Voltar ao topo dos produtos" onClick={returnCatalogTop}><FiArrowUp/></button>
  const renderProducts=products=><div className={'pdv-products '+(layout==='list'?'pdv-list':'')}>
    {products.map(p=>{const ProductBody=tabletUI||readOnly?'div':'button';return <article key={p.id} className={'pdv-product '+(!available(p)?'pdv-unavailable':'')}><ProductBody className="pdv-product-add" {...(tabletUI||readOnly?{}:{disabled:blocked||!available(p),'aria-label':'Adicionar '+p.name,onClick:()=>onAdd(p.id)})}><small className="pdv-product-code">#{codeLabel(p.code)}</small><strong className="pdv-product-name" title={p.name}>{p.name}</strong>{p.brand&&<small className="pdv-product-detail" title={`${p.brand} · ${p.flavor} · ${p.volume}`}>{p.brand} · {p.flavor} · {p.volume}</small>}<span className="pdv-product-price">{money(p.priceCents)}</span>{!available(p)?<small className="pdv-error">{statusText(p)}</small>:showAvailability?<small className="pdv-product-status">{statusText(p)}</small>:null}</ProductBody>{readOnly?null:tabletUI?<div className="pdv-product-tools"><button className="pdv-icon" aria-label={'Personalizar '+p.name} title="Personalizar produto" disabled={blocked||!available(p)} onClick={()=>onPersonalize(p.id)}><FiEdit2/></button><button className="pdv-product-plus pdv-primary" aria-label={'Adicionar '+p.name} title="Adicionar ao pedido" disabled={blocked||!available(p)} onClick={()=>onAdd(p.id)}><FiPlus/></button></div>:<button className="pdv-icon" aria-label={'Personalizar '+p.name} title="Personalizar produto" disabled={blocked||!available(p)} onClick={()=>onPersonalize(p.id)}><FiEdit2/></button>}</article>})}{!products.length&&<p>Nenhum produto encontrado.</p>}</div>
  const catalogProducts=grouped?.length?<div className="pdv-catalog-groups">{grouped.map(g=>{const key=groupKey(g.key),open=!isCollapsed(key);return <section key={g.key} className="pdv-catalog-group"><h3 className="pdv-catalog-group-title"><button aria-expanded={open} onClick={()=>toggleGroup(key)}>{open?<FiChevronDown aria-hidden="true"/>:<FiChevronRight aria-hidden="true"/>}<span>{g.label}</span></button></h3>{open&&g.details.map(sub=>{const subKey=groupKey(g.key,sub.key),subOpen=!isCollapsed(subKey);return <section key={sub.key} className="pdv-catalog-subgroup"><h4 className="pdv-catalog-subgroup-title"><button aria-expanded={subOpen} onClick={()=>toggleGroup(subKey)}>{subOpen?<FiChevronDown aria-hidden="true"/>:<FiChevronRight aria-hidden="true"/>}<span>{sub.label}</span></button></h4>{subOpen&&renderProducts(sub.rows)}</section>})}</section>})}</div>:renderProducts(rows)
  const resetCatalog=()=>{setGroupOverrides([]);updateQuery('');setCategory('');setDetail('');setLayout('cards')}
  const catalogView=<section className="pdv-card pdv-catalog" aria-label="Catálogo PDV"><div className="pdv-catalog-head pdv-tablet-catalog-head"><h2>Produtos</h2>{catalogSearch}{catalogViews}{(readOnly||!tabletUI||!narrow)&&catalogPastTop&&topButton}</div><div ref={catalogScroll} className="pdv-catalog-scroll" onScroll={e=>setCatalogPastTop(e.currentTarget.scrollTop>160)}><div className="pdv-tablet-filters"><div className="pdv-category-row">{catalogCategories}<div className="pdv-filter-pair">{tabletDetail}{catalogSort}{groupToggle}</div></div></div>{catalogProducts}{footer}</div></section>
  return {catalogView,catalogPastTop,topButton,resetCatalog}
}
