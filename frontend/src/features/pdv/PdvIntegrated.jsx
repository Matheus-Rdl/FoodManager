/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvIntegrated.jsx
 * @module PDV
 * @layer UI
 * @description EN: Read-only integrated PDV content / PT: Conteúdo do PDV integrado somente leitura
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Read-only integrated PDV content / Conteúdo do PDV integrado somente leitura
 */
import {useEffect,useRef,useState} from 'react'
import {FiShoppingCart,FiChevronDown,FiChevronUp} from 'react-icons/fi'
import {money,statusText,codeLabel} from '../products/productDisplay.js'
import {usePdvCatalog} from './PdvCatalog.jsx'
import TabletSheet from './PdvSheet.jsx'

function Catalog({catalog,narrow}){
  const extras=<details className="pdv-integrated-extras"><summary>Acréscimos ({catalog.extras.length}) · consulta</summary>{catalog.extras.length?<ul>{catalog.extras.map(e=><li key={e.id}><span>#{codeLabel(e.code)} · {e.name}</span><strong>{money(e.priceCents)}</strong><small>{statusText(e)}</small></li>)}</ul>:<p>Nenhum acréscimo cadastrado na projeção operacional.</p>}</details>
  const {catalogView}=usePdvCatalog({products:catalog.products,tabletUI:narrow,narrow,readOnly:true,footer:extras})
  return catalogView
}
// EN: No simulated order state, customer inputs or commercial handlers are mounted here.
// PT: Nenhum estado de pedido simulado, dados de cliente ou ação comercial é montado aqui.
export default function PdvIntegrated({catalog,error,busy,narrow,onRefresh}){
  const [panel,setPanel]=useState(false),[expanded,setExpanded]=useState(false)
  const sheetClose=useRef(null),cartTrigger=useRef(null),wasSheet=useRef(false)
  const sheetOpen=narrow&&panel
  useEffect(()=>{if(wasSheet.current&&!sheetOpen)cartTrigger.current?.focus();wasSheet.current=sheetOpen},[sheetOpen])
  const close=()=>{setPanel(false);setExpanded(false)}
  const cart=<section aria-label="Pedido atual" id="pdv-current-order" className={'pdv-card pdv-cart'+(sheetOpen?' pdv-cart-open':'')+(sheetOpen&&expanded?' pdv-cart-expanded':'')}>
    <div className="pdv-cart-head"><div className="pdv-split"><h2>Pedido atual</h2>{sheetOpen&&<div className="pdv-step"><button className="pdv-sheet-expand" aria-label={expanded?'Reduzir pedido':'Expandir pedido'} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<FiChevronDown/>:<FiChevronUp/>}</button><button ref={sheetClose} className="pdv-mobile-close" onClick={close}>Voltar aos produtos</button></div>}</div><div className="pdv-choices"><button disabled>Salão</button><button disabled>Delivery</button></div></div>
    <div className="pdv-cart-scroll"><p>Consulta do catálogo. A inclusão de itens e os cálculos comerciais serão liberados em etapa posterior.</p><p>Os pedidos e pagamentos ainda não estão integrados.</p></div>
    <footer className="pdv-cart-foot"><div className="pdv-total">Total <strong>—</strong></div><button disabled className="pdv-primary">Finalização bloqueada</button></footer>
  </section>
  return <>
    <div className="pdv-split pdv-integrated-notice"><small role="status">{catalog?'Catálogo confirmado · somente consulta':error?'Catálogo indisponível':'Consultando catálogo…'}{busy&&catalog?' · atualizando':''}</small><button disabled={busy} onClick={onRefresh}>Consultar catálogo</button></div>
    <div className="pdv-columns">{catalog?<Catalog catalog={catalog} narrow={narrow}/>:<section className="pdv-card pdv-integrated-empty" aria-label="Catálogo PDV"><h2>Produtos</h2><p role={error?'alert':'status'}>{error||'Aguardando confirmação do servidor.'}</p></section>}{sheetOpen?<TabletSheet onClose={close} closeRef={sheetClose}>{cart}</TabletSheet>:cart}</div>
    {narrow&&<button ref={cartTrigger} hidden={sheetOpen} className="pdv-cart-trigger pdv-primary" aria-expanded={sheetOpen} aria-controls="pdv-current-order" onClick={()=>{setExpanded(false);setPanel(true)}}><FiShoppingCart/> Ver carrinho · bloqueado</button>}
  </>
}
