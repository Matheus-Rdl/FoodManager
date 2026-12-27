/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/OrdersQaEdit.jsx
 * @module Pedidos
 * @layer UI
 * @description EN: Same-order editing preview / PT: Prévia de edição do mesmo pedido
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | INIT | Orders UI / Interface de Pedidos
 */
import {useState} from 'react'
import {numberLabel} from './ordersView.js'
export default function OrdersQaEdit({order,onSave,onCancel,blocked}){
  const [quantities,setQuantities]=useState(()=>order.items.map(l=>String(l.qty))),[reason,setReason]=useState('')
  const valid=reason.trim()&&quantities.every(q=>/^\d+$/.test(q)&&Number(q)>=1&&Number(q)<=99)
  return <section className="fm-orders-edit" aria-label={'Editando '+numberLabel(order.number)}><h2>Editando {numberLabel(order.number)} · PDV QA</h2><p>Mesmo pedido fictício. Os rascunhos anteriores permanecem preservados. Alteração completa pelo catálogo e regras financeiras serão integradas posteriormente.</p><form onSubmit={e=>{e.preventDefault();if(valid&&!blocked)onSave(quantities.map(Number),reason)}}>{order.items.map((l,i)=><label key={l.id}>{l.name}<input type="number" min="1" max="99" required value={quantities[i]} onChange={e=>setQuantities(old=>old.map((q,j)=>j===i?e.target.value:q))}/></label>)}<label>Justificativa<input required maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="pdv-primary" type="submit" disabled={!valid||blocked}>Salvar alteração fictícia</button><button type="button" onClick={onCancel}>Voltar sem salvar</button></form></section>
}
