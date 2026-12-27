/* ERP COMPANY — FOODMANAGER
 * @file src/features/orders/ordersSync.js
 * @module Orders
 * @layer Application
 * @description EN: Single-flight polling and reconciliation / PT: Consulta periódica exclusiva e conciliação
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Authoritative order refresh / Atualização autoritativa de pedidos
 */
import {createOrdersApi,orderAction} from './ordersApi.js'
const empty=()=>({orders:[],shift:null,verified:false,busy:false,error:'',lastRead:null,clockOffset:0})
// EN: One request sequence; no mutation replay, no stale publication after stop or denied session.
// PT: Uma sequência por vez; sem reenvio de mutação nem publicação tardia após suspensão ou recusa.
export function createOrdersSync({api=createOrdersApi(),uuid=()=>crypto.randomUUID(),now=Date.now,onArrival=()=>{},onDenied=()=>{}}={}){
  let state=empty(),active=false,running=null,baseline=false,queued=false;const listeners=new Set()
  const patch=v=>{state={...state,...v};for(const fn of listeners)fn()}
  function stop(){active=false;queued=false;baseline=false;const old=running;running=null;old?.abort();patch(empty())}
  function suspend(){queued=false;baseline=false;const old=running;running=null;old?.abort();patch({orders:[],shift:null,verified:false,busy:false,error:'Conexão interrompida. Consulte novamente.',lastRead:null})}
  async function execute(fn){
    if(!active||running)return false
    const ac=new AbortController();running=ac;patch({busy:true})
    const live=()=>active&&running===ac&&!ac.signal.aborted
    try{await fn(ac.signal,live);return live()}
    catch(e){if(!live())return false;baseline=false;patch({orders:[],shift:null,verified:false,error:e.status===409?'Situação alterada ou Caixa indisponível. Consulte novamente.':e.status===403?'Acesso aos pedidos não autorizado.':e.status===401?'Sessão encerrada.':'Atualização não confirmada. Consulte novamente.',lastRead:null});if(e.status===401||e.status===403){active=false;queued=false;onDenied(e.status)};return false}
    finally{if(running===ac){running=null;patch({busy:false});if(queued&&active){queued=false;void refresh()}}}
  }
  async function read(signal,live){const data=await api.list(signal);if(!live())return;const current=new Map(state.orders.map(o=>[o.id,o])),same=baseline&&state.shift===data.shift;let arrivals=0;const at=now();const orders=data.orders.map(o=>{const previous=current.get(o.id);if(same&&!previous)arrivals++;return {...o,freshAt:same?(previous?.freshAt??at):0}});baseline=true;patch({orders,shift:data.shift,verified:true,error:'',lastRead:at,clockOffset:data.serverNow-at});if(arrivals)onArrival(arrivals)}
  function start(){active=true;return refresh()}
  function refresh({afterMutation=false}={}){if(running){if(afterMutation)queued=true;return Promise.resolve(false)}return execute(read)}
  function change(orderId,stage){const o=state.orders.find(row=>row.id===orderId),action=orderAction(stage);if(!active||!state.verified||running||!o||!action||!o.rights[action])return Promise.resolve(false);return execute(async(signal,live)=>{try{await api.command(o,stage,uuid(),signal)}catch(e){if(!live())return;if(e.status===401||e.status===403)throw e;try{await read(signal,live)}catch(readError){if(readError.status===401||readError.status===403)throw readError;throw e}if(live())patch({error:'Resultado da ação não confirmado. Confira a situação atual; nenhuma operação foi reenviada.'});return}await read(signal,live)})}
  return {start,stop,suspend,refresh,change,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},getSnapshot:()=>state}
}
