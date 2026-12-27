/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/cartController.js
 * @module PDV
 * @layer Application
 * @description EN: In-memory cart lifecycle / PT: Ciclo do carrinho em memória
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Server projection and recovery / Projeção do servidor e recuperação
 */
import {createCartApi,modes} from './cartApi.js'
export const modeLabels={dineIn:'Salão',takeaway:'Viagem',delivery:'Delivery'}
export const contactFields={name:120,phone:40,address:200,number:30,district:100,complement:200,reference:200,note:500}
export const units=d=>d?.lines.reduce((s,l)=>s+l.qty,0)??0
const empty=()=>({workspace:null,active:null,contacts:{},busy:false,verified:false,pending:null,notice:'',lost:false,visible:false,denied:false})
const scopeOf=s=>s?.operator&&s.company&&s.unit?JSON.stringify([s.company,s.unit,s.operator]):null
// EN: Keep this controller only in the AuthGate lifetime; no persistent browser storage.
// PT: Controlador apenas no ciclo do AuthGate; nenhum armazenamento persistente no navegador.
export function createCartController({api=createCartApi(),uuid=()=>crypto.randomUUID()}={}){
  let state=empty(),scope=null,workspaceId=null,gate=null,running=null
  const listeners=new Set()
  const patch=next=>{state={...state,...next};for(const fn of listeners)fn()}
  const stop=()=>{const old=running;running=null;old?.abort()}
  function reset(notice=''){stop();workspaceId=null;gate=null;state=empty();patch({notice})}
  function bind(next){const key=scopeOf(next);if(key!==scope){reset();scope=key}}
  function pause(){gate=null;stop();patch({busy:false,verified:false,visible:false})}
  function deny(){pause();patch({workspace:null,active:null,contacts:{},denied:true,notice:'Acesso ao carrinho não autorizado. Consulte seus acessos.'})}
  const enabled=()=>scope!==null&&gate!==null&&!running&&!state.pending&&!state.lost&&!state.denied
  const ready=()=>enabled()&&state.verified&&state.workspace&&!state.workspace.closed&&state.workspace.catalogRevision===gate
  function publish(w,{selectNew=false}={}){
    workspaceId=w.id
    const previous=state.workspace?.drafts??[]
    const created=selectNew?w.drafts.find(d=>!previous.some(p=>p.id===d.id)):null
    const active=created?.id??(w.drafts.some(d=>d.id===state.active)?state.active:w.drafts[0]?.id??null)
    const contacts=Object.fromEntries(w.drafts.filter(d=>Object.hasOwn(state.contacts,d.id)).map(d=>[d.id,state.contacts[d.id]]))
    const valid=gate!==null&&gate===w.catalogRevision&&!w.closed
    patch({workspace:w,active,contacts,pending:null,lost:false,denied:false,visible:gate!==null,verified:valid,notice:w.invalidatedDrafts.some(d=>previous.some(p=>p.id===d.id))?'Rascunho descartado por alteração de permissões.':valid?'':'Atualize o catálogo antes de continuar.'})
  }
  async function execute(fn){
    if(running||gate===null||!scope)return false
    const ac=new AbortController();running=ac;patch({busy:true})
    try{await fn(ac.signal,()=>running===ac&&!ac.signal.aborted);return running===ac&&!ac.signal.aborted}
    catch(e){
      if(running!==ac||ac.signal.aborted)return false
      if(e.status===401){scope=null;reset('Sessão encerrada. Entre novamente.');return false}
      if(e.status===403){deny();return false}
      // EN: Never replay a command automatically. PT: Nunca repetir automaticamente um comando.
      if([400,422].includes(e.status)){patch({pending:null,verified:false,notice:'Operação recusada. Revise os dados e consulte a situação.'})}
      else patch({verified:false,notice:state.pending?'Resultado não confirmado. Consulte a situação antes de continuar.':'Não foi possível confirmar o carrinho. Consulte novamente.'})
      return false
    }finally{if(running===ac){running=null;patch({busy:false})}}
  }
  async function command(action,input){
    if(!ready())return false
    const w=state.workspace,body={operationId:uuid(),expectedRevision:w.revision,action,input}
    patch({pending:{kind:'command',id:body.operationId,action},verified:false})
    return execute(async(signal,live)=>{const data=await api.command(w.id,body,signal);if(live())publish(data.workspace,{selectNew:action==='createDraft'})})
  }
  async function refresh(){
    if(gate===null||running||!scope)return false
    const p=state.pending,w=workspaceId
    if(!p&&!w)return true
    return execute(async(signal,live)=>{
      let view
      if(p?.kind==='creation'){
        try{view=await api.creation(p.id,signal)}catch(e){if(e.status!==409)throw e;if(live())patch({lost:true,verified:false,notice:'Criação não encontrada ou ainda não confirmada. Consulte novamente ou descarte localmente.'});return}
      }else if(p?.kind==='command'){
        try{view=(await api.receipt(w,p.id,signal)).workspace}catch(e){if(e.status!==409)throw e;try{view=await api.read(w,signal)}catch(readError){if(readError.status!==409)throw readError;if(live())patch({lost:true,verified:false,notice:'Rascunho não confirmado ou perdido. Consulte novamente ou descarte localmente.'});return}if(live()){publish(view);patch({notice:'Recibo não localizado. Confira o estado atual; nenhuma operação foi reenviada.'})}return}
      }else{
        try{view=await api.read(w,signal)}catch(e){if(e.status!==409)throw e;if(live())patch({lost:true,verified:false,notice:'Rascunho não confirmado ou perdido. Consulte novamente ou descarte localmente.'});return}
      }
      if(live())publish(view,{selectNew:p?.action==='createDraft'})
    })
  }
  function setGate(revision){
    if(!Number.isSafeInteger(revision)||revision<0){pause();return}
    const changed=gate!==revision;gate=revision
    if(changed)patch({verified:false,...(!workspaceId&&!state.pending?{denied:false}:{})})
    if(!running)void refresh()
  }
  async function newDraft(){
    if(!enabled())return false
    if(!workspaceId||state.workspace?.closed){
      const correlation=uuid();patch({workspace:null,active:null,contacts:{},pending:{kind:'creation',id:correlation},verified:false})
      const done=await execute(async(signal,live)=>{const w=await api.create(correlation,signal);if(live())publish(w)})
      if(!done||!ready())return false
    }
    const mode=modes.find(m=>state.workspace?.allowedModes.includes(m))
    return mode?command('createDraft',{mode}):false
  }
  function select(id){if(state.visible&&state.workspace?.drafts.some(d=>d.id===id))patch({active:id})}
  function contact(id,key,value){if(!ready()||!state.workspace.drafts.some(d=>d.id===id)||!Object.hasOwn(contactFields,key)||typeof value!=='string'||value.length>contactFields[key])return;patch({contacts:{...state.contacts,[id]:{...state.contacts[id],[key]:value}}})}
  async function discard(){if(ready()){const ok=await command('close',{});if(!ok)return false}reset();return true}
  function abandon(){const current=gate;reset('Referência local descartada. Rascunhos não confirmados podem expirar no servidor.');gate=current}
  return {bind,reset,abandon,pause,deny,setGate,refresh,command,newDraft,select,contact,discard,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},getSnapshot:()=>state}
}
