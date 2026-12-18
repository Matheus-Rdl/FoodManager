/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/services/parameters.js
 * @module Parameters
 * @layer Service
 * @description EN: Parameter center / PT: Central de parâmetros
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
 */

import { normalized, profiles } from './catalogs.js'

async function request(path, payload, signal) {
  const timeout = AbortSignal.timeout(12000)
  const response = await fetch('/api/v1/parameters' + path, {
    credentials:'same-origin', redirect:'error', cache:'no-store',
    signal:signal ? AbortSignal.any([signal,timeout]) : timeout,
    ...(payload && {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),
  })
  if (!response.ok) throw Object.assign(new Error('parameters'),{status:response.status})
  return (await response.json()).data
}
export const readParameters = signal => request('',null,signal)
export const saveParameter = ({definition,revision},id,value) =>
  request('',{key:definition.key,id,revision,value})
export const readVersions = (key,id,before,signal) => request('/history',{key,id,before},signal)

export function filterFunctions(items,query,status) {
  const needle = normalized(query)
  return items.filter(row => (status === 'all' || row.active === (status === 'active')) &&
    normalized(row.name+' '+profiles[row.value]).includes(needle))
    .sort((a,b) => a.name.localeCompare(b.name,'pt-BR'))
}
export function failureMessage(error) {
  return ({
    401:'Sessão encerrada. Entre novamente.',
    403:'Você não tem permissão para esta ação.',
    404:'Função indisponível nesta unidade.',
    409:'O cadastro mudou ou a função foi inativada. Confira sua escolha e recarregue antes de salvar.',
    422:'Valor inválido. Confira o perfil selecionado.',
  })[error.status] ?? 'Não foi possível confirmar a operação. Verifique a conexão e atualize os dados.'
}
