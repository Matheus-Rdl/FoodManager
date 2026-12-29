/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvIntegrated.jsx
 * @module PDV
 * @layer UI
 * @description EN: Integrated cart / PT: Carrinho integrado
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.4
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.2.4 | Matheus Rodrigues | FIX | Non-disruptive background reads / Leituras em segundo plano sem interromper digitação
 * @history 2026-12-27 | 0.2.3 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.2.2 | Matheus Rodrigues | FEAT | Confirm persistent orders in QA / Confirmar pedidos persistentes em QA
 * @history 2026-12-24 | 0.2.1 | Matheus Rodrigues | STYLE | Stable pending feedback / Retorno de espera sem deslocamento
 * @history 2026-12-24 | 0.2.0 | Matheus Rodrigues | FEAT | Authoritative cart UI / Interface do carrinho autoritativo
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Read-only integrated PDV content / Conteúdo do PDV integrado somente leitura
 */
import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react'
import {useBlocker} from 'react-router-dom'
import {FiShoppingCart,FiChevronDown,FiChevronUp,FiPlus,FiInfo} from 'react-icons/fi'
import {money,statusText,codeLabel} from '../products/productDisplay.js'
import {CashDialog} from '../cash/CashPresentation.jsx'
import {usePdvCatalog} from './PdvCatalog.jsx'
import TabletSheet from './PdvSheet.jsx'
import {IntegratedLines,IntegratedPersonalize} from './PdvCartPresentation.jsx'
import {modeLabels,contactFields,units} from './cartController.js'

