/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/pages/FirstAccess.jsx
 * @module Auth
 * @layer UI
 * @description EN: Local web authentication / PT: Autenticação web local
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | 1.0.1 | Matheus Rodrigues | FIX | Login usability / Usabilidade do acesso
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useRef, useState } from 'react'
import { passwordChecks } from '../services/accessRules.js'
import { Password } from './Login.jsx'

export default function FirstAccess({ submit, onSuccess, onCancel }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const sending = useRef(false)
  const password = useRef(null)
  const repeat = useRef(null)
  const [checks, setChecks] = useState(() => passwordChecks('', ''))
  function update(event) {
    const { next, confirmation } = event.currentTarget.elements
    setError('')
    setChecks(passwordChecks(next.value, confirmation.value))
  }
  async function change(event) {
    if (sending.current) return event.preventDefault()
    event.preventDefault()
    password.current.hide()
    repeat.current.hide()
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
    const rules = passwordChecks(next.value, confirmation.value)
    if (!rules.every(Boolean)) {
      setChecks(rules)
      setError('Confira os requisitos da nova senha.')
      next.focus()
      return
    }
    sending.current = true
    setBusy(true)
    setError('')
    const pending = submit(next.value, confirmation.value)
    next.value = confirmation.value = ''
    setChecks(passwordChecks('', ''))
    const result = await pending
    sending.current = false
    setBusy(false)
    if (result.error && !result.denied) {
      setError(result.error)
      requestAnimationFrame(() => next.focus())
    } else onSuccess(result)
  }

  return (
    <form onInput={update} onSubmit={change} autoComplete="off" noValidate>
      <h1 id="access-title">Primeiro acesso</h1>
      <p>Escolha uma senha diferente da provisória. Se cancelar, solicite outra provisória.</p>
      {error && <p role="alert">{error}</p>}
      <Password ref={password} disabled={busy} id="next" advanceTo="confirmation" label="Nova senha" />
      <Password ref={repeat} disabled={busy} id="confirmation" label="Confirmar senha" />
      <ul aria-live="polite" className="fm-checks">
        {['8 a 128 caracteres', 'Um número de 0 a 9', 'Um símbolo', 'Senhas iguais'].map((label, i) =>
          <li key={label} data-ok={checks[i]}>
            <span aria-hidden>{checks[i] ? '✓' : '○'}</span>
            <span className="fm-sr">{checks[i] ? 'Atendido' : 'Pendente'} — </span>{label}
          </li>)}
      </ul>
      <button disabled={busy} className="fm-enter">{busy ? 'Salvando…' : 'Alterar senha e entrar'}</button>
      <button type="button" disabled={busy} onClick={onCancel}>Cancelar e voltar ao login</button>
    </form>
  )
}
