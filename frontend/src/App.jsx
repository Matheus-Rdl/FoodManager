/* ERP COMPANY — FOODMANAGER
 * @file src/App.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Main layout and navigation.
 *              PT: Layout principal e navegação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useCallback, useRef, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router-dom'
import Header from './layouts/components/Header.jsx'
import NavBar from './layouts/components/Sidebar.jsx'
import { routePaths } from './layouts/components/navigation.js'
import './App.css'

function App({ operator, onExit }) {
  const navigate = useNavigate()
  const matches = useMatches()
  const active = matches.at(-1)?.handle?.active ?? ''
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
    if (path && id !== active) navigate(path)
  }

  return (
    <div className="fm-shell">
      <NavBar active={active} onNavigate={handleNavigate} isMobileOpen={isMobileNavOpen} onMobileClose={closeMobileNav} />
      <div className="fm-workspace" inert={isMobileNavOpen}>
        <Header
          operator={operator}
          onExit={onExit}
          menuTriggerRef={menuTrigger}
          isMobileNavOpen={isMobileNavOpen}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
        />
        <main className="fm-content" id="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default App
