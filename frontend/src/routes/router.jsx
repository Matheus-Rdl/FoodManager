/* ERP COMPANY — FOODMANAGER
 * @file src/routes/router.jsx
 * @module Frontend
 * @layer Application
 * @description EN: Application routes.
 *              PT: Rotas da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import { createHashRouter } from 'react-router-dom'
import AuthGate from '../features/auth/context/AuthContext.jsx'
import Home from '../features/home/pages/Home.jsx'
import { financialRoute } from '../features/financial/routes/financialRoutes.jsx'
import SettingsPage from '../features/settings/pages/SettingsPage.jsx'
import PendingModulePage from '../components/global/feedback/PendingModulePage.jsx'
import NotFound from '../components/global/feedback/NotFound.jsx'
import { pendingModules, routePaths } from '../layouts/components/navigation.js'

// EN: Preserve hash navigation until 27.1. PT: Manter rotas com hash até o 27.1.

export const router = createHashRouter([
  {
    path: '/',
    element: <AuthGate />,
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
