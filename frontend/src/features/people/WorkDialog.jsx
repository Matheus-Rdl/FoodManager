/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/WorkDialog.jsx
 * @module People
 * @layer UI
 * @description EN: Professional dialog with guarded cancellation / PT: Diálogo profissional com proteção de alterações
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Professional dialogs / Diálogos profissionais
 */
import {useEffect,useId,useRef} from 'react'
import {useBlocker} from 'react-router-dom'

export default function WorkDialog({title,dirty,busy,committed,onClose,onSubmit,submitLabel,submitDisabled=false,error,children}){
  const ref=useRef(null)
  const heading=useId()
  const blocker=useBlocker(()=>!committed.current && (dirty || busy))
  useEffect(()=>{
    if(blocker.state!=='blocked')return
    if(!busy && window.confirm('Descartar alterações e sair?'))blocker.proceed()
    else blocker.reset()
  },[blocker,busy])
  useEffect(()=>{
    const dialog=ref.current
    const opener=document.activeElement
    dialog.showModal()
    return ()=>{dialog.close();if(opener?.isConnected)opener.focus()}
  },[])
  useEffect(()=>{
    if(!dirty && !busy)return
    const warn=e=>{e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,busy])
  function cancel(){if(!busy && (!dirty || window.confirm('Descartar as alterações não salvas?')))onClose()}
  return <dialog ref={ref} className="p-dialog p-work-dialog" aria-labelledby={heading} onCancel={e=>{e.preventDefault();cancel()}}>
    <form onSubmit={onSubmit} aria-busy={busy}>
      <header className="p-bar"><h2 id={heading}>{title}</h2><button type="button" onClick={cancel} disabled={busy} aria-label="Fechar">×</button></header>
      <div className="p-content"><fieldset disabled={busy}>{children}</fieldset>{error && <p role="alert">{error}</p>}</div>
      <footer><div className="p-flex"><button type="button" onClick={cancel} disabled={busy}>Cancelar</button><button className="p-main" disabled={busy || submitDisabled}>{busy?'Salvando…':submitLabel}</button></div></footer>
    </form>
  </dialog>
}
