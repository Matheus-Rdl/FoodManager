import { useCallback, useRef, useState } from 'react'
import { Outlet, useMatches, useNavigate } from 'react-router-dom'
import Header from './layouts/components/Header.jsx'
import NavBar from './layouts/components/Sidebar.jsx'
import { routePaths } from './layouts/components/navigation.js'
import './App.css'

function App() {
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
