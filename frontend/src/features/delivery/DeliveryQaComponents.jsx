/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/DeliveryQaComponents.jsx
 * @module Delivery
 * @layer UI
 * @description EN: Exported isolated QA components / PT: Componentes exportados do laboratório isolado
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Split QA components from bootstrap / Separação dos componentes da inicialização QA
 */
import {useState} from 'react'
import {PageAccess} from '../auth/services/pageAccess.js'
import App from '../../App.jsx'
import DeliveryRegions from './DeliveryRegions.jsx'
import {initialRegions,saveRegion,saveMinimum} from './regionsModel.js'

export function QaPlaceholder({label}){return <section><h1>{label}</h1><p>LAB QA · Apenas referência de navegação. Nenhuma operação deste módulo está disponível neste laboratório.</p></section>}
export function QaRegions(){
  const [state,setState]=useState(initialRegions),[notice,setNotice]=useState('')
  const rights={read:true,create:true,edit:true,status:true,define:true,fee:true,minimum:true}
  return <DeliveryRegions state={state} rights={rights} qa notice={notice} onSave={(draft,id,options)=>{setState(saveRegion(state,draft,id,{...options,at:new Date().toISOString()}));setNotice('Região salva na simulação.');return true}} onMinimum={(enabled,amount)=>{setState(saveMinimum(state,enabled,amount,new Date().toISOString()));setNotice('Configuração salva na simulação.');return true}}/>
}
export function QaShell({pages}){
  const [ended,setEnded]=useState(false)
  if(ended)return <main role="status">Laboratório encerrado. Recarregue a página para iniciar uma nova simulação.</main>
  return <PageAccess.Provider value={pages}><App operator="Proprietário fictício · QA" checking={false} restricted={false} onExit={()=>setEnded(true)}/></PageAccess.Provider>
}
