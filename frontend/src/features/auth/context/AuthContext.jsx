/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/context/AuthContext.jsx
 * @module Auth
 * @layer Application
 * @description EN: Local web authentication / PT: Autenticação web local
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.3
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 1.3.3 | Matheus Rodrigues | FEAT | Volatile PDV workspace lifecycle / Ciclo do workspace temporário do PDV
 * @history 2026-12-24 | 1.3.2 | Matheus Rodrigues | FEAT | Expose current authenticated scope / Expor escopo autenticado atual
 * @history 2026-12-21 | 1.3.1 | Matheus Rodrigues | FEAT | Product integration and scoped remount / Integração de produtos e remontagem por escopo
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 */

import { lazy, Suspense, useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate, useMatches, useLocation } from 'react-router-dom'
import { PageAccess, resetWorkspace } from '../services/pageAccess.js'
import Login from '../pages/Login.jsx'
import FirstAccess from '../pages/FirstAccess.jsx'
import { reconnectAction, restored } from '../services/accessRules.js'
import { createAuthApi } from '../services/authApi.js'
import { DeviceAccess, isActivity, warningDelay } from '../services/session.js'
import { createCartController } from '../../pdv/cartController.js'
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
  const [cart] = useState(() => createCartController())
  const navigate = useNavigate()
  const { key } = useLocation()
  const activePage = useMatches().at(-1)?.handle?.active
  const page = activePage === 'not-found' || activePage === 'finance' ? 'overview' : activePage
  const [warning, setWarning] = useState(false)
  const activity = useRef({ last: -Infinity, busy: false })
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
    cart.reset()
    cart.bind(result)
    activity.current = { last: -Infinity, busy: false }
    setWarning(false)
    if (hint('localStorage', pendingExit)) {
      cart.reset()
      setSession({ retryExit: true })
      return
    }
    revision.current++
    hint('sessionStorage', firstKey, result.first ? result.until : null)
    setSession(result.denied ? { notice: 'Autorização encerrada. Solicite outra senha provisória.' } : result)
  }

  async function exit() {
    cart.reset()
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
      cart.reset()
      setSession({ retryExit: true })
      return
    }
    const id = ++revision.current
    const data = await api.read()
    if (id !== revision.current) return
    if (hint('localStorage', pendingExit)) {
      cart.reset()
      setSession({ retryExit: true })
      return
    }
    const until = Number(hint('sessionStorage', firstKey))
    if (data.operator) hint('sessionStorage', firstKey, null)
    if (data.operator) { cart.bind(data); if (!data.pages.includes('sales')) cart.reset() }
    else if (data.denied) { cart.reset(); cart.bind(null) }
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
    cart.pause()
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
        cart.reset()
        revision.current++
        hint('sessionStorage', firstKey, null)
        setSession({ retryExit: true })
      } else if (event.key === pendingExit && !event.newValue) {
        cart.reset()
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
  }, [cart])

  function lock(denied) {
    if (denied) cart.reset(); else cart.pause()
    revision.current++
    setSession(denied ? { notice: 'Sessão encerrada. Entre novamente.' } : { unavailable: true })
  }

  // EN: Only trusted interactions send activity. PT: Apenas interações reais enviam atividade.
  const interact = useEffectEvent(async event => {
    const current = activity.current
    const time = Date.now()
    if (!session.operator || session.checked !== key || time >= session.until || current.busy ||
        !isActivity(event, document.visibilityState) ||
        (time >= current.last && time - current.last < 10000)) return
    current.last = time
    current.busy = true
    const id = revision.current
    const data = await api.activity()
    current.busy = false
    if (id !== revision.current) return
    if (!data.operator) return lock(data.denied)
    if (data.operator !== session.operator || data.unit !== session.unit || data.company !== session.company) {
      lock(true)
      return
    }
    if (!data.pages.includes('sales')) cart.reset()
    // EN: Keep route checks independent. PT: Preservar a validação da rota atual.
    setSession(previous => previous.operator ? { ...previous, ...data, controls: data.controls,
      checked: data.pages.join() === previous.pages.join() ? previous.checked : null } : previous)
  })

  useEffect(() => {
    const listen = event => { void interact(event) }
    const types = ['pointerdown', 'keydown', 'input', 'wheel']
    for (const type of types) window.addEventListener(type, listen, { capture: true, passive: true })
    return () => { for (const type of types) window.removeEventListener(type, listen, true) }
  }, [])

  useEffect(() => {
    if (!session.operator) return
    const delay = warningDelay(session.until, Date.now(), session.warnAt)
    const reset = delay ? setTimeout(() => setWarning(false), 0) : null
    const warn = setTimeout(() => setWarning(true), delay)
    return () => { clearTimeout(reset); clearTimeout(warn) }
  }, [session.operator, session.until, session.warnAt])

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
      if (!data.operator) lock(data.denied)
      else if (data.operator !== session.operator || data.company !== session.company || data.unit !== session.unit) {
        cart.reset()
        setSession({ loading: true })
        window.location.reload()
      } else if (session.checked !== key || !!session.restricted !== !!data.restricted ||
          data.pages.join() !== session.pages.join() || Math.abs(data.until - session.until) > 1000 ||
          JSON.stringify(data.controls) !== JSON.stringify(session.controls)) {
        if (!data.pages.includes('sales')) cart.reset()
        setSession({ ...data, checked: key })
      }
    }
    const initial = session.operator && session.checked !== key ? setTimeout(check, 0) : null
    const timer = setTimeout(() => {
      if (!active || id !== revision.current) return
      hint('sessionStorage', firstKey, null)
      active = false
      cart.reset()
      revision.current++
      setSession({ notice: session.first ? 'Prazo encerrado. Solicite outra senha provisória.' : 'Sessão expirada.' })
    }, Math.max(0, session.until - Date.now()))
    const interval = setInterval(check, 60000)
    const visible = () => { if (document.visibilityState === 'visible') void check() }
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('focus', check)
    return () => {
      active = false
      clearTimeout(initial)
      clearTimeout(timer)
      clearInterval(interval)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener('focus', check)
    }
  }, [session, key, page, cart])

  if (session.operator) return (
    <Suspense fallback={<main>Carregando…</main>}>
      <PageAccess.Provider value={session.pages}>
        <DeviceAccess.Provider value={{ api, controls: session.controls, lock, warning, cart, scope: { company: session.company, unit: session.unit, operator: session.operator } }}>
          {warning && <aside className="fm-warning" role="alert">Sua sessão vence em até 2 minutos. A atividade renova apenas o prazo de inatividade. Após 12 horas, entre novamente.</aside>}
          <App key={JSON.stringify([session.company, session.unit, session.operator])} operator={session.operator} onExit={exit}
            checking={session.checked !== key} restricted={session.restricted} />
        </DeviceAccess.Provider>
      </PageAccess.Provider>
    </Suspense>
  )

  let view = <Login submit={api.login} enroll={api.enroll} onSuccess={accept} notice={session.notice} />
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
