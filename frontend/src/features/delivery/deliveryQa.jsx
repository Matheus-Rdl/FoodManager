/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/deliveryQa.jsx
 * @module Delivery
 * @layer UI
 * @description EN: Isolated shell using the existing layout / PT: Laboratório isolado reutilizando o layout existente
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Isolated React shell / Layout React isolado
 */
import {StrictMode,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {ChakraProvider} from '@chakra-ui/react'
import {createMemoryRouter,RouterProvider} from 'react-router-dom'
import {system} from '../../theme/system.js'
import {PageAccess} from '../auth/services/pageAccess.js'
import {routePaths,navigation} from '../../layouts/components/navigation.js'
import App from '../../App.jsx'
import DeliveryRegions from './DeliveryRegions.jsx'
import {qaAllowed} from './regionsModel.js'
import '../../index.css'

// EN: Synthetic navigation capabilities exist exclusively in this isolated entry.
// PT: Capacidades sintéticas de navegação existem apenas nesta entrada isolada.
const pages=navigation.filter(item=>!item.disabled).map(item=>item.target??item.id)
const labels=Object.fromEntries(navigation.map(item=>[item.target??item.id,item.label]))
function QaPlaceholder({label}){return <section><h1>{label}</h1><p>LAB QA · Apenas referência de navegação. Nenhuma operação deste módulo está disponível neste laboratório.</p></section>}
function QaShell(){
  const [ended,setEnded]=useState(false)
  if(ended)return <main role="status">Laboratório encerrado. Recarregue a página para iniciar uma nova simulação.</main>
  return <PageAccess.Provider value={pages}><App operator="Proprietário fictício · QA" checking={false} restricted={false} onExit={()=>setEnded(true)}/></PageAccess.Provider>
}
const root=createRoot(document.getElementById('root'))
if(qaAllowed(import.meta.env.MODE,import.meta.env.DEV,window.location.hostname)){
  const router=createMemoryRouter([{path:'/',element:<QaShell/>,children:pages.map(id=>({...(id==='overview'?{index:true}:{path:routePaths[id]}),handle:{active:id},element:id==='delivery-admin'?<DeliveryRegions/>:<QaPlaceholder label={labels[id]}/>}))}],{initialEntries:[routePaths['delivery-admin']]})
  root.render(<StrictMode><ChakraProvider value={system}><RouterProvider router={router}/></ChakraProvider></StrictMode>)
}else root.render(<main role="alert">Laboratório Delivery disponível somente no modo de desenvolvimento QA local autorizado.</main>)
