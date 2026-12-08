import { createHashRouter, Navigate } from 'react-router-dom'
import App from '../App.jsx'
import Home from '../features/home/pages/Home.jsx'
import FinancialGeneral from '../features/financial/pages/FinancialGeneral.jsx'
import SettingsPage from '../features/settings/pages/SettingsPage.jsx'
import UnderConstruction from '../components/global/feedback/UnderConstruction.jsx'
import PendingModulePage from '../components/global/feedback/PendingModulePage.jsx'
import NotFound from '../components/global/feedback/NotFound.jsx'
import { financeItems, pendingModules, routePaths } from '../layouts/components/navigation.js'

// Hash routing segue o DanceManager e permite recarregar URLs na Vercel
// sem exigir regras de reescrita para as rotas internas do frontend.
export const router = createHashRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home />, handle: { active: 'overview' } },
      {
        path: 'financeiro',
        element: <FinancialGeneral />,
        children: [
          { index: true, element: <Navigate to={routePaths['financial-overview']} replace /> },
          ...financeItems.map(([id, label]) => ({
            path: routePaths[id].slice('/financeiro/'.length),
            element: <UnderConstruction title={label} />,
            handle: { active: id },
          })),
        ],
      },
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
