import { createHashRouter } from 'react-router-dom'
import App from '../App.jsx'
import Home from '../features/home/pages/Home.jsx'
import { financialRoute } from '../features/financial/routes/financialRoutes.jsx'
import SettingsPage from '../features/settings/pages/SettingsPage.jsx'
import PendingModulePage from '../components/global/feedback/PendingModulePage.jsx'
import NotFound from '../components/global/feedback/NotFound.jsx'
import { pendingModules, routePaths } from '../layouts/components/navigation.js'

// Hash routing segue o DanceManager e permite recarregar URLs na Vercel
// sem exigir regras de reescrita para as rotas internas do frontend.
export const router = createHashRouter([
  {
    path: '/',
    element: <App />,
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
