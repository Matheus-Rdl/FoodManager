/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/historyModel.js
 * @module People
 * @layer Domain
 * @description EN: History filters and report projection / PT: Filtros e projeção de relatório
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 */
export const eventLabels=Object.freeze({'person.created':'Cadastro da pessoa','person.edited':'Alteração cadastral','bond.created':'Criação de vínculo','bond.edited':'Edição de vínculo e funções',startAbsence:'Registro de ausência',changeExpectedReturn:'Alteração da previsão de retorno',returnFromAbsence:'Retorno profissional',terminate:'Encerramento de vínculo',rehire:'Recontratação','account.created':'Criação de conta','account.suspended':'Suspensão de acesso','account.reactivated':'Reativação de acesso','account.passwordReset':'Redefinição técnica de senha','account.sessionsRevoked':'Encerramento de sessões','account.terminated':'Encerramento de acesso','account.permissionsChanged':'Alteração de permissões'});
const statuses={active:'Ativo',vacation:'Férias',leave:'Afastado',terminated:'Encerrado',suspended:'Suspenso'};
const labels={kind:'Tipo de vínculo',start:'Início do vínculo',functions:'Funções',status:'Situação',absenceStart:'Início da ausência',expectedReturn:'Previsão de retorno',terminationDate:'Data de encerramento'};
export const emptyHistoryFilters=()=>({from:'',to:'',type:'all',actor:''});
export function dateText(s){return s?.split('-').reverse().join('/') || '—'}
export const timeText=at=>new Date(at).toLocaleString('pt-BR');
export function historyPayload(id,filters,cursor=null,exporting=false) {
  // EN: Local civil dates map to the browser's local midnight; end is exclusive.
  // PT: Datas civis correspondem à meia-noite local; limite final exclusivo.
  function boundary(value,end){
    if(!value)return null;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new Error('Data inválida.');
    const [y,m,d]=value.split('-').map(Number);
    const local=new Date(y,m-1,d);
    if(local.getFullYear()!==y||local.getMonth()!==m-1||local.getDate()!==d)throw new Error('Data inválida.');
    if(end)local.setDate(local.getDate()+1);
    return local.getTime();
  }
  const from=boundary(filters.from,false),to=boundary(filters.to,true),actor=filters.actor.trim()||null;
  if(from!==null&&to!==null&&from>=to)throw new Error('Confira o período.');
  if(actor&&!/^[a-zA-Z0-9_-]{1,80}$/.test(actor))throw new Error('Informe o identificador do operador.');
  return {id,from,to,type:filters.type,actor,cursor,export:exporting};
}
export function snapshotFields(value){
  if(!value)return [];
  return Object.entries(labels).filter(([key])=>Object.hasOwn(value,key)).map(([key,label])=>[label,key==='functions'?(value[key]?.join(' · ')||'Sem função'):key==='status'?(statuses[value[key]]||'—'):['start','absenceStart','expectedReturn','terminationDate'].includes(key)?dateText(value[key]):value[key]||'—']);
}
export function eventTitle(row){return Object.hasOwn(eventLabels,row.type)?eventLabels[row.type]:'Evento registrado'}
