/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/OrdersQaEdit.jsx
 * @module Pedidos
 * @layer UI
 * @description EN: Same-order editing preview / PT: Prévia de edição do mesmo pedido
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.4
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.4 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-27 | 0.1.3 | Matheus Rodrigues | FIX | Approved edit layout / Layout de edição aprovado
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Payments visual QA / QA visual de Pagamentos
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | INIT | Orders UI / Interface de Pedidos
 */
import {useState} from 'react'
import {CashDialog} from '../cash/CashPresentation.jsx'
import {money,available,filterProducts,unit,total} from '../pdv/previewModel.js'
import {Personalize} from '../pdv/PdvPresentation.jsx'
import {FiEdit2} from 'react-icons/fi'
import {resolveOrderEdit,resolveEditLine,due,net,balance} from '../payments/paymentsQaModel.js'
import '../payments/paymentsQa.css'
import {modalities,numberLabel} from './ordersView.js'
function LegacyEdit({order,onSave,onCancel,blocked,financial=false}){
  const [quantities,setQuantities]=useState(()=>order.items.map(l=>String(l.qty))),[reason,setReason]=useState('')
  const validQuantities=quantities.every(q=>/^\d+$/.test(q)&&Number(q)>=1&&Number(q)<=99)
  const gross=financial&&validQuantities?order.items.reduce((n,l,i)=>n+l.totalCents/l.qty*Number(quantities[i]),0):null
  const discountConflict=financial&&gross!==null&&gross<(order.discountCents??0)
  const valid=reason.trim()&&validQuantities&&!discountConflict
  return <section className="fm-orders-edit" aria-label={'Editando '+numberLabel(order.number)}><h2>Editando {numberLabel(order.number)} · Pedidos QA</h2><p>Mesmo pedido fictício. Os rascunhos anteriores permanecem preservados. {financial?'O saldo será recalculado sem apagar recebimentos.':'Alteração completa pelo catálogo e regras financeiras serão integradas posteriormente.'}</p><form onSubmit={e=>{e.preventDefault();if(valid&&!blocked)onSave(quantities.map(Number),reason)}}>{order.items.map((l,i)=><label key={l.id}>{l.name}<input type="number" min="1" max="99" required value={quantities[i]} onChange={e=>setQuantities(old=>old.map((q,j)=>j===i?e.target.value:q))}/></label>)}<label>Justificativa<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>{discountConflict&&<p role="alert">O valor dos itens ficou menor que o desconto registrado. Ajuste o desconto antes de editar.</p>}<button className="pdv-primary" type="submit" disabled={!valid||blocked}>Salvar alteração fictícia</button><button type="button" onClick={onCancel}>Voltar sem salvar</button></form></section>
}

