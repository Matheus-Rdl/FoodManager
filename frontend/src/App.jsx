/* ERP COMPANY — FOODMANAGER
 * @file src/App.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Main layout and navigation.
 *              PT: Layout principal e navegação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 1.2.2 | Matheus Rodrigues | FEAT | Confirm PDV draft discard on logout / Confirmar descarte de rascunhos na saída
 * @history 2026-12-23 | 1.2.1 | Matheus Rodrigues | TEST | Isolated PDV preview / Prévia isolada do PDV
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useContext, useCallback, useRef, useState } from 'react'
import { Link, Outlet, useMatches, useNavigate } from 'react-router-dom'
import { PageAccess, mayOpen } from './features/auth/services/pageAccess.js'
import Header from './layouts/components/Header.jsx'
import NavBar from './layouts/components/Sidebar.jsx'
import { routePaths } from './layouts/components/navigation.js'
import './App.css'

function App({ operator, onExit, checking, restricted }) {
  const pages = useContext(PageAccess)
  const navigate = useNavigate()
  const matches = useMatches()
  const active = matches.at(-1)?.handle?.active ?? ''
  // EN: Scope preview navigation behavior to the explicit local QA build.
  // PT: Limitar comportamento da navegação da prévia ao build QA local explícito.
  const pdvLab = import.meta.env.MODE === 'qa-pdv' && window.location.hostname === '127.0.0.1' && active === 'sales'
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false)
  const menuTrigger = useRef(null)

  const closeMobileNav = useCallback(() => {
    setIsMobileNavOpen(false)
    requestAnimationFrame(() => {
      if (menuTrigger.current?.getClientRects().length) menuTrigger.current.focus()
    })
  }, [])

  function handleNavigate(id) {
    const path = routePaths[id]
    if (path && pages.includes(id) && id !== active) navigate(path)
  }

  return (
    <div className="fm-shell">
      <NavBar key={pdvLab ? 'pdv-qa' : 'normal'} active={active} onNavigate={handleNavigate} isMobileOpen={isMobileNavOpen} onMobileClose={closeMobileNav} />
      <div className="fm-workspace" inert={isMobileNavOpen}>
        <Header
          operator={operator}
          onExit={active === 'sales' ? (...args) => { if (window.dispatchEvent(new Event(pdvLab ? 'fm-pdv-qa-exit' : 'fm-pdv-exit', { cancelable: true }))) return onExit(...args) } : onExit}
          menuTriggerRef={menuTrigger}
          isMobileNavOpen={isMobileNavOpen}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
        />
        <main className="fm-content" id="main-content">
          {checking ? <p role="status">Verificando acesso…</p>
            : restricted || !mayOpen(pages, active) ? (
              <section className="fm-denied" role="alert">
                <strong>403</strong>
                <h1>Acesso restrito</h1>
                <p>Você não possui permissão para acessar esta funcionalidade. Caso necessite de acesso, entre em contato com o responsável pelo estabelecimento.</p>
                <Link to="/" replace>Voltar ao início</Link>
              </section>
            ) : <Outlet />}
        </main>
      </div>
    </div>
  )
}

export default App
