/* ERP COMPANY — FOODMANAGER
 * @file src/pdvTablet.jsx
 * @module PDV QA
 * @layer UI
 * @description EN: Standalone tablet preview / PT: Prévia independente para tablet
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Orders QA entry / Entrada QA de Pedidos
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Standalone tablet preview / Prévia independente para tablet
 */
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {createMemoryRouter,RouterProvider} from 'react-router-dom'
import {Simulation} from './features/pdv/PdvPreview.jsx'
import './pdvTablet.css'

// EN: No authenticated router, API, storage or real credentials. PT: Sem roteador autenticado, API, armazenamento ou credenciais reais.
const router=createMemoryRouter([{path:'/',element:<main className="tablet-qa"><aside className="tablet-qa-warning">QA visual — dados fictícios. Não informe dados reais. Sem login, vendas ou sincronização real.</aside><Simulation operator="Operador fictício" initialDevice="tablet" ordersLab={window.location.hash==='#pedidos'}/></main>}])
createRoot(document.getElementById('root')).render(import.meta.env.MODE==='qa-pdv-tablet'?<StrictMode><RouterProvider router={router}/></StrictMode>:<p role="alert">Entrada exclusiva do build QA tablet.</p>)
