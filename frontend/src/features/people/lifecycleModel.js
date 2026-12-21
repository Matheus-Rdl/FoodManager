/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/lifecycleModel.js
 * @module People
 * @layer Domain
 * @description EN: Professional lifecycle UI contract / PT: Contrato visual do ciclo profissional
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Lifecycle UI contract / Contrato visual do ciclo profissional
 */

export const statusLabels=Object.freeze({active:'Ativo',vacation:'Férias',leave:'Afastado',terminated:'Encerrado'})
export const actionLabels=Object.freeze({startAbsence:'Registrar ausência',changeExpectedReturn:'Alterar previsão de retorno',returnFromAbsence:'Registrar retorno',terminate:'Encerrar vínculo',rehire:'Recontratar profissional'})
const allowed=Object.freeze({active:['startAbsence','terminate'],vacation:['changeExpectedReturn','returnFromAbsence','terminate'],leave:['changeExpectedReturn','returnFromAbsence','terminate'],terminated:['rehire']})
const iso=value=>typeof value==='string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value
export const formatDate=value=>iso(value)?value.split('-').reverse().join('/'):'—'
export const workChanged=(value,draft,review=false)=>review===true || value?.kind!==draft.kind || value?.start!==draft.start || JSON.stringify([...(value?.jobIds || [])].sort())!==JSON.stringify([...draft.jobIds].sort())
// EN: Legacy read projection is not proof of a professional lifecycle state.
// PT: A projeção legada não comprova a situação do ciclo profissional.
export function lifecycleView(work){
  const l=work?.lifecycle
  if (!work?.value) return {label:'Sem vínculo',ready:false,actions:[]}
  if (!l || l.contract!==1 || !Object.hasOwn(statusLabels,l.status) || !iso(l.start) || !iso(l.today) || !Number.isInteger(work.revision) || work.revision<0) return {label:'Situação não disponível',ready:false,actions:[]}
  if (['vacation','leave'].includes(l.status) && (!iso(l.absence?.start) || !iso(l.absence?.expectedReturn) || l.absence.start<l.start || l.absence.expectedReturn<l.absence.start || typeof l.absence.suspendAccess!=='boolean')) return {label:'Situação não disponível',ready:false,actions:[]}
  if (l.status==='terminated' && (!iso(l.termination?.date) || l.termination.date<l.start)) return {label:'Situação não disponível',ready:false,actions:[]}
  return {label:statusLabels[l.status],ready:true,status:l.status,start:l.start,today:l.today,absence:['vacation','leave'].includes(l.status)?{start:l.absence.start,expectedReturn:l.absence.expectedReturn,suspendAccess:l.absence.suspendAccess}:null,terminationDate:l.status==='terminated'?l.termination.date:undefined,returnDue:l.returnDue===true,suspendAccessAvailable:l.suspendAccessAvailable===true,
    terminationBlock:['pendingProviders','protectedAccount','responsibilities'].includes(l.terminationBlock)?l.terminationBlock:undefined,
    actions:work.editable===true?allowed[l.status].filter(a=>l.actions?.[a]===true):[]}
}
// EN: Never send scope, rights, generated link identifiers or account state from the UI.
// PT: Nunca enviar escopo, direitos, identificadores gerados de vínculo ou estado da conta pela UI.
export function lifecycleCommand(action,draft,view,work,access){
  if (!view.ready || !view.actions.includes(action)) throw new Error('Ação indisponível.')
  const actual=(date,min)=>iso(date) && date>=min && date<=view.today
  const require=ok=>{if(!ok)throw new Error('Confira os campos e as datas da operação.')}
  switch(action){
    case 'startAbsence':
      require(['vacation','leave'].includes(draft.status) && actual(draft.start,view.start) && iso(draft.expectedReturn) && draft.expectedReturn>=draft.start && typeof draft.suspendAccess==='boolean' && (!draft.suspendAccess || view.suspendAccessAvailable===true))
      return {type:action,status:draft.status,start:draft.start,expectedReturn:draft.expectedReturn,suspendAccess:draft.suspendAccess}
    case 'changeExpectedReturn':
      require(iso(draft.expectedReturn) && draft.expectedReturn>=view.absence.start && draft.expectedReturn!==view.absence.expectedReturn)
      return {type:action,expectedReturn:draft.expectedReturn}
    case 'returnFromAbsence':
      require(actual(draft.date,view.absence.start))
      return {type:action,date:draft.date}
    case 'terminate': {
      const reason=typeof draft.reason==='string'?draft.reason.trim():''
      const notes=typeof draft.notes==='string'?draft.notes.trim():''
      require(actual(draft.date,view.absence?.start ?? view.start) && reason.length>0 && reason.length<=120 && notes.length<=500)
      return {type:action,date:draft.date,reason,notes}
    }
    case 'rehire':
      require(actual(draft.start,view.terminationDate) && typeof draft.kind==='string' && draft.kind.trim().length>0 && draft.kind.trim().length<=60 && Array.isArray(draft.jobIds) && new Set(draft.jobIds).size===draft.jobIds.length && draft.jobIds.every(id=>work?.jobs?.some(j=>j.id===id)) && (access?.multiple===true || draft.jobIds.length<=1) && (access?.fields===true || work?.kinds?.includes(draft.kind.trim())))
      return {type:action,start:draft.start,kind:draft.kind.trim(),jobIds:[...draft.jobIds]}
    default: throw new Error('Ação indisponível.')
  }
}
