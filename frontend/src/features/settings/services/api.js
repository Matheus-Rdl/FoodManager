/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/services/api.js
 * @module Settings
 * @layer Service
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

const endpoint = '/api/v1/settings'

async function request(path, data, signal) {
  const response = await fetch(endpoint + path, {
    credentials: 'same-origin', cache: 'no-store', signal, redirect: 'error',
    ...(data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) } : {}),
  })
  if (!response.ok) throw Object.assign(new Error('settings'), { status: response.status })
  return (await response.json()).data
}

export const readSettings = signal => request('', null, signal)
export const saveGroup = (group, revision, value) => request('', { group, revision, value }, AbortSignal.timeout(12000))
export const findAddress = (zip, signal) => request('/cep', { zip }, signal)

export function mergeAddress(address, touched) {
  return Object.fromEntries(Object.entries(address).filter(([key]) =>
    ['street', 'district', 'city', 'uf'].includes(key) && !touched.has(key)))
}
