/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/pages/FirstAccess.jsx
 * @module Auth
 * @layer UI
 * @description EN: Development-only sign-in demo / PT: Demonstração de acesso em desenvolvimento
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | 1.0.1 | Matheus Rodrigues | FIX | Login usability / Usabilidade do acesso
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useState } from 'react'
import { Password } from './Login.jsx'

export default function FirstAccess({ submit, onSuccess, onCancel }) {
  const [error, setError] = useState('')
  function change(event) {
    event.preventDefault()
    const { next, confirmation } = event.currentTarget.elements
    if (!next.value || !confirmation.value) {
      setError('Preencha e confirme a nova senha.')
      const missing = next.value ? confirmation : next
      missing.focus()
      return
    }
    const result = submit(next.value, confirmation.value)
    if (result.error) {
      setError(result.error)
      const invalid = next.value !== 'demo22' ? next : confirmation
      invalid.focus()
    } else onSuccess(result)
  }

  return (
    <form onSubmit={change} autoComplete="off" noValidate>
      <h1 id="access-title">Primeiro acesso</h1>
      <p>Para continuar, digite a senha fictícia <b>demo22</b> nos dois campos.</p>
      {error && <p role="alert">{error}</p>}
      <Password id="next" advanceTo="confirmation" label="Nova senha" />
      <Password id="confirmation" label="Confirmar senha" />
      <button className="fm-enter">Alterar senha e entrar</button>
      <button type="button" onClick={onCancel}>Voltar ao login</button>
    </form>
  )
}