export default function PdvIntegrated({catalog,error,busy,narrow,onRefresh,controller,cashOpen,accessDenied,onExpired,ordersEnabled=false,ordersReady=false,visible=true,onConfirmed,onConfirmReceive}){
  const s=useSyncExternalStore(controller.subscribe,controller.getSnapshot,controller.getSnapshot)
  const receiveIntent=useRef(null)
  const [panel,setPanel]=useState(false),[expanded,setExpanded]=useState(false),[dialog,setDialog]=useState(null),[tab,setTab]=useState('items')
  const sheetClose=useRef(null),cartTrigger=useRef(null),wasSheet=useRef(false)
  const sheetOpen=visible&&narrow&&panel&&cashOpen&&!accessDenied
  const gate=cashOpen&&catalog&&!accessDenied?catalog.revision:null
  useEffect(()=>{if(accessDenied)controller.deny();else controller.setGate(gate)},[controller,gate,catalog,accessDenied])
  useEffect(()=>()=>controller.pause(),[controller])
  useEffect(()=>{if(s.notice==='Sessão encerrada. Entre novamente.')onExpired()},[s.notice,onExpired])
  useEffect(()=>{if(s.confirmedOrder){onConfirmed?.(s.confirmedOrder);if(receiveIntent.current===s.confirmedOrder.id){receiveIntent.current=null;onConfirmReceive?.(s.confirmedOrder.id,s.confirmedOrder.number)}}},[s.confirmedOrder,onConfirmed,onConfirmReceive])
  useEffect(()=>{if(wasSheet.current&&!sheetOpen)cartTrigger.current?.focus();wasSheet.current=sheetOpen},[sheetOpen])
  const visibleWorkspace=s.visible?s.workspace:null
  const d=visibleWorkspace?.drafts.find(x=>x.id===s.active),data=s.contacts[d?.id]??{}
  // EN: Keep local typing available during passive reads only; server writes retain the original gate.
  // PT: Manter digitação local durante leituras passivas; gravações mantêm o bloqueio original.
  const localBlocked=!visible||gate===null||(s.busy&&!s.refreshing)||!s.verified||!!s.pending||s.lost||s.denied||s.workspace?.catalogRevision!==gate
  const blocked=localBlocked||s.busy||busy
  const canStart=visible&&gate!==null&&!s.busy&&!busy&&!s.pending&&!s.lost&&!s.denied&&(!s.workspace||s.workspace.closed||!blocked)
  const dirty=!!s.pending||!!s.workspace&&!s.workspace.closed
  const block=useBlocker(useCallback(({currentLocation,nextLocation})=>dirty&&currentLocation.pathname!==nextLocation.pathname,[dirty]))
  useEffect(()=>{if(!dirty)return;const warn=e=>{e.preventDefault();e.returnValue=''};const exit=e=>{if(s.pending?.kind==='confirm'||!window.confirm('Encerrar sessão e descartar os rascunhos?'))e.preventDefault()};window.addEventListener('beforeunload',warn);window.addEventListener('fm-pdv-exit',exit);return()=>{window.removeEventListener('beforeunload',warn);window.removeEventListener('fm-pdv-exit',exit)}},[dirty,s.pending?.kind])
  // EN: Keep the server workspace across resize and shell suspension; no draft recovered from browser storage.
  // PT: Manter workspace no redimensionamento e suspensão da tela; nenhum rascunho recuperado de armazenamento.
  const close=()=>{setPanel(false);setExpanded(false)}
  const act=(action,input={})=>!blocked&&d?controller.command(action,{draftId:d.id,...input}):Promise.resolve(false)
  const changeMode=mode=>{if(!blocked&&d?.mode!==mode){setTab('items');void act('changeMode',{mode})}}
  const extras=catalog?.extras??[]
  const footer=catalog&&<details className="pdv-integrated-extras"><summary>Acréscimos ({extras.length}) · consulta</summary>{extras.length?<ul>{extras.map(e=><li key={e.id}><span>#{codeLabel(e.code)} · {e.name}</span><strong>{money(e.priceCents)}</strong><small>{statusText(e)}</small></li>)}</ul>:<p>Nenhum acréscimo cadastrado na projeção operacional.</p>}</details>
  const {catalogView,catalogPastTop,topButton}=usePdvCatalog({products:catalog?.products??[],tabletUI:narrow,narrow,blocked:blocked||!d,readOnly:false,showAvailability:true,footer,onAdd:productId=>void act('add',{productId,qty:1,extras:[],removal:'',note:''}),onPersonalize:id=>setDialog({kind:'add',id,draftId:d.id})})
  const line=dialog?.kind==='edit'?d?.lines.find(l=>l.id===dialog.id):null
  const product=catalog?.products.find(p=>p.id===(line?.productId??dialog?.id))
  const field=(key,label,multi=false)=><label>{label}{multi?<textarea disabled={localBlocked} value={data[key]??''} maxLength={contactFields[key]} onChange={e=>controller.contact(d.id,key,e.target.value)}/>:<input disabled={localBlocked} value={data[key]??''} maxLength={contactFields[key]} onChange={e=>controller.contact(d.id,key,e.target.value)}/>}</label>
  const missingDelivery=d?.mode==='delivery'&&!['name','phone','address','number','district'].every(k=>data[k]?.trim())
  const allowed=visibleWorkspace?.allowedModes??[]
  // EN: A pending command is normal while in flight; an unresolved result still requires explicit recovery.
  // PT: Comando pendente em trânsito é normal; resultado incerto ainda exige recuperação explícita.
  const needsAttention=!!s.notice||s.lost||!!s.pending&&!s.busy
  const waiting=(busy||s.busy)&&!needsAttention
  const progress=<span className="pdv-sync-indicator" data-waiting={waiting} aria-hidden="true">Sincronizando…</span>
  const warning=needsAttention&&<div role="status" className="pdv-warning pdv-integrated-warning">{s.notice||'Aguardando confirmação do servidor.'} <button disabled={s.busy||gate===null} onClick={async()=>{await controller.refresh({retryConfirmation:true});if(controller.getSnapshot().confirmedOrder)close()}}>Consultar situação</button>{s.lost&&s.pending?.kind!=='confirm'&&<button onClick={()=>{if(window.confirm('Descartar a referência local? Rascunhos não confirmados podem permanecer no servidor até expirar.'))controller.abandon()}}>Descartar referência</button>}</div>

  const cart=<section aria-label="Pedido atual" id="pdv-current-order" className={'pdv-card pdv-cart'+(sheetOpen?' pdv-cart-open':'')+(sheetOpen&&expanded?' pdv-cart-expanded':'')}>
    <div className="pdv-cart-head"><div className="pdv-split"><h2>Pedido atual</h2>{sheetOpen&&progress}{sheetOpen&&<div className="pdv-step"><button className="pdv-sheet-expand" aria-label={expanded?'Reduzir pedido':'Expandir pedido'} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?<FiChevronDown/>:<FiChevronUp/>}</button><button ref={sheetClose} className="pdv-mobile-close" onClick={close}>Voltar aos produtos</button></div>}</div>
    {d&&<><div className="pdv-choices"><button disabled={blocked||!allowed.some(m=>m!=='delivery')} aria-pressed={d.mode!=='delivery'} onClick={()=>changeMode(allowed.includes('dineIn')?'dineIn':'takeaway')}>Salão</button><button disabled={blocked||!allowed.includes('delivery')} aria-pressed={d.mode==='delivery'} onClick={()=>changeMode('delivery')}>Delivery</button></div>{d.mode==='delivery'&&<nav className="pdv-delivery-tabs" aria-label="Subseções do Delivery"><button aria-pressed={tab==='items'} onClick={()=>setTab('items')}><FiShoppingCart/> Itens</button><button aria-pressed={tab==='info'} onClick={()=>setTab('info')}><FiInfo/> Informações{missingDelivery&&<span className="pdv-info-pending" aria-label="Dados obrigatórios pendentes">!</span>}</button></nav>}</>}
    {sheetOpen&&warning}
    </div>
    <div className="pdv-cart-scroll">{!d?<p>Selecione Novo pedido para começar um rascunho.</p>:<div className="pdv-order-sections pdv-order-single">{d.mode==='delivery'&&tab==='info'?<section className="pdv-order-fields pdv-delivery-info" aria-label="Informações do pedido"><h3>Cliente</h3>{field('name','Nome do cliente (obrigatório na confirmação)')}{field('phone','Telefone')}<h3>Entrega</h3><div className="pdv-delivery">{field('address','Endereço')}{field('number','Número')}{field('district','Bairro')}{field('complement','Complemento (opcional)')}{field('reference','Referência (opcional)')}<small>Taxa de entrega ainda não calculada.</small></div>{field('note','Observações do pedido',true)}</section>:<section className="pdv-order-items" aria-label="Itens do pedido">{d.mode!=='delivery'&&<div className="pdv-salao-fields">{field('name','Nome do cliente (opcional)')}<label className="pdv-check"><input type="checkbox" checked={d.mode==='takeaway'} disabled={blocked||!allowed.includes(d.mode==='takeaway'?'dineIn':'takeaway')} onChange={e=>changeMode(e.target.checked?'takeaway':'dineIn')}/> Para viagem</label></div>}<h3>Itens do pedido ({units(d)})</h3><IntegratedLines draft={d} blocked={blocked} act={act} onEdit={l=>setDialog({kind:'edit',id:l.id,draftId:d.id})}/>{d.mode!=='delivery'&&field('note','Observações do pedido',true)}</section>}</div>}</div>
    <footer className="pdv-cart-foot">{d&&<div className="pdv-split"><small>{units(d)} unidades</small><div className="pdv-cart-foot-actions"><button disabled={blocked||!d.lines.length} onClick={()=>setDialog({kind:'clear',draftId:d.id})}>Limpar carrinho</button><button disabled={blocked} onClick={()=>setDialog({kind:'discard',draftId:d.id})}>Descartar</button></div></div>}<div className="pdv-total">{d?.mode==='delivery'?'Subtotal dos itens':'Total'} <strong>{d?money(d.itemsSubtotalCents):'—'}</strong></div>{d?.blocked&&<small className="pdv-error">Revise os itens indisponíveis.</small>}{d?.mode==='delivery'&&<small>Taxa de entrega pendente.</small>}{ordersEnabled?<><button disabled={blocked||!ordersReady||!d||!d.lines.length||d.blocked||d.mode==='delivery'} className="pdv-primary" onClick={async()=>{receiveIntent.current=null;await controller.confirmDraft();if(controller.getSnapshot().confirmedOrder)close()}}>Confirmar pedido</button>{onConfirmReceive&&visibleWorkspace?.paymentReceive&&<button disabled={blocked||!ordersReady||!d||!d.lines.length||d.blocked||d.mode==='delivery'} className="pdv-primary" onClick={async()=>{receiveIntent.current=d.id;await controller.confirmDraft();if(controller.getSnapshot().confirmedOrder)close()}}>Confirmar e receber</button>}<small>QA persistente · pagamento fictício; impressão física indisponível.</small></>:<button disabled className="pdv-primary">Finalização bloqueada</button>}</footer>
  </section>
  if(!cashOpen&&!s.workspace&&!s.pending&&!s.notice)return null
  // EN: Do not render private draft data after a known access denial or while the shell is revalidating.
  // PT: Não apresentar dados privados após recusa conhecida ou durante revalidação da tela.
  if(accessDenied||(!cashOpen&&!catalog))return <section className="pdv-card pdv-integrated-empty"><p role="alert">{error||s.notice||'Atendimento bloqueado até nova confirmação do Caixa.'}</p><button disabled={busy} onClick={onRefresh}>Consultar catálogo</button></section>
  return <>
    <div className="pdv-split pdv-integrated-notice"><small role="status"><span>{catalog?'Catálogo confirmado · carrinho em memória':error?'Catálogo indisponível':'Consultando catálogo…'}</span>{' '}{progress}</small><button disabled={busy} onClick={onRefresh}>Consultar catálogo</button></div>
    {!sheetOpen&&warning}
    {ordersEnabled&&s.confirmedOrder&&<p role="status" className="pdv-notice">Pedido #{String(s.confirmedOrder.number).padStart(3,'0')} confirmado no servidor.</p>}
    <div className="pdv-draft-bar"><span className="pdv-draft-label">Rascunhos ({visibleWorkspace?.drafts.length??0})</span><nav className="pdv-tabs" aria-label="Rascunhos">{visibleWorkspace?.drafts.map((x,i)=><button key={x.id} aria-pressed={x.id===d?.id} onClick={()=>{controller.select(x.id);setTab('items');setDialog(null)}}><span className="pdv-draft-number">Rascunho {i+1} · {modeLabels[x.mode]}</span><span className="pdv-draft-count">{units(x)} un.</span></button>)}</nav><button className="pdv-new-draft" disabled={!canStart||(s.workspace?.drafts.length??0)>=10} onClick={()=>{setTab('items');void controller.newDraft()}}><FiPlus/> Novo pedido</button></div>
    <div className="pdv-columns">{catalog?catalogView:<section className="pdv-card pdv-integrated-empty" aria-label="Catálogo PDV"><h2>Produtos</h2><p role={error?'alert':'status'}>{error||'Aguardando confirmação do servidor.'}</p></section>}{sheetOpen?<TabletSheet onClose={close} closeRef={sheetClose}>{cart}</TabletSheet>:cart}</div>
    {narrow&&<div className="pdv-tablet-bottom" hidden={sheetOpen}><button ref={cartTrigger} hidden={sheetOpen} className="pdv-cart-trigger pdv-primary" aria-expanded={sheetOpen} aria-controls="pdv-current-order" onClick={()=>{setExpanded(false);setPanel(true)}}><FiShoppingCart/> {units(d)} unidades · {d?money(d.itemsSubtotalCents):'—'} · Ver carrinho</button>{catalogPastTop&&!sheetOpen&&topButton}</div>}
    {dialog&&d&&dialog.draftId===d.id&&((dialog.kind==='add'&&product)||(dialog.kind==='edit'&&line))&&<IntegratedPersonalize key={dialog.kind+dialog.id} product={product} line={line} extras={extras} blocked={blocked} localBlocked={localBlocked} onClose={()=>setDialog(null)} onSave={values=>{void act(line?'personalize':'add',{...values,...(line?{lineId:line.id}:{productId:product.id})});setDialog(null)}}/>}
    {dialog&&d&&dialog.draftId===d.id&&['clear','discard'].includes(dialog?.kind)&&<CashDialog title={dialog.kind==='clear'?'Limpar carrinho?':'Descartar rascunho?'} onClose={()=>setDialog(null)}><p>Somente este rascunho será alterado.</p><button onClick={()=>setDialog(null)}>Cancelar</button><button disabled={blocked} onClick={()=>{void act(dialog.kind==='clear'?'clear':'deleteDraft');setDialog(null)}}>Confirmar</button></CashDialog>}
    {block.state==='blocked'&&<CashDialog title="Sair do PDV?" onClose={()=>block.reset()}><p>Os rascunhos em memória serão descartados.</p><button onClick={()=>block.reset()}>Permanecer</button><button onClick={async()=>{if(await controller.discard())block.proceed()}}>Sair e descartar</button></CashDialog>}
  </>
}
