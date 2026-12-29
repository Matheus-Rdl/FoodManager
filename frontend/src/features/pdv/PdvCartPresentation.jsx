/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvCartPresentation.jsx
 * @module PDV
 * @layer UI
 * @description EN: Authoritative cart presentation / PT: Apresentação do carrinho autoritativo
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FIX | Compact optional personalization / Personalização compacta opcional
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Cart and personalization / Carrinho e personalização
 */
import {Fragment,useState} from 'react'
import {FiEdit2,FiTrash2} from 'react-icons/fi'
import {CashDialog} from '../cash/CashPresentation.jsx'
import {money} from '../products/productDisplay.js'
import {available} from './catalogModel.js'
// EN: Render server amounts, never derive authoritative prices in the UI.
// PT: Renderizar valores do servidor, nunca derivar preços autoritativos na interface.
export function IntegratedLines({draft,blocked,act,onEdit}){
  return <>{!draft.lines.length&&<p className="pdv-empty">Nenhum produto selecionado.</p>}{draft.lines.map(l=><article className="pdv-line pdv-line-compact" key={l.id}>
    <div className="pdv-split pdv-line-heading"><strong>{l.name}</strong><div className="pdv-step pdv-line-actions"><button className="pdv-icon" aria-label={'Editar '+l.name} disabled={blocked} onClick={()=>onEdit(l)}><FiEdit2/></button><button className="pdv-icon" aria-label={'Remover '+l.name} disabled={blocked} onClick={()=>act('remove',{lineId:l.id})}><FiTrash2/></button></div></div>
    <small className="pdv-line-unit">{money(l.unitCents)} / un.</small>{l.extras.map(e=><small key={e.id+':'+e.priceCents}>+ {e.qty} × {e.name} ({money(e.priceCents)})</small>)}{l.removal&&<small>Retirar: {l.removal}</small>}{l.note&&<small>Obs.: {l.note}</small>}
    {l.blocked&&<small className="pdv-error">Indisponível — revise este item</small>}{l.priceChanged&&<small>Preço anterior preservado · novas unidades usam o preço vigente.</small>}
    <div className="pdv-split pdv-line-summary"><div className="pdv-step pdv-line-quantity"><button aria-label={'Diminuir '+l.name} disabled={blocked||l.qty<=1} onClick={()=>act('decrease',{lineId:l.id,qty:1})}>−</button><strong>{l.qty}</strong><button aria-label={'Adicionar unidade de '+l.name} disabled={blocked||l.blocked} onClick={()=>act('increase',{lineId:l.id,qty:1})}>+</button></div><strong className="pdv-line-total">{money(l.lineCents)}</strong></div>
  </article>)}</>
}
export function IntegratedPersonalize({product,line,extras,blocked,localBlocked=blocked,onSave,onClose,compact=false}){
  const [qty,setQty]=useState(line?.qty??1),[removal,setRemoval]=useState(line?.removal??''),[note,setNote]=useState(line?.note??'')
  const [selected,setSelected]=useState(()=>Object.fromEntries([...new Set((line?.extras??[]).map(e=>e.id))].map(id=>[id,line.extras.filter(e=>e.id===id).reduce((s,e)=>s+e.qty,0)])))
  const options=[...extras,...(line?.extras??[]).filter((e,i,a)=>!extras.some(x=>x.id===e.id)&&a.findIndex(x=>x.id===e.id)===i).map(e=>({...e,active:false}))]
  const payload=Object.entries(selected).filter(([,qty])=>qty>0).map(([id,qty])=>({id,qty}))
  const count=payload.reduce((s,e)=>s+e.qty,0),prepared=(line?.productKind??product?.productKind)==='prepared'
  const valid=!blocked&&Number.isSafeInteger(qty)&&qty>0&&qty<=(line?.qty??999)&&(!payload.length||prepared)&&payload.length<=20&&count<=99&&(line||available(product))&&!/\p{Cc}/u.test(removal+note)
  const Content=compact?'div':Fragment;
  return <CashDialog title={line?'Editar item':'Personalizar produto'} onClose={onClose}><Content {...(compact?{className:'fm-personal-compact'}:{})}>
    <div className="pdv-split"><strong>{line?.name??product?.name}</strong><strong>{money(line?.baseCents??product?.priceCents)}</strong></div>
    {prepared&&<details className="pdv-extras"><summary>Acréscimos por unidade ({count})</summary><div className="pdv-extras-list">{options.map(e=><div key={e.id} className="pdv-split"><span>{e.name}<small>{available(e)?' · vigente '+money(e.priceCents):' · Indisponível'}</small>{line?.extras.filter(x=>x.id===e.id).map(x=><small key={x.priceCents}>{x.qty} × {money(x.priceCents)} preservado(s)</small>)}</span><div className="pdv-step"><button aria-label={'Reduzir '+e.name} disabled={blocked||!selected[e.id]} onClick={()=>setSelected(v=>({...v,[e.id]:v[e.id]-1}))}>−</button><span>{selected[e.id]??0}</span><button aria-label={'Aumentar '+e.name} disabled={blocked||!available(e)||count>=99||(!selected[e.id]&&payload.length>=20)} onClick={()=>setSelected(v=>({...v,[e.id]:(v[e.id]??0)+1}))}>+</button></div></div>)}</div></details>}
    <label>Retirar ingredientes<input disabled={localBlocked} maxLength={500} value={removal} onChange={e=>setRemoval(e.target.value)}/></label><small>Sem redução de preço.</small>
    <label>Observações do item<textarea disabled={localBlocked} maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
    <label>{line?'Unidades a personalizar':'Quantidade'}{compact?<div className="pdv-step"><button type="button" aria-label="Diminuir quantidade" disabled={blocked||qty<=1} onClick={()=>setQty(n=>n-1)}>−</button><input aria-label={line?'Unidades a personalizar':'Quantidade'} disabled={localBlocked} type="number" min="1" max={line?.qty??999} value={qty} onChange={e=>setQty(Number(e.target.value))}/><button type="button" aria-label="Aumentar quantidade" disabled={blocked||qty>=(line?.qty??999)} onClick={()=>setQty(n=>n+1)}>+</button></div>:<input disabled={localBlocked} type="number" min="1" max={line?.qty??999} value={qty} onChange={e=>setQty(Number(e.target.value))}/>}</label>
    <small>O servidor confirmará os valores. Os preços anteriores das unidades mantidas não serão alterados.</small>
    <div className="pdv-actions"><button onClick={onClose}>Cancelar</button><button className="pdv-primary" disabled={!valid} onClick={()=>onSave({qty,extras:payload,removal,note})}>{line?'Salvar personalização':'Adicionar ao pedido'}</button></div>
  </Content></CashDialog>
}
