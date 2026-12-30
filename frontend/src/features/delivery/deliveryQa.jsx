/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/deliveryQa.jsx
 * @module Delivery
 * @layer UI
 * @description EN: Isolated shell using the existing layout / PT: Laboratório isolado reutilizando o layout existente
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FIX | Separate QA components for Fast Refresh / Separação dos componentes QA para Fast Refresh
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Isolated React shell / Layout React isolado
 */
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {ChakraProvider} from '@chakra-ui/react'
import {createMemoryRouter,RouterProvider} from 'react-router-dom'
import {system} from '../../theme/system.js'
import {routePaths,navigation} from '../../layouts/components/navigation.js'
import {QaPlaceholder,QaRegions,QaShell} from './DeliveryQaComponents.jsx'
import {qaAllowed} from './regionsModel.js'
import '../../index.css'

// EN: Synthetic navigation capabilities exist exclusively in this isolated entry.
// PT: Capacidades sintéticas de navegação existem apenas nesta entrada isolada.
const pages=navigation.filter(item=>!item.disabled).map(item=>item.target??item.id)
const labels=Object.fromEntries(navigation.map(item=>[item.target??item.id,item.label]))
const root=createRoot(document.getElementById('root'))
if(qaAllowed(import.meta.env.MODE,import.meta.env.DEV,window.location.hostname)){
  const router=createMemoryRouter([{path:'/',element:<QaShell pages={pages}/>,children:pages.map(id=>({...(id==='overview'?{index:true}:{path:routePaths[id]}),handle:{active:id},element:id==='delivery-admin'?<QaRegions/>:<QaPlaceholder label={labels[id]}/>}))}],{initialEntries:[routePaths['delivery-admin']]})
  root.render(<StrictMode><ChakraProvider value={system}><RouterProvider router={router}/></ChakraProvider></StrictMode>)
}else root.render(<main role="alert">Laboratório Delivery disponível somente no modo de desenvolvimento QA local autorizado.</main>)
