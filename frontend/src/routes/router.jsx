/* ERP COMPANY — FOODMANAGER
 * @file src/routes/router.jsx
 * @module Frontend
 * @layer Application
 * @description EN: Application routes.
 *              PT: Rotas da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 1.13.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 1.13.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-23 | 1.13.0 | Matheus Rodrigues | TEST | Isolated PDV preview / Prévia isolada do PDV
 * @history 2026-12-23 | 1.12.0 | Matheus Rodrigues | FEAT | Integrated cash route and isolated preview / Rota de Caixa integrada e prévia isolada
 * @history 2026-12-23 | 1.11.2 | Matheus Rodrigues | TEST | Isolated cash preview route / Rota isolada da prévia do Caixa
 * @history 2026-12-22 | 1.11.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
 * @history 2026-12-21 | 1.11.0 | Matheus Rodrigues | FEAT | Persistent product route and isolated preview / Rota persistente de produtos e prévia isolada
 * @history 2026-12-21 | 1.10.0 | Matheus Rodrigues | TEST | Isolated product preview / Prévia isolada de produtos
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

// EN: Compile the cash preview only into the explicit QA build.
// PT: Compilar a prévia do Caixa somente no build QA explícito.
const pdvPreview = import.meta.env.MODE === 'qa-pdv' && window.location.hostname === '127.0.0.1'
const cashRoute = pdvPreview
  ? [{ path: routePaths.sales, handle: { active: 'sales' }, lazy: async () => ({ Component: (await import('../features/pdv/PdvPreview.jsx')).default }) }]
  : import.meta.env.MODE === 'qa-cash' && window.location.hostname === '127.0.0.1'
  ? [{ path: routePaths.sales, handle: { active: 'sales' }, lazy: async () => ({ Component: (await import('../features/cash/CashPreview.jsx')).default }) }]
  : [{ path: routePaths.sales, handle: { active: 'sales' }, lazy: async () => ({ Component: (await import('../features/cash/CashIntegrated.jsx')).default }) }]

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
      { path: routePaths['delivery-admin'], handle: { active: 'delivery-admin' }, lazy: async () => ({ Component: (await import('../features/delivery/DeliveryIntegrated.jsx')).default }) },
      ...cashRoute,
      ...pendingModules.filter(({ id }) => !cashRoute.length || id !== 'sales').map(({ id, label }) => ({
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
