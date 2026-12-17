/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/context/AuthContext.jsx
 * @module Auth
 * @layer Application
 * @description EN: Local web authentication / PT: Autenticação web local
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate, useMatches, useLocation } from 'react-router-dom'
import { PageAccess, resetWorkspace } from '../services/pageAccess.js'
import Login from '../pages/Login.jsx'
import FirstAccess from '../pages/FirstAccess.jsx'
import { reconnectAction, restored } from '../services/accessRules.js'
import { createAuthApi } from '../services/authApi.js'
import '../styles/auth.css'

const App = lazy(() => import('../../../App.jsx'))
const api = createAuthApi()
const firstKey = 'fm.firstUntil'
const pendingExit = 'fm.endRequested'

// EN: UI hints only. The server alone validates the HttpOnly cookie.
// PT: Apenas indicadores da tela. Só o servidor valida o cookie HttpOnly.
function hint(storage, key, value) {
  try {
    const target = window[storage]
    if (value === null) target.removeItem(key)
    else if (value !== undefined) target.setItem(key, String(value))
    return target.getItem(key)
  } catch { return null }
}

export default function AuthGate() {
  const [session, setSession] = useState({ loading: true })
  const navigate = useNavigate()
  const { key } = useLocation()
  const activePage = useMatches().at(-1)?.handle?.active
  const page = activePage === 'not-found' || activePage === 'finance' ? 'overview' : activePage
  const revision = useRef(0)

  // EN: Discard in-memory demo entries across operators. PT: Isolar os dados simulados por operador.
  const workspace = useRef(null)
  useEffect(() => {
    if (session.unavailable || session.loading) return
    const operator = session.operator ? JSON.stringify([session.company, session.unit, session.operator]) : null
    if (workspace.current !== operator) resetWorkspace()
    workspace.current = operator
  }, [session.operator, session.company, session.unit, session.unavailable, session.loading])

  function accept(result) {
    if (hint('localStorage', pendingExit)) {
      setSession({ retryExit: true })
      return
    }
    revision.current++
    hint('sessionStorage', firstKey, result.first ? result.until : null)
    setSession(result.denied ? { notice: 'Autorização encerrada. Solicite outra senha provisória.' } : result)
  }

  async function exit() {
    const id = ++revision.current
    hint('localStorage', pendingExit, '1')
    hint('sessionStorage', firstKey, null)
    setSession({ loading: true })
    const result = await api.logout()
    if (id !== revision.current) return
    if (!result.ended && !result.denied) {
      setSession({ retryExit: true })
      return
    }
    hint('localStorage', pendingExit, null)
    setSession({ notice: 'Sessão encerrada.' })
    navigate('/', { replace: true })
  }

  async function restore() {
    if (hint('localStorage', pendingExit)) {
      setSession({ retryExit: true })
      return
    }
    const id = ++revision.current
    const data = await api.read()
    if (id !== revision.current) return
    if (hint('localStorage', pendingExit)) {
      setSession({ retryExit: true })
      return
    }
    const until = Number(hint('sessionStorage', firstKey))
    if (data.operator) hint('sessionStorage', firstKey, null)
    setSession(restored(data, until, Date.now()))
  }

  function retry() {
    const action = reconnectAction(session, hint('localStorage', pendingExit))
    if (action === 'logout') void exit()
    if (action === 'read') {
      setSession({ loading: true })
      void restore()
    }
  }

  const offline = useEffectEvent(() => {
    if (!session.operator) return
    revision.current++
    setSession({ unavailable: true })
  })
  const online = useEffectEvent(retry)

  useEffect(() => {
    // EN: Cancel the initial read during remount. PT: Cancelar a leitura inicial durante remontagem.
    const initial = setTimeout(() => { void restore() }, 0)
    const lost = () => offline()
    const back = () => online()
    window.addEventListener('offline', lost)
    window.addEventListener('online', back)
    const sync = event => {
      if (event.key === pendingExit && event.newValue) {
        revision.current++
        hint('sessionStorage', firstKey, null)
        setSession({ retryExit: true })
      } else if (event.key === pendingExit && !event.newValue) {
        revision.current++
        setSession({ notice: 'Sessão encerrada em outra aba.' })
      }
    }
    const resume = event => { if (event.persisted) window.location.reload() }
    window.addEventListener('storage', sync)
    window.addEventListener('pageshow', resume)
    return () => {
      clearTimeout(initial)
      window.removeEventListener('offline', lost)
      window.removeEventListener('online', back)
      window.removeEventListener('storage', sync)
      window.removeEventListener('pageshow', resume)
    }
  }, [])

  useEffect(() => {
    if (!session.until) return
    const id = revision.current
    let active = true
    let running = false
    async function check() {
      if (running || session.first || !active || id !== revision.current) return
      running = true
      const data = await api.page(page)
      running = false
      if (!active || id !== revision.current) return
      if (data.denied) setSession({ notice: 'Sessão encerrada. Entre novamente.' })
      else if (!data.operator) setSession({ unavailable: true })
      else if (data.operator !== session.operator || data.company !== session.company || data.unit !== session.unit) {
        setSession({ loading: true })
        window.location.reload()
      } else if (session.checked !== key || !!session.restricted !== !!data.restricted ||
          data.pages.join() !== session.pages.join()) {
        setSession({ ...data, checked: key })
      }
    }
    const initial = session.operator && session.checked !== key ? setTimeout(check, 0) : null
    const timer = setTimeout(() => {
      if (!active || id !== revision.current) return
      hint('sessionStorage', firstKey, null)
      active = false
      setSession({ notice: session.first ? 'Prazo encerrado. Solicite outra senha provisória.' : 'Sessão expirada.' })
    }, Math.max(0, session.until - Date.now()))
    const interval = setInterval(check, 60000)
    window.addEventListener('focus', check)
    return () => {
      active = false
      clearTimeout(initial)
      clearTimeout(timer)
      clearInterval(interval)
      window.removeEventListener('focus', check)
    }
  }, [session, key, page])

  if (session.operator) return (
    <Suspense fallback={<main>Carregando…</main>}>
      <PageAccess.Provider value={session.pages}>
        <App key={session.operator} operator={session.operator} onExit={exit}
          checking={session.checked !== key} restricted={session.restricted} />
      </PageAccess.Provider>
    </Suspense>
  )

  let view = <Login submit={api.login} onSuccess={accept} notice={session.notice} />
  if (session.loading) view = <p role="status">Verificando acesso…</p>
  if (session.first) view = <FirstAccess submit={api.change} onSuccess={accept} onCancel={exit} />
  if (session.retryExit || session.unavailable) view = (
    <div className="fm-retry">
      {session.unavailable && <h1>Conexão interrompida</h1>}
      <p role="alert">{session.retryExit ? 'Saída não confirmada. Não troque de operador.' : 'Não foi possível confirmar a sessão. As operações estão bloqueadas até a reconexão.'}</p>
      <button className="fm-enter" onClick={retry}>
        {session.retryExit ? 'Tentar encerrar novamente' : 'Tentar reconectar'}
      </button>
      {session.unavailable && <button onClick={exit}>Encerrar sessão</button>}
    </div>
  )
  return (
    <main className="fm-access">
      <section className="fm-ticket" aria-label="Acesso ao FoodManager">
        <header>
          <span>Pastelaria</span>
          <strong>Dois Irmãos</strong>
          <small>ACESSO AO SISTEMA</small>
        </header>
        {view}
        <footer>Food<span>Manager</span></footer>
      </section>
    </main>
  )
}
