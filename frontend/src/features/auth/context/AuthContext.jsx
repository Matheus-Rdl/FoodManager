/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/context/AuthContext.jsx
 * @module Auth
 * @layer Application
 * @description EN: Development-only sign-in demo / PT: Demonstração de acesso em desenvolvimento
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import App from '../../../App.jsx'
import Login from '../pages/Login.jsx'
import FirstAccess from '../pages/FirstAccess.jsx'
import { createDemo } from '../services/authDemo.js'
import '../styles/auth.css'

export default function AuthGate() {
  const [demo] = useState(createDemo)
  const [session, setSession] = useState({})
  const navigate = useNavigate()

  function exit(reason) {
    setSession({ notice: demo.end(reason) })
    navigate('/', { replace: true })
  }

  if (session.operator) return <App operator={session.operator} onExit={exit} />

  return (
    <main className="fm-access">
      <section className="fm-ticket" aria-labelledby="access-title">
        <header>
          <span>Pastelaria</span>
          <strong>Dois Irmãos</strong>
          <small>DEMONSTRAÇÃO</small>
        </header>
        {session.first
          ? <FirstAccess submit={demo.change} onSuccess={setSession} onCancel={() => exit()} />
          : <Login submit={demo.login} onSuccess={setSession} notice={session.notice} />}
        <footer>Food<span>Manager</span></footer>
      </section>
    </main>
  )
}
