/* ERP COMPANY — FOODMANAGER
 * @file src/features/products/ProductPresentation.jsx
 * @module Products
 * @layer UI
 * @description EN: Shared visual components / PT: Componentes visuais compartilhados
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Shared product presentation / Apresentação compartilhada de produtos
 */
import { useRef, useEffect, useId } from 'react'
import { codeLabel, money, statusText } from './productDisplay.js'
import { PAGE_SIZE_OPTIONS } from '../../utils/pagination.js'
import './products.css'
export const Chip=({p,operational=false})=><span className={'fp-chip '+(!p.active?'muted':operational&&p.availability!=='available'?'warning':'good')}>{operational?statusText(p):p.active?'Ativo':'Inativo'}</span>
export function Modal({title,children,onClose}) {
  const ref=useRef(null)
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>{if(d.open)d.close()}},[])
  return <dialog ref={ref} className="fp-dialog" aria-label={title} onCancel={e=>{e.preventDefault();onClose()}}><header><h2>{title}</h2><button type="button" className="fp-icon" aria-label="Fechar" onClick={onClose}>×</button></header>{children}</dialog>
}
export function Actions({p,access,kind,open}) {
  const triggerRef=useRef(null), menuRef=useRef(null), menuId=useId()
  const canEdit=access.edit ?? access.manage
  const canStatus=p.active?(access.disable ?? access.manage):(access.enable ?? access.manage)
  const canOpen=canStatus||access.history||(kind==='extras'&&p.active&&access.manage)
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
  if(!canOpen&&!canEdit)return null
  return <div className="fp-actions">{canEdit&&<button className="fp-icon" title="Editar" aria-label={'Editar '+p.name} onClick={()=>open('edit',p,kind)}>✎</button>}
    {canOpen&&<><button ref={triggerRef} type="button" className="fp-icon" aria-label={'Mais ações de '+p.name} title="Mais ações" aria-expanded="false" aria-controls={menuId} popoverTarget={menuId} onClick={toggle}>⋮</button>
    <div ref={menuRef} id={menuId} popover="auto" className="fp-more-menu" role="group" aria-label={'Ações de '+p.name}>{access.history&&<button onClick={()=>choose('history')}>Histórico de preços</button>}{canStatus&&<button onClick={()=>choose('status')}>{p.active?'Inativar':'Reativar'}</button>}{kind==='extras'&&p.active&&access.manage&&<button onClick={()=>choose('availability')}>Disponibilidade</button>}</div></>}
  </div>
}

export function ProductRows({result,listed,view,kind,operational,tools,size,setSize,setPage}) {
  return <>
{result.rows.length===0?<div className="fp-empty">Nenhum registro encontrado.</div>:view==='list'?<div className="fp-table-wrap"><table><thead><tr><th>Código</th><th>{kind==='extras'?'Acréscimo':'Produto'}</th>{kind==='products'&&<th>Categoria / recheio</th>}<th>Preço</th><th>Situação</th><th>Ações</th></tr></thead><tbody>{result.rows.map(p=><tr key={p.id}><td className="fp-number">{codeLabel(p.code)}</td><td><strong>{p.name}</strong>{p.description&&<small>{p.description}</small>}</td>{kind==='products'&&<td>{p.category}{p.subcategory?' / '+p.subcategory:''}<small>{p.filling||[p.brand,p.flavor,p.volume].filter(Boolean).join(' · ')}</small></td>}<td className="fp-number">{money(p.priceCents)}</td><td><Chip p={p} operational={operational}/></td><td>{tools(p)}</td></tr>)}</tbody></table></div>:<div className="fp-cards">{result.rows.map(p=><article key={p.id}><div className="fp-card-top">{operational?<><span className="fp-code">{codeLabel(p.code)}</span><Chip p={p} operational/></>:<><div className="fp-card-meta"><span className="fp-code">{codeLabel(p.code)}</span><Chip p={p}/></div>{tools(p)}</>}</div><h3>{p.name}</h3><p>{p.category}{p.subcategory?' / '+p.subcategory:''}{p.filling?' · '+p.filling:''}</p>{p.description&&<small>{p.description}</small>}<strong className="fp-price">{money(p.priceCents)}</strong>{operational&&tools(p)}</article>)}</div>}
      <div className="fp-pagination"><span>{result.first}–{result.last} de {listed.length}</span><label>Por página<select value={size} onChange={e=>{setSize(Number(e.target.value));setPage(1)}}>{PAGE_SIZE_OPTIONS.map(n=><option key={n}>{n}</option>)}</select></label><button aria-label="Página anterior" disabled={result.page<=1} onClick={()=>setPage(result.page-1)}>‹</button><span>{result.page} / {result.pageCount}</span><button aria-label="Próxima página" disabled={result.page>=result.pageCount} onClick={()=>setPage(result.page+1)}>›</button></div>
  </>
}
