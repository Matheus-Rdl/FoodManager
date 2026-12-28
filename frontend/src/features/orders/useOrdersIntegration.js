/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/useOrdersIntegration.js
 * @module Orders
 * @layer Application
 * @description EN: Browser lifecycle for persistent orders / PT: Ciclo do navegador para pedidos persistentes
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Scoped three second polling / Consulta delimitada de três segundos
 */
import {useCallback,useEffect,useEffectEvent,useRef,useState,useSyncExternalStore} from 'react'
import {createOrdersSync} from './ordersSync.js'
export function useOrdersIntegration(enabled,scopeKey,onExpired,selectedModes){
  const [sync]=useState(()=>createOrdersSync()),[sound,setSound]=useState(false)
  const s=useSyncExternalStore(sync.subscribe,sync.getSnapshot,sync.getSnapshot)
  const audio=useRef(null),lastSeen=useRef({shift:null,ids:new Set()})
  const expired=useEffectEvent(()=>onExpired?.())
  useEffect(()=>{if(enabled&&s.error==='Sessão encerrada.')expired()},[enabled,s.error])
  useEffect(()=>{
    if(!enabled)return
    const refresh=()=>{if(navigator.onLine!==false&&document.visibilityState==='visible')void sync.refresh()}
    const online=()=>{if(navigator.onLine!==false)void sync.start()}
    const offline=()=>sync.suspend()
    const first=setTimeout(online,0),timer=setInterval(refresh,3000)
    window.addEventListener('online',online);window.addEventListener('offline',offline);window.addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh)
    return()=>{clearTimeout(first);clearInterval(timer);window.removeEventListener('online',online);window.removeEventListener('offline',offline);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);sync.stop()}
  },[enabled,scopeKey,sync])
  useEffect(()=>{
    if(!enabled||!s.verified){lastSeen.current={shift:null,ids:new Set()};return}
    const previous=lastSeen.current,arrived=previous.shift===s.shift&&s.orders.some(o=>!previous.ids.has(o.id)&&(selectedModes===undefined||selectedModes.includes(o.mode)));lastSeen.current={shift:s.shift,ids:new Set(s.orders.map(o=>o.id))}
    const ctx=audio.current;if(!arrived||!sound||!ctx||ctx.state!=='running')return
    try{const oscillator=ctx.createOscillator(),gain=ctx.createGain();oscillator.frequency.value=660;gain.gain.value=.025;oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+.12)}catch{/* EN: Visual cue remains. PT: Aviso visual permanece. */}
  },[enabled,s.verified,s.shift,s.orders,sound,selectedModes])
  useEffect(()=>()=>{const ctx=audio.current;audio.current=null;if(ctx)void ctx.close().catch(()=>{})},[])
  const toggleSound=()=>{if(sound){setSound(false);return}try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;const ctx=audio.current??new Audio();audio.current=ctx;void ctx.resume().then(()=>setSound(ctx.state==='running')).catch(()=>setSound(false))}catch{setSound(false)}}
  const confirmed=useCallback(()=>{if(navigator.onLine!==false)void sync.refresh({afterMutation:true})},[sync])
  return {state:s,sound,toggleSound,confirmed,refresh:()=>{if(navigator.onLine!==false)void sync.start()},change:async(id,stage)=>{if(navigator.onLine!==false)await sync.change(id,stage)}}
}
