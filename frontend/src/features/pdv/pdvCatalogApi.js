/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/pdvCatalogApi.js
 * @module PDV
 * @layer Service
 * @description EN: Read-only operational catalogue / PT: Catálogo operacional somente leitura
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Read-only operational catalogue / Catálogo operacional somente leitura
 */
import {createMenuApi,validateMenuSnapshot} from '../products/productsApi.js'
// EN: Keep only display fields; do not propagate administrative rights or invent classification IDs.
// PT: Manter apenas campos visuais; não propagar direitos administrativos nem inventar IDs de classificação.
export function operationalCatalog(snapshot){
  const {revision,rows}=validateMenuSnapshot(snapshot)
  const items=rows.map(({id,code,name,priceCents,active,availability,kind,productKind,category,subcategory,filling,brand,flavor,volume})=>({id,code,name,priceCents,active,availability,kind,productKind,category,subcategory,filling,brand,flavor,volume}))
  return {revision,products:items.filter(p=>p.kind==='product'),extras:items.filter(p=>p.kind==='extra')}
}
// EN: Verify the current authenticated scope after independent reads; do not compare unit display labels.
// PT: Conferir o escopo autenticado atual após leituras independentes; não comparar nomes de exibição da unidade.
export function samePdvScope(expected,actual){
  return !!expected&&!!actual&&['company','unit','operator'].every(key=>typeof expected[key]==='string'&&expected[key].length>0&&expected[key]===actual[key])
}

// EN: The existing server owns rights and reconciliation; expose only its read operation.
// PT: O servidor existente controla direitos e reconciliação; expor apenas a leitura.
export function createPdvCatalogApi(send=globalThis.fetch){
  const menu=createMenuApi(send)
  return {read:async(cash,signal)=>{
    if(cash?.status!=='open')return null
    signal?.throwIfAborted()
    const snapshot=await menu.read(signal)
    signal?.throwIfAborted()
    return operationalCatalog(snapshot)
  }}
}
export function catalogError(error){
  if(error?.status===401)return 'Sessão encerrada. Entre novamente.'
  if(error?.status===403)return 'Catálogo não autorizado. Consulte seus acessos ou solicite orientação ao responsável.'
  return 'Não foi possível confirmar o catálogo. Consulte novamente.'
}
