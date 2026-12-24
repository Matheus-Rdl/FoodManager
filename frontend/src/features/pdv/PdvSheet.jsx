/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/PdvSheet.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Shared responsive order sheet / PT: Painel responsivo compartilhado do pedido
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Shared responsive order sheet / Painel responsivo compartilhado do pedido
 */
import {useEffect,useRef} from 'react'
import {createPortal} from 'react-dom'
// EN: Native modal semantics in a body portal; visually a bottom sheet, not a centered dialog.
// PT: Semântica modal nativa em portal no body; visual de tela inferior, não diálogo centralizado.
export default function TabletSheet({children,onClose,closeRef}){
  const ref=useRef(null)
  useEffect(()=>{const node=ref.current;node.showModal();closeRef.current?.focus();return()=>{if(node.open)node.close()}},[closeRef])
  return createPortal(<dialog ref={ref} className="pdv fc pdv-tablet-ui pdv-sheet-layer" aria-label="Tela do pedido" onCancel={event=>{event.preventDefault();onClose()}}>{children}</dialog>,document.body)
}
