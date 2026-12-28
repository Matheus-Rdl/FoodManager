/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvPresentation.jsx
 * @module Frontend
 * @layer UI
 * @description EN: PDV preview dialogs / PT: Diálogos da prévia do PDV
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.3 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-24 | 0.1.2 | Matheus Rodrigues | FEAT | Checkout preview refinements and collapsible extras / Refinamentos do recebimento e acréscimos recolhíveis
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | FIX | Full viewport sheet and compact cart / Tela integral e carrinho compacto
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Preview dialogs / Diálogos da prévia
 */
import {useState} from 'react'
import {CashDialog} from '../cash/CashPresentation.jsx'
import {available,canOperate,methods,money,paid,parseCents,rights,total,unit} from './previewModel.js'

// EN: Keep original snapshots visible during editing. PT: Mostrar snapshots originais durante edição.
export function Personalize({state,product,line,onSave,onClose,fixedQuantity=false,blocked=false}){
  const [qty,setQty]=useState(line?line.qty:1)
  const [extras,setExtras]=useState(()=>{const result={};for(const e of line?.extras??[])result[e.id]=(result[e.id]??0)+e.qty;return result})
  const [removal,setRemoval]=useState(line?.removal??'')
  const [note,setNote]=useState(line?.note??'')
  const base=line?.price??product.priceCents
  const extraTotal=state.extras.reduce((sum,e)=>{let left=extras[e.id]??0;let value=0;for(const prev of line?.extras.filter(x=>x.id===e.id)??[]){const keep=Math.min(left,prev.qty);value+=keep*prev.price;left-=keep}return sum+value+left*e.priceCents},0)
  const valid=!blocked&&canOperate(state)&&Number.isInteger(qty)&&qty>0&&qty<=(line?.qty??999)&&Object.entries(extras).every(([id,q])=>{const old=(line?.extras??[]).filter(e=>e.id===id).reduce((a,e)=>a+e.qty,0);return q<=old||available(state.extras.find(e=>e.id===id))})&&(line||available(product))
  return <CashDialog title={line?'Editar item':'Personalizar produto'} onClose={onClose}>
    <div className="pdv-split"><strong>{product.name}</strong><strong>{money(base)}</strong></div>
    {product.category!=='Bebidas'&&<details className="pdv-extras"><summary>Acréscimos por unidade <small>(Selecionados: {Object.values(extras).reduce((sum,q)=>sum+q,0)})</small></summary><div className="pdv-extras-list">{state.extras.filter(e=>e.active||(extras[e.id]??0)>0).map(e=><div key={e.id} className="pdv-split"><span>{e.name}<small>{available(e)?` + ${money(e.priceCents)}`:' · Indisponível'}</small></span><div className="pdv-step"><button type="button" aria-label={'Reduzir '+e.name} disabled={!(extras[e.id]>0)} onClick={()=>setExtras({...extras,[e.id]:(extras[e.id]??0)-1})}>−</button><span>{extras[e.id]??0}</span><button type="button" aria-label={'Aumentar '+e.name} disabled={!available(e)||(extras[e.id]??0)>=999} onClick={()=>setExtras({...extras,[e.id]:(extras[e.id]??0)+1})}>+</button></div></div>)}</div></details>}
    <label>Retirar ingredientes<input value={removal} maxLength={500} onChange={e=>setRemoval(e.target.value)} placeholder="Ex.: sem cebola"/></label><small>Sem redução de preço.</small>
    <label>Observações<textarea value={note} maxLength={500} onChange={e=>setNote(e.target.value)}/></label>
    {fixedQuantity?<p>Personalização de todas as {qty} unidade(s) deste item.</p>:<label>{line?'Unidades a personalizar':'Quantidade'}<input type="number" min="1" max={line?.qty??999} step="1" value={qty} onChange={e=>setQty(Number(e.target.value))}/></label>}
    <div className="pdv-split"><strong>Subtotal estimado</strong><strong>{money((base+extraTotal)*qty)}</strong></div>
    <div className="pdv-actions"><button type="button" onClick={onClose}>Cancelar</button><button type="button" className="pdv-primary" disabled={!valid} onClick={()=>onSave({qty,extras,removal,note})}>{line?'Salvar personalização':'Adicionar ao pedido'}</button></div>
  </CashDialog>
}
export function Payment({state,order,onPay,onClose}){
  const [method,setMethod]=useState('Dinheiro'),[amount,setAmount]=useState(null),[tender,setTender]=useState(''),[checked,setChecked]=useState(false),[terminal,setTerminal]=useState('MQ-01')
  // EN: An untouched amount follows the balance; a deliberate edit, including blank, is validated.
  // PT: Valor não editado acompanha o saldo; edição deliberada, inclusive vazia, é validada.
  const remaining=total(order)-paid(order), amountText=amount??(remaining/100).toFixed(2).replace('.',','), value=amount===null?remaining:parseCents(amountText), received=tender.trim()?parseCents(tender):value
  const valid=rights(state.role).pay&&canOperate(state)&&value!==null&&value>0&&value<=remaining&&(method==='Dinheiro'?received!==null&&received>=value:checked)
  return <CashDialog title={'Receber pagamento · #'+String(order.id).padStart(3,'0')} onClose={onClose}>
    <small>Simulação — não realize cobrança real.{order.mode==='delivery'?' Taxa de entrega não calculada.':''}</small><div className="pdv-split"><span>Total {money(total(order))}</span><span>Recebido {money(paid(order))}</span></div><div className="pdv-total">Restante <strong>{money(remaining)}</strong></div>
    {order.payments.map((p,i)=><div className="pdv-split" key={i}><span>{p.method}{p.terminal?' · '+p.terminal:''}</span><strong>{money(p.amount)}</strong></div>)}
    {remaining>0&&<><div className="pdv-choices">{methods.map(m=><button key={m} aria-pressed={method===m} onClick={()=>{setMethod(m);setChecked(false);setTender('')}}>{m}</button>)}</div>
    <label>Valor deste pagamento (R$)<input inputMode="decimal" value={amountText} onChange={e=>{setAmount(e.target.value);setChecked(false)}}/></label>
    {method==='Dinheiro'?<><label>Valor entregue (R$)<input inputMode="decimal" value={tender} placeholder="Valor deste pagamento" onChange={e=>setTender(e.target.value)}/></label><div className="pdv-split"><span>Troco</span><strong>{received!==null&&value!==null&&received>=value?money(received-value):'—'}</strong></div></>:<>{method!=='Pix'&&<label>Maquininha<select value={terminal} onChange={e=>{setTerminal(e.target.value);setChecked(false)}}>{['MQ-01','MQ-02','MQ-03','MQ-04'].map(m=><option key={m}>{m}</option>)}</select></label>}<label className="pdv-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{method==='Pix'?'Recebimento Pix conferido (simulação)':'Aprovação na maquininha conferida (simulação)'}</label></>}
    <button className="pdv-primary" disabled={!valid} onClick={()=>{onPay({id:order.id,method,amount:value,tendered:received,checked,terminal});setAmount(null);setTender('');setChecked(false)}}>Registrar pagamento</button></>}
    <button onClick={onClose}>{remaining?'Voltar ao PDV · saldo pendente':'Voltar ao PDV'}</button>
  </CashDialog>
}
export function CartLines({draft,state,act,onEdit,compact=false}){return <>{draft.lines.length===0&&<p className="pdv-empty">Nenhum produto selecionado.</p>}{draft.lines.map(l=><article className={'pdv-line'+(compact?' pdv-line-compact':'')} key={l.id}><div className="pdv-split pdv-line-heading"><strong>{l.name}</strong><div className="pdv-step pdv-line-actions"><button className="pdv-icon" aria-label={'Editar '+l.name} title="Editar personalização" disabled={!canOperate(state)} onClick={()=>onEdit(l.id)}><Pencil/></button><button className="pdv-icon" aria-label={'Remover '+l.name} title="Remover item" disabled={!canOperate(state)} onClick={()=>act('remove',{id:l.id})}><Trash/></button></div></div><small className="pdv-line-unit">{money(unit(l))} / un.</small>{l.extras.map(e=><small key={e.id+':'+e.price}>+ {e.qty} × {e.name} ({money(e.price)})</small>)}{l.removal&&<small>Retirar: {l.removal}</small>}{l.note&&<small>Obs.: {l.note}</small>}{(!available(state.products.find(p=>p.id===l.productId))||l.extras.some(e=>!available(state.extras.find(p=>p.id===e.id))))&&<span className="pdv-error">Indisponível — revise este item</span>}<div className="pdv-split pdv-line-summary"><div className="pdv-step pdv-line-quantity"><button aria-label={'Diminuir '+l.name} disabled={!canOperate(state)||l.qty<=1} onClick={()=>act('less',{id:l.id})}>−</button><strong>{l.qty}</strong><button aria-label={'Adicionar unidade de '+l.name} disabled={!canOperate(state)} onClick={()=>act('more',{id:l.id})}>+</button></div><strong className="pdv-line-total">{money(unit(l)*l.qty)}</strong></div></article>)}</>}
import {FiEdit2 as Pencil,FiTrash2 as Trash} from 'react-icons/fi'