// EN: Local edit buffer, separate from all PDV drafts. PT: Edição local, separada dos rascunhos do PDV.
function FinancialEdit({order:o,state,onSave,onCancel,blocked}){
 const [items,setItems]=useState(()=>o.lines.map(l=>({id:l.id,qty:l.qty}))),[note,setNote]=useState(o.note??''),[reason,setReason]=useState(''),[query,setQuery]=useState(''),[productId,setProductId]=useState(''),[catalogOpen,setCatalogOpen]=useState(false),[personalizing,setPersonalizing]=useState(null)
 const candidate=resolveOrderEdit(state,o,items,note),initial=JSON.stringify(o.lines.map(l=>({id:l.id,qty:l.qty}))),dirty=JSON.stringify(items)!==initial||note!==(o.note??'')
 const valid=!!candidate&&dirty&&reason.trim().length>0&&reason.trim().length<=500&&!blocked
 const change=(i,qty)=>setItems(old=>old.map((l,j)=>i===j?{...l,qty}:l))
 const products=filterProducts(state.products,{query}).filter(available)
 const close=()=>{if(!dirty||window.confirm('Descartar alterações não salvas?'))onCancel()}
 const add=()=>{if(!products.some(p=>p.id===productId))return;setItems(old=>[...old,{productId,qty:1}]);setProductId('');setQuery('');setCatalogOpen(false)}
 const showLine=item=>resolveEditLine(state,o,item)??(item.id!==undefined?o.lines.find(l=>l.id===item.id):{productId:item.productId,name:state.products.find(p=>p.id===item.productId)?.name??'Produto indisponível',price:state.products.find(p=>p.id===item.productId)?.priceCents??0,extras:[],note:'',removal:'',qty:item.qty})
 const personalLine=personalizing!==null&&items[personalizing]?showLine(items[personalizing]):null
 const personalProduct=personalLine&&state.products.find(p=>p.id===personalLine.productId)
 const savePersonal=values=>{if(blocked||personalizing===null)return;setItems(old=>old.map((item,i)=>i===personalizing?{...item,custom:{extras:values.extras,removal:values.removal,note:values.note}}:item));setPersonalizing(null)}
 return <><CashDialog title={'Editar pedido · '+numberLabel(o.id)} onClose={close}><form className="fm-payments-qa fm-edit-order" onSubmit={e=>{e.preventDefault();if(valid)onSave({items,note,reason})}}>
 <p className="fm-edit-context">{modalities[o.mode]} · {o.prep==='Entregue'?'Concluído':o.prep} · QA fictício</p>
 <div className="fm-edit-grid"><section className="fm-edit-card"><h3>Itens do pedido</h3><div className="fm-edit-lines">{items.map((item,i)=>{const l=showLine(item);return <article key={i} className="fm-edit-line"><div><strong>{l.name}</strong><small>{money(unit(l))} / un. · {money(unit(l)*item.qty)}</small>{l.extras.map((e,j)=><small key={j}>+ {e.qty} × {e.name}</small>)}{l.removal&&<small>Retirar: {l.removal}</small>}{l.note&&<small>{l.note}</small>}</div><div className="fm-edit-qty"><button type="button" aria-label={'Personalizar '+l.name} title="Personalizar produto" disabled={blocked||!state.products.some(p=>p.id===l.productId)} onClick={()=>setPersonalizing(i)}><FiEdit2 aria-hidden="true"/></button><button type="button" aria-label={'Diminuir '+l.name} disabled={item.qty<=1||blocked} onClick={()=>change(i,item.qty-1)}>−</button><span>{item.qty}</span><button type="button" aria-label={'Aumentar '+l.name} disabled={item.qty>=99||blocked} onClick={()=>change(i,item.qty+1)}>+</button><button type="button" className="fm-edit-remove" aria-label={'Remover '+l.name} disabled={blocked} onClick={()=>setItems(old=>old.filter((_,j)=>j!==i))}>×</button></div></article>})}{!items.length&&<p role="status">Inclua ao menos um produto ou utilize o cancelamento do pedido.</p>}</div>
 <div className="fm-pay-fields"><button type="button" aria-expanded={catalogOpen} onClick={()=>setCatalogOpen(v=>!v)} disabled={blocked}>{catalogOpen?'Fechar catálogo':'+ Adicionar produto'}</button>{catalogOpen&&<><label>Pesquisar produto<input value={query} onChange={e=>{setQuery(e.target.value);setProductId('')}} disabled={blocked}/></label><label>Produto<select value={productId} onChange={e=>setProductId(e.target.value)} disabled={blocked}><option value="">Selecione</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} · {money(p.priceCents)}</option>)}</select></label><button type="button" disabled={blocked||!productId||items.length>=500} onClick={add}>Adicionar ao pedido</button></>}<label>Observações gerais<textarea placeholder="Observação para a cozinha" value={note} maxLength={500} onChange={e=>setNote(e.target.value)} disabled={blocked}/></label></div></section>
 <section className="fm-edit-card fm-edit-summary"><div className="fm-pay-summary"><h3>Resumo da alteração</h3><div><span>Total anterior</span><strong>{money(due(o))}</strong></div><div><span>Subtotal dos itens</span><strong>{candidate?money(total(candidate)):'—'}</strong></div><div><span>Desconto atual</span><strong>{money(o.discount??0)}</strong></div><div className="fm-edit-total"><span>Novo total</span><strong>{candidate?money(due(candidate)):'—'}</strong></div><div><span>Já recebido (líquido)</span><strong>{money(net(o))}</strong></div>{candidate&&<div className="fm-edit-balance" data-balance={balance(candidate)<0?'refund':balance(candidate)>0?'due':'settled'}><span>{balance(candidate)<0?'Devolução pendente':balance(candidate)>0?'Saldo a receber':'Saldo regularizado'}</span>{balance(candidate)!==0&&<strong>{money(Math.abs(balance(candidate)))}</strong>}</div>}</div>
 {!candidate&&<p role="alert">Revise os itens, a disponibilidade e o desconto existente.</p>}{blocked&&<p role="alert">Alteração bloqueada neste cenário.</p>}
 <div className="fm-pay-fields"><label>Justificativa *<textarea placeholder="Ex.: cliente pediu troca de sabor" required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)} disabled={blocked}/></label></div><p className="fm-edit-help">O número, a situação operacional e os pagamentos anteriores serão preservados. Nenhuma cobrança, devolução ou impressão automática.</p></section></div>
 <div className="fm-edit-actions"><button type="button" onClick={close}>Voltar sem salvar</button><button type="submit" className="pdv-primary" disabled={!valid}>Salvar alteração fictícia</button></div></form></CashDialog>{personalLine&&personalProduct&&<Personalize key={personalizing} state={state} product={personalProduct} line={personalLine} fixedQuantity blocked={blocked} onClose={()=>setPersonalizing(null)} onSave={savePersonal}/>}</>
}
export default function OrdersQaEdit(props){return props.financial?<FinancialEdit {...props}/>:<CashDialog title={'Editar pedido · '+numberLabel(props.order.number)} onClose={props.onCancel}><LegacyEdit {...props}/></CashDialog>}
