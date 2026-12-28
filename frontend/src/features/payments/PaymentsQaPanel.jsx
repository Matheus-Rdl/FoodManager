/* ERP COMPANY — FOODMANAGER
 * @file src/features/payments/PaymentsQaPanel.jsx
 * @module Pagamentos
 * @layer UI
 * @description EN: Shared synthetic payment and exception panel / PT: Painel compartilhado de recebimentos e exceções fictícias
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 */
import {useState} from 'react'
import {FiCreditCard,FiDollarSign,FiSmartphone,FiCheckCircle} from 'react-icons/fi'
import {CashDialog} from '../cash/CashPresentation.jsx'
import {money,methods,parseCents,profiles,total} from '../pdv/previewModel.js'
import {balance,due,net,permissions,refundLeft,terminals} from './paymentsQaModel.js'
import './paymentsQa.css'
const decimal=n=>(n/100).toFixed(2).replace('.',',')
const labels={'fin-receive':'Recebimento','fin-correct':'Correção da forma','fin-edit':'Edição','fin-discount':'Desconto / cortesia','fin-cancel':'Cancelamento','fin-refund':'Devolução'}
export default function PaymentsQaPanel({state,order:o,onClose,act,initialKind='receive'}){
 const [kind,setKind]=useState(initialKind),[method,setMethod]=useState('Pix'),[amount,setAmount]=useState(null),[tender,setTender]=useState(''),[checked,setChecked]=useState(false),[terminal,setTerminal]=useState(''),[reason,setReason]=useState(''),[receiptId,setReceiptId]=useState(null),[discountType,setDiscountType]=useState('reais')
 const p=permissions(state,o),rest=balance(o),r=o.payments.find(x=>x.id===receiptId),card=['Crédito','Débito'].includes(method),correction=kind==='correct',value=correction?r?.amount:amount===null?Math.max(0,rest):parseCents(amount),given=tender===''?value:parseCents(tender),cash=method==='Dinheiro',validValue=Number.isSafeInteger(value)&&value>0,validMethod=cash?Number.isSafeInteger(given)&&given>=value:checked&&(!card||terminals.includes(terminal)),correctable=r&&refundLeft(o,r.id)===r.amount&&(method!==r.method||card&&terminal!==r.terminal),validReason=reason.trim().length>0&&reason.trim().length<=500
 const clear=next=>{setKind(next);setAmount(null);setTender('');setChecked(false);setTerminal('');setReason('');setReceiptId(null);setMethod('Pix')}
 const submit=(type,fields)=>{act(type,{id:o.id,...fields});clear('receive')}
 const discount=discountType==='cortesia'?total(o):discountType==='percentual'?(()=>{const n=parseCents(amount);return n===null||n>10000?null:Math.round(total(o)*n/10000)})():parseCents(amount)
 const refundAmount=amount===null?Math.min(Math.max(0,-rest),r?refundLeft(o,r.id):0):parseCents(amount)
 if(!p.view)return null
 return <CashDialog title={'Pagamentos · #'+String(o.id).padStart(3,'0')} onClose={onClose}>
  <div className="fm-payments-qa" aria-label="Painel de pagamentos fictícios">
   <small className="fm-pay-qa-notice">QA · {profiles[state.role]} · Nenhuma cobrança, transferência ou devolução real.{o.mode==='delivery'?' Delivery fictício: taxa não integrada.':''}</small>
   <section className="fm-pay-summary"><small>{rest<0?'Valor a devolver':'Saldo a receber'}</small><strong className="fm-pay-balance" aria-label="Saldo">{money(Math.abs(rest))}</strong><div><span>Total do pedido</span><b>{money(due(o))}</b></div><div><span>Recebido líquido</span><b>{money(net(o))}</b></div>{o.discount>0&&<div><span>Desconto</span><b>{money(o.discount)}</b></div>}</section>
   {(kind==='receive'||correction)&&(correction?r&&p.correct:p.receive)&&<section className="fm-pay-fields" aria-label={correction?'Corrigir pagamento':'Registrar recebimento'}>
    <h3>{correction?'Corrigir forma de pagamento':'Forma de pagamento'}</h3>
    <div className="fm-pay-methods">{methods.map(m=>{const Icon=m==='Pix'?FiSmartphone:m==='Dinheiro'?FiDollarSign:FiCreditCard;return <button key={m} aria-pressed={m===method} onClick={()=>{setMethod(m);setChecked(false);setTender('');setTerminal('')}}><Icon aria-hidden="true"/>{m}</button>})}</div>
    <label>Valor deste pagamento (R$)<input inputMode="decimal" value={correction?decimal(r.amount):amount===null?decimal(Math.max(0,rest)):amount} readOnly={correction} onChange={e=>{setAmount(e.target.value);setChecked(false)}}/></label>
    {!correction&&<button onClick={()=>{setAmount(decimal(rest));setChecked(false)}}>Valor restante</button>}
    {cash?<><label>Dinheiro entregue (R$)<input inputMode="decimal" value={tender} placeholder={validValue?decimal(value):''} onChange={e=>setTender(e.target.value)}/></label><div className="fm-pay-row"><span>Troco</span><b>{validValue&&Number.isSafeInteger(given)&&given>=value?money(given-value):'—'}</b></div></>:<>{card&&<label>Maquininha<select value={terminal} onChange={e=>{setTerminal(e.target.value);setChecked(false)}}><option value="">Selecione</option>{terminals.map(t=><option key={t}>{t}</option>)}</select></label>}<label className="fm-pay-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>{method==='Pix'?'Recebimento Pix conferido (simulação)':'Venda autorizada na maquininha (simulação)'}</label></>}
    {correction&&<label>Justificativa<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label>}
    <button className="pdv-primary" disabled={!validValue||!validMethod||(correction?!correctable||!validReason:value>rest)} onClick={()=>submit(correction?'fin-correct':'fin-receive',{receiptId,method,amount:value,tendered:given,checked,terminal,reason})}>{correction?'Registrar correção':'Registrar pagamento'}</button>{correction&&<button onClick={()=>clear('receive')}>Voltar sem corrigir</button>}
   </section>}
   {kind==='receive'&&rest===0&&<p className="fm-pay-ok"><FiCheckCircle aria-hidden="true"/> {o.prep==='Cancelado'?'Regularizado':'Pagamento concluído'}</p>}
   {!p.receive&&rest>0&&kind==='receive'&&<p role="status">Recebimento bloqueado neste cenário.</p>}
   {kind==='discount'&&p.discount&&<section className="fm-pay-fields"><h3>Desconto / cortesia</h3><label>Tipo<select value={discountType} onChange={e=>{setDiscountType(e.target.value);setAmount(null)}}><option value="reais">Em reais</option><option value="percentual">Percentual</option><option value="cortesia">Cortesia integral</option></select></label>{discountType!=='cortesia'&&<label>{discountType==='percentual'?'Percentual (%)':'Desconto (R$)'}<input inputMode="decimal" value={amount??''} onChange={e=>setAmount(e.target.value)}/></label>}<div className="fm-pay-row"><span>Novo total</span><b>{Number.isSafeInteger(discount)&&discount<=total(o)?money(total(o)-discount):'—'}</b></div><label>Justificativa<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><button className="pdv-primary" disabled={!validReason||!Number.isSafeInteger(discount)||discount>total(o)} onClick={()=>submit('fin-discount',{amount:discount,reason})}>Aplicar desconto fictício</button><button onClick={()=>clear('receive')}>Voltar</button></section>}
   {kind==='cancel'&&p.cancel&&<section className="fm-pay-fields"><h3>Cancelar pedido</h3><p>O pedido e seus pagamentos serão preservados no histórico. Recebimentos não serão devolvidos automaticamente.</p><label>Justificativa<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><label className="fm-pay-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>Confirmo o cancelamento fictício</label><button className="fm-pay-danger" disabled={!validReason||!checked} onClick={()=>submit('fin-cancel',{reason})}>Cancelar pedido fictício</button><button onClick={()=>clear('receive')}>Voltar</button></section>}
   {kind==='refund'&&p.refund&&<section className="fm-pay-fields"><h3>Registrar devolução</h3><label>Recebimento original<select value={receiptId??''} onChange={e=>{setReceiptId(Number(e.target.value));setAmount(null);setChecked(false)}}><option value="">Selecione</option>{o.payments.filter(x=>refundLeft(o,x.id)>0).map(x=><option key={x.id} value={x.id}>{x.method} · {money(refundLeft(o,x.id))}</option>)}</select></label><label>Valor a devolver (R$)<input inputMode="decimal" value={amount===null?decimal(refundAmount):amount} onChange={e=>{setAmount(e.target.value);setChecked(false)}}/></label><label>Justificativa<textarea maxLength={500} value={reason} onChange={e=>setReason(e.target.value)}/></label><label className="fm-pay-check"><input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>Confirmo a devolução fictícia</label><button className="fm-pay-danger" disabled={!r||!validReason||!checked||!Number.isSafeInteger(refundAmount)||refundAmount<=0||refundAmount>Math.min(-rest,refundLeft(o,r.id))} onClick={()=>submit('fin-refund',{receiptId,amount:refundAmount,reason,checked})}>Registrar devolução fictícia</button><button onClick={()=>clear('receive')}>Voltar</button></section>}
   <section className="fm-pay-ledger"><h3>Recebimentos registrados</h3>{o.payments.length===0&&<small>Nenhum recebimento.</small>}{o.payments.map(x=><article key={x.id}><div className="fm-pay-row"><span>{x.method}{x.terminal?' · '+x.terminal:''}</span><b>{money(x.amount)}</b></div>{p.correct&&refundLeft(o,x.id)===x.amount&&<button onClick={()=>{clear('correct');setReceiptId(x.id);setMethod(x.method);setTerminal(x.terminal??'')}}>Corrigir forma</button>}</article>)}</section>
   {!!o.refunds.length&&<section className="fm-pay-ledger"><h3>Devoluções registradas</h3>{o.refunds.map((x,i)=><article key={i}>{x.method} · {money(x.amount)} · {x.reason}</article>)}</section>}
   {kind==='receive'&&<div className="fm-pay-exceptions">{p.discount&&<button onClick={()=>clear('discount')}>Desconto / cortesia</button>}{p.cancel&&<button onClick={()=>clear('cancel')}>Cancelar pedido</button>}{p.refund&&<button onClick={()=>clear('refund')}>Registrar devolução</button>}</div>}
   <details className="fm-pay-ledger"><summary>Histórico de alterações</summary>{o.audit.map((x,i)=><article key={i}><b>{labels[x.kind]} · {profiles[x.role]}</b><small>{x.reason||'Recebimento simulado'} · {new Date(x.at).toLocaleString('pt-BR')}</small><small>Total: {money(x.before.total)} → {money(x.after.total)} · Recebido: {money(x.before.received)} → {money(x.after.received)}</small>{x.kind==='fin-edit'&&x.before.lines&&x.after.lines&&<><small>Itens anteriores: {x.before.lines.map(l=>`${l.qty} × ${l.name}`).join('; ')}</small><small>Itens após edição: {x.after.lines.map(l=>`${l.qty} × ${l.name}`).join('; ')}</small>{x.before.note!==x.after.note&&<small>Observações: {x.before.note||'—'} → {x.after.note||'—'}</small>}</>}{x.kind==='fin-correct'&&<small>{x.before.payments.map(y=>y.method).join(', ')} → {x.after.payments.map(y=>y.method).join(', ')}</small>}</article>)}</details>
   <button onClick={onClose}>{rest>0?'Voltar · saldo pendente':'Voltar ao atendimento'}</button>
  </div>
 </CashDialog>
}
