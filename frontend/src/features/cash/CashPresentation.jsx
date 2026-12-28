/* ERP COMPANY — FOODMANAGER
 * @file src/features/cash/CashPresentation.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Cash presentation components / PT: Componentes visuais do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.2.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-23 | 0.2.0 | Matheus Rodrigues | FEAT | Reuse approved cash presentation / Reutilizar apresentação aprovada do Caixa
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Cash presentation components / Componentes visuais do Caixa
 */
import {useEffect,useId,useRef} from 'react'
import {FiCheckCircle,FiLock,FiWifiOff,FiClock,FiChevronDown,FiX,FiShoppingCart} from 'react-icons/fi'
const money = cents => (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})

// EN: Native dialogs restore focus and trap interaction. PT: Diálogos nativos restauram foco e contêm a interação.
export function CashDialog({title,children,onClose,panel=false}) {
  const ref=useRef(null), id=useId()
  useEffect(()=>{const dialog=ref.current;dialog.showModal();return()=>{if(dialog.open)dialog.close()}},[])
  return <dialog ref={ref} className={panel?'fc-dialog fc-detail-panel':'fc-dialog'} aria-labelledby={id} onCancel={event=>{event.preventDefault();onClose()}}>
    <header><h2 id={id}>{title}</h2><button type="button" className="fc-icon" aria-label="Fechar diálogo" onClick={onClose}><FiX/></button></header>
    <div className="fc-dialog-body">{children}</div>
  </dialog>
}
export function CashIndicator({label,expanded,onClick,detailAllowed}) {
  const Icon=label==='Caixa aberto'?FiCheckCircle:label==='Sem conexão'?FiWifiOff:label==='Em conferência'?FiClock:FiLock
  return <button type="button" className={'fc-indicator '+(label==='Caixa aberto'?'fc-positive':'fc-neutral')} aria-expanded={detailAllowed?expanded:undefined} disabled={!detailAllowed} onClick={onClick}><Icon aria-hidden="true"/>{label}{detailAllowed&&<FiChevronDown aria-hidden="true"/>}</button>
}
export function ShiftDetails({view,onClose,integrated=false,receipts=null}) {
  return <CashDialog panel title="Expediente atual" onClose={onClose}>
    <dl className="fc-data"><div><dt>Expediente</dt><dd>#{view.detail.id}</dd></div><div><dt>Aberto por</dt><dd>{view.detail.openedBy}</dd></div><div><dt>Data operacional</dt><dd>{view.detail.date}</dd></div><div><dt>Horário de abertura</dt><dd>{view.detail.time}</dd></div></dl>
    {integrated&&(receipts??<p>Faturamento disponível após a integração de pedidos e pagamentos.</p>)}
    {view.total!==null&&<section className="fc-finance" aria-label="Faturamento acumulado"><p>Faturamento acumulado · fictício</p><strong>{money(view.total)}</strong></section>}
    {view.payment&&<section aria-label="Vendas por meio de pagamento" className="fc-payments"><h3>Vendas por meio de pagamento</h3>{view.payment.map(row=><div key={row.label}><span>{row.label}</span><strong>{money(row.cents)}</strong></div>)}</section>}
    <button type="button" onClick={onClose}>Voltar ao atendimento</button>
  </CashDialog>
}
export function ClosedCash({view,onOpen,onRequest}) {
  return <section className="fc-card fc-closed"><span className="fc-symbol"><FiLock aria-hidden="true"/></span><h2>Caixa fechado</h2><p>{view.pending?`Solicitação de ${view.pending.by} às ${view.pending.time}.`:'Abra o expediente para iniciar o atendimento.'}</p>
    {view.open&&<button className="fc-primary" onClick={onOpen}>Abrir Caixa</button>}
    {view.request&&<button className="fc-primary" onClick={onRequest}>Solicitar abertura</button>}
    {!view.open&&!view.request&&<p role="status">Aguardando abertura por profissional autorizado.</p>}
  </section>
}
export function Cart({rows,total,blocked,onRemove}) {
  return <section className="fc-card fc-cart" aria-label="Pedido ilustrativo"><h2><FiShoppingCart aria-hidden="true"/> Pedido atual</h2><small>Exemplo em memória · não será enviado</small>
    {rows.length===0&&<p>Nenhum produto selecionado.</p>}
    {rows.map(row=><div className="fc-cart-row" key={row.id}><span>{row.quantity} × {row.name}</span><strong>{money(row.quantity*row.cents)}</strong><button type="button" aria-label={'Remover '+row.name} disabled={blocked} onClick={()=>onRemove(row.id)}>−</button></div>)}
    <div className="fc-total"><span>Total do pedido</span><strong>{money(total)}</strong></div><button disabled type="button" className="fc-primary">{blocked?'Finalização bloqueada':'Finalização — etapa 34–37'}</button>
  </section>
}
