/* ERP COMPANY — FOODMANAGER
 * @file src/features/delivery/DeliveryIntegrated.jsx
 * @module Delivery
 * @layer UI
 * @description EN: Authenticated delivery workspace / PT: Área autenticada de Delivery
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Persistent workspace / Área persistente
 */
import {useContext,useEffect,useRef,useState} from 'react'
import {DeviceAccess} from '../auth/services/session.js'
import DeliveryRegions from './DeliveryRegions.jsx'
import {parseCents,validateRegion} from './regionsModel.js'
import {createDeliveryApi,deliveryError} from './deliveryApi.js'
const api=createDeliveryApi()
export default function DeliveryIntegrated(){
  const access=useContext(DeviceAccess)
  const lock=access?.lock
  const [snapshot,setSnapshot]=useState(null),[busy,setBusy]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('')
  const active=useRef(null),loading=useRef(false),lockRef=useRef(lock)
  useEffect(()=>{lockRef.current=lock},[lock])
  useEffect(()=>{
    const controller=new AbortController();active.current=controller;loading.current=true
    api.read(controller.signal).then(data=>{if(!controller.signal.aborted)setSnapshot(data)}).catch(err=>{if(!controller.signal.aborted){setError(deliveryError(err));if(err.status===401)lockRef.current?.(true)}}).finally(()=>{if(!controller.signal.aborted){loading.current=false;setBusy(false)}})
    return()=>{active.current?.abort();active.current=null;loading.current=false}
  },[])
  async function run(operation,mutation=false){
    if(loading.current)return false
    loading.current=true;const controller=new AbortController();active.current=controller;setBusy(true);setError('');setNotice('')
    if(!mutation)setSnapshot(null)
    try{const data=await operation(controller.signal);if(controller.signal.aborted)return false;setSnapshot(data);if(mutation)setNotice('Operação registrada.');return true}
    catch(err){if(!controller.signal.aborted){setSnapshot(null);setError(deliveryError(err,mutation));if(err.status===401)lockRef.current?.(true)}return false}
    finally{if(!controller.signal.aborted){loading.current=false;setBusy(false)}}
  }
  function save(draft,id,confirm){const {errors,value}=validateRegion(draft);if(Object.keys(errors).length)throw Error('Revise os campos destacados.');return run(signal=>api.save({id,revision:snapshot.regionRevision,value,...confirm},signal),true)}
  function minimum(enabled,amount){const cents=parseCents(amount);if(enabled&&(!cents||cents<0))throw Error('Informe um valor mínimo maior que zero.');return run(signal=>api.minimum({revision:snapshot.minimumRevision,value:{enabled,cents:enabled?cents:snapshot.minimum.cents}},signal),true)}
  if(!snapshot)return <section className="fd-regions"><h1>Regiões e taxas</h1>{busy?<p role="status">Consultando Delivery…</p>:<><p role="alert">{error}</p><button onClick={()=>run(signal=>api.read(signal))}>Consultar novamente</button></>}</section>
  return <DeliveryRegions state={snapshot} rights={snapshot.rights} busy={busy} notice={notice} onSave={save} onMinimum={minimum} onRefresh={()=>run(signal=>api.read(signal))}/>
}
