/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/components/PostalCode.jsx
 * @module Settings
 * @layer UI
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

import { useEffect, useState, useEffectEvent } from 'react'
import { findAddress, mergeAddress } from '../services/api.js'

export default function PostalCode({ zip, change, touched, lookup = findAddress }) {
  const [message, setMessage] = useState('')
  const apply = useEffectEvent((requested, address) => {
    if (requested !== zip) return
    if (!address) {
      setMessage('CEP não encontrado. Preencha o endereço manualmente.')
      return
    }
    const patch = mergeAddress(address, touched.current)
    change(patch)
    setMessage('Consulta concluída. Confira os campos e complete o endereço.')
  })
  useEffect(() => {
    if (!/^\d{5}-?\d{3}$/.test(zip)) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setMessage('Consultando CEP…')
      try {
        const result = await lookup(zip.replace('-', ''), controller.signal)
        if (!controller.signal.aborted) apply(zip, result.address)
      } catch {
        if (!controller.signal.aborted) setMessage('Consulta indisponível. Você pode preencher o endereço manualmente.')
      }
    }, 400)
    return () => { clearTimeout(timer); controller.abort() }
  }, [zip, lookup])
  return <p role="status">{message || 'Digite os oito números do CEP para consultar o endereço.'}</p>
}
