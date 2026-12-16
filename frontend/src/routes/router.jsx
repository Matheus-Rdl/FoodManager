/* ERP COMPANY — FOODMANAGER
 * @file src/routes/router.jsx
 * @module Frontend
 * @layer Application
 * @description EN: Application routes.
 *              PT: Rotas da aplicação.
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

import { createHashRouter } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Home from '../features/home/pages/Home.jsx'
import { financialRoute } from '../features/financial/routes/financialRoutes.jsx'
import SettingsPage from '../features/settings/pages/SettingsPage.jsx'
import PendingModulePage from '../components/global/feedback/PendingModulePage.jsx'
import NotFound from '../components/global/feedback/NotFound.jsx'
import { pendingModules, routePaths } from '../layouts/components/navigation.js'

// Hash routing segue o DanceManager e permite recarregar URLs na Vercel
// sem exigir regras de reescrita para as rotas internas do frontend.
// Fail closed until server authentication exists. / Bloquear até haver autenticação no servidor.
const Demo = import.meta.env.DEV
  ? lazy(() => import('../features/auth/context/AuthContext.jsx'))
  : null

export const router = createHashRouter([
  {
    path: '/',
    element: Demo
      ? <Suspense fallback={<main>Carregando…</main>}><Demo /></Suspense>
      : <main role="status">Acesso indisponível. Autenticação em desenvolvimento.</main>,
    children: [
      { index: true, element: <Home />, handle: { active: 'overview' } },
      financialRoute,
      ...pendingModules.map(({ id, label }) => ({
        path: routePaths[id],
        element: <PendingModulePage title={label} />,
        handle: { active: id },
      })),
      { path: routePaths.settings, element: <SettingsPage />, handle: { active: 'settings' } },
      { path: '*', element: <NotFound /> },
    ],
  },
])
