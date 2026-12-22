/* ERP COMPANY — FOODMANAGER
 * @file src/routes/router.jsx
 * @module Frontend
 * @layer Application
 * @description EN: Application routes.
 *              PT: Rotas da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 1.11.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 1.11.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
 * @history 2026-12-21 | 1.11.0 | Matheus Rodrigues | FEAT | Persistent product route and isolated preview / Rota persistente de produtos e prévia isolada
 * @history 2026-12-21 | 1.10.0 | Matheus Rodrigues | TEST | Isolated product preview / Prévia isolada de produtos
 * @history 2026-12-18 | 1.9.0 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 1.8.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
 * @history 2026-12-18 | 1.7.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-18 | 1.6.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 */

import { createBrowserRouter, Navigate } from 'react-router-dom'
import AuthGate from '../features/auth/context/AuthContext.jsx'
import Home from '../features/home/pages/Home.jsx'
import { financialRoute } from '../features/financial/routes/financialRoutes.jsx'
import SettingsPage from '../features/settings/pages/SettingsPage.jsx'
import PendingModulePage from '../components/global/feedback/PendingModulePage.jsx'
import NotFound from '../components/global/feedback/NotFound.jsx'
import { pendingModules, routePaths } from '../layouts/components/navigation.js'

// EN: Preserve only known legacy paths. PT: Converter apenas endereços antigos conhecidos.
const legacy = window.location.hash.slice(1)
if (window.location.pathname === '/' && [...Object.values(routePaths), '/financeiro'].includes(legacy)) {
  window.history.replaceState(window.history.state, '', legacy)
}

// EN: Preview only in the explicit loopback build; ordinary builds use the real API.
// PT: Prévia apenas no build local explícito; builds comuns usam a API real.
const productPreview = import.meta.env.MODE === 'qa-products' && window.location.hostname === '127.0.0.1'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AuthGate />,
    children: [
      { index: true, element: <Home />, handle: { active: 'overview' } },
      { path: 'configurar', element: <Navigate to="/" replace />, handle: { active: 'overview' } },
      financialRoute,
      { path: 'cadastros/:personId?/:tab?', handle: { active:'people' },
        lazy: async () => ({ Component: (await import('../features/people/People.jsx')).default }) },
      { path: routePaths.products, handle: { active: 'products' },
        lazy: async () => ({ Component: productPreview
          ? (await import('../features/products/ProductsPreview.jsx')).default
          : (await import('../features/products/ProductsIntegrated.jsx')).default }) },
      ...pendingModules.map(({ id, label }) => ({
        path: routePaths[id],
        element: <PendingModulePage title={label} />,
        handle: { active: id },
      })),
      { path: routePaths.settings, element: <SettingsPage />, handle: { active: 'settings' } },
      ...['estabelecimento', 'operacao', 'categorias', 'funcoes', 'pagamentos', 'maquininhas'].map(section => ({
        path: routePaths.settings + '/' + section, element: <SettingsPage section={section} />, handle: { active: 'settings' },
      })),
      { path: '*', element: <NotFound />, handle: { active: 'not-found' } },
    ],
  },
])
