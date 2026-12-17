/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/pages/FirstAccess.jsx
 * @module Auth
 * @layer UI
 * @description EN: Local web authentication / PT: Autenticação web local
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | 1.0.1 | Matheus Rodrigues | FIX | Login usability / Usabilidade do acesso
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useRef, useState } from 'react'
import { Password } from './Login.jsx'

export default function FirstAccess({ submit, onSuccess, onCancel }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  async function change(event) {
    if (sending.current) return event.preventDefault()
    event.preventDefault()
    const { next, confirmation } = event.currentTarget.elements
    if (!next.value || !confirmation.value) {
      setError('Preencha e confirme a nova senha.')
      const missing = next.value ? confirmation : next
      missing.focus()
      return
    }
    if (next.value !== confirmation.value) {
      setError('As senhas não coincidem.')
      confirmation.focus()
      return
    }
    sending.current = true
    setBusy(true)
    setError('')
    const pending = submit(next.value, confirmation.value)
    next.value = confirmation.value = ''
    const result = await pending
    sending.current = false
    setBusy(false)
    if (result.error && !result.denied) {
      setError(result.error)
      requestAnimationFrame(() => next.focus())
    } else onSuccess(result)
  }

  return (
    <form onSubmit={change} autoComplete="off" noValidate>
      <h1 id="access-title">Primeiro acesso</h1>
      <p>Use de 8 a 128 caracteres, incluindo número e símbolo. Se cancelar, será preciso solicitar outra senha provisória.</p>
      {error && <p role="alert">{error}</p>}
      <Password disabled={busy} id="next" advanceTo="confirmation" label="Nova senha" />
      <Password disabled={busy} id="confirmation" label="Confirmar senha" />
      <button disabled={busy} className="fm-enter">{busy ? 'Salvando…' : 'Alterar senha e entrar'}</button>
      <button type="button" disabled={busy} onClick={onCancel}>Cancelar e voltar ao login</button>
    </form>
  )
}
