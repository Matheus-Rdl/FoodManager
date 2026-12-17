/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/pages/Login.jsx
 * @module Auth
 * @layer UI
 * @description EN: Local web authentication / PT: Autenticação web local
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | 1.0.1 | Matheus Rodrigues | FIX | Login usability / Usabilidade do acesso
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useImperativeHandle, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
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
          autoComplete="off" required placeholder="Digite a senha" />
        <button type="button" disabled={disabled} aria-pressed={visible} onClick={() => setVisible(!visible)}
          aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}>
          {visible ? <FiEyeOff /> : <FiEye />}
        </button>
      </div>
    </div>
  )
}

export default function Login({ submit, enroll, onSuccess, notice }) {
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [activate, setActivate] = useState(() => window.location.pathname === '/configurar')
  const [requesting, setRequesting] = useState(false)
  const [info, setInfo] = useState('')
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
    const code = event.currentTarget.elements.namedItem('activation')
    if (activate && !code.value.trim()) {
      setError('Digite o código de ativação.')
      code.focus()
      return
    }
    const pending = requesting ? enroll(user.value, password.value) : submit(user.value, password.value, code?.value.trim())
    if (code) code.value = ''
    password.value = ''
    sending.current = true
    setBusy(true)
    setError('')
    const result = await pending
    sending.current = false
    setBusy(false)
    if (result.pending) {
      setRequesting(false)
      setInfo('Solicitação ' + result.pending + '. Confira o identificador com o gestor. Após a aprovação, entre neste navegador.')
    } else if (result.error) {
      setError(result.error)
      requestAnimationFrame(() => password.focus())
    } else if (result.activated) {
      navigate('/', { replace: true })
      setActivate(false)
      setInfo('Navegador ativado. Digite a senha novamente para entrar.')
      requestAnimationFrame(() => password.focus())
    } else onSuccess(result)
  }

  return (
    <form onInput={() => { setError(''); setInfo('') }} onSubmit={enter} autoComplete="off" noValidate>
      <h1 id="access-title">{activate ? 'Ativar navegador' : requesting ? 'Solicitar autorização' : 'Entrar no sistema'}</h1>
      <p>{activate ? 'Use a conta do proprietário e o código de uso único.' : requesting ? 'Use sua conta para solicitar acesso neste navegador. Aguarde a aprovação do gestor.' : 'Informe seu usuário e sua senha.'}</p>
      {error ? <p role="alert">{error}</p> : (info || notice) && !busy && <p role="status">{info || notice}</p>}
      <div>
        <label htmlFor="user">Usuário</label>
        <div className="fm-field">
          <FiUser aria-hidden />
          <input id="user" autoComplete="off" enterKeyHint="next" onKeyDown={event => advance(event, 'password')}
            disabled={busy} required placeholder="Digite seu usuário" autoCapitalize="none" spellCheck="false" />
        </div>
      </div>
      <Password advanceTo={activate ? 'activation' : undefined} ref={secret} id="password" label="Senha" disabled={busy} />
      {activate && <div>
        <label htmlFor="activation">Código de ativação</label>
        <div className="fm-field"><input id="activation" autoComplete="off" type="password" disabled={busy} required /></div>
      </div>}
      <button className="fm-enter" disabled={busy} aria-busy={busy}>
        {busy ? 'Aguarde…' : activate ? 'Ativar' : requesting ? 'Enviar solicitação' : 'Entrar'} <FiArrowRight aria-hidden />
      </button>
      {!activate && <button type="button" className="fm-request" disabled={busy} onClick={() => {
        setError('')
        setInfo('')
        setRequesting(!requesting)
        secret.current.hide()
        document.getElementById('password').value = ''
      }}>{requesting ? 'Voltar ao login' : 'Solicitar acesso neste navegador'}</button>}
      {activate && !busy && <a href="/">Voltar ao login</a>}
    </form>
  )
}
