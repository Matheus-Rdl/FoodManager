/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/services/jobRights.js
 * @module Catalogs
 * @layer Service
 * @description EN: Job permission sets / PT: Conjuntos de permissões por função
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 1.1.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 */

import { normalized } from './catalogs.js'

export function groupsFor(choices,query) {
  const groups = new Map()
  for (const choice of choices) {
    if (!normalized(choice.group+' '+choice.label).includes(normalized(query))) continue
    if (!groups.has(choice.group)) groups.set(choice.group,[])
    groups.get(choice.group).push(choice)
  }
  return [...groups]
}
export function selectActions(choices,current,targets,checked) {
  return choices.filter(item=>item.editable && targets.includes(item.key) ? checked : current.includes(item.key))
    .map(item=>item.key)
}
export function summary(choices,before,after) {
  const labels = list=>choices.filter(c=>list.includes(c.key)).map(c=>c.label)
  return {
    added:labels(after.filter(k=>!before.includes(k))),
    removed:labels(before.filter(k=>!after.includes(k))),
    menus:[...new Set([...choices.filter(c=>after.includes(c.key) && c.menu).map(c=>c.menu),...(['menu.read','menu.availability.read'].every(key=>after.includes(key))?['Produtos']:[])])],
  }
}
export async function jobRequest(path,payload,signal) {
  const response=await fetch('/api/v1/catalogs/jobs/'+path,{
    credentials:'same-origin',cache:'no-store',redirect:'error',method:'POST',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),
    signal:AbortSignal.any([signal,AbortSignal.timeout(12000)]),
  })
  if (!response.ok) throw new Error('jobs')
  return (await response.json()).data
}
