/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/pages/Login.jsx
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

import { useImperativeHandle, useRef, useState } from 'react'
import { FiEye, FiEyeOff, FiUser, FiLock, FiArrowRight } from 'react-icons/fi'

// Preserve IME composition and native Tab order. / Preservar composição de texto e ordem do Tab.
function advance(event, target) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
  event.preventDefault()
  event.currentTarget.form.elements.namedItem(target).focus()
}

export function Password({ label, id, disabled, advanceTo, ref }) {
  const [visible, setVisible] = useState(false)
  useImperativeHandle(ref, () => ({ hide: () => setVisible(false) }), [])
  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <div className="fm-field">
        <FiLock aria-hidden />
        <input id={id} type={visible ? 'text' : 'password'} disabled={disabled}
          enterKeyHint={advanceTo ? 'next' : 'go'}
          onKeyDown={advanceTo ? event => advance(event, advanceTo) : undefined}
          autoComplete="off" required placeholder="Digite a senha fictícia" />
        <button type="button" disabled={disabled} onClick={() => setVisible(!visible)}
          aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}>
          {visible ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
    </div>
  )
}

export default function Login({ submit, onSuccess, notice }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const secret = useRef(null)
  const sending = useRef(false)

  async function enter(event) {
    event.preventDefault()
    if (sending.current) return
    const { user, password } = event.currentTarget.elements
    secret.current.hide()
    // Keep the masked value only before submission. / Preservar o valor oculto só antes do envio.
    if (!user.value.trim() || !password.value) {
      setError('Preencha o usuário e a senha.')
      const missing = user.value.trim() ? password : user
      missing.focus()
      return
    }
    const result = submit(user.value, password.value)
    password.value = ''
    sending.current = true
    setBusy(true)
    setError('')
    await new Promise(resolve => setTimeout(resolve, 550))
    sending.current = false
    setBusy(false)
    if (result.error) {
      setError(result.error)
      requestAnimationFrame(() => password.focus())
    } else onSuccess(result)
  }

  return (
    <form onSubmit={enter} autoComplete="off" noValidate>
      <h1 id="access-title">Entrar no sistema</h1>
      <p>Use apenas dados fictícios.</p>
      {error ? <p role="alert">{error}</p> : notice && !busy && <p role="status">{notice}</p>}
      <div>
        <label htmlFor="user">Usuário</label>
        <div className="fm-field">
          <FiUser aria-hidden />
          <input id="user" enterKeyHint="next" onKeyDown={event => advance(event, 'password')}
            disabled={busy} required placeholder="Digite seu usuário" autoCapitalize="none" spellCheck="false" />
        </div>
      </div>
      <Password ref={secret} id="password" label="Senha" disabled={busy} />
      <button className="fm-enter" disabled={busy} aria-busy={busy}>
        {busy ? 'Entrando…' : 'Entrar'} <FiArrowRight aria-hidden />
      </button>
      <details>
        <summary>Contas de demonstração</summary>
        <p><b>ana</b> · Acesso normal<br /><b>leo</b> · Primeiro acesso<br /><b>inativo</b> · Acesso suspenso</p>
        <p>Senha inicial <b>demo</b>. Após a troca, use <b>demo22</b> para leo. Recarregue a página para reiniciar.</p>
      </details>
    </form>
  )
}
