/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/LifecyclePanel.jsx
 * @module People
 * @layer UI
 * @description EN: Professional status and lifecycle dialogs / PT: Situação e diálogos do ciclo profissional
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | STYLE | Independent profile cards / Cartões independentes do perfil
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Professional status / Situação profissional
 */
import {useState,useRef} from 'react'
import WorkFields from './WorkFields.jsx'
import WorkDialog from './WorkDialog.jsx'
import {actionLabels,formatDate,lifecycleCommand} from './lifecycleModel.js'
import {request,message} from './model.js'

export function LifecycleDialog({id,revision,view,action,work,access,onClose,onSaved}){
  const [draft,set]=useState(()=>({status:'vacation',start:view.today,date:view.today,expectedReturn:view.absence?.expectedReturn || view.today,suspendAccess:false,reason:'',notes:'',kind:work.value?.kind || '',jobIds:[...(work.value?.jobIds || [])]}))
  const [initial]=useState(()=>JSON.stringify(draft))
  const [busy,wait]=useState(false)
  const committed=useRef(false)
  const [error,fail]=useState('')
  const update=patch=>{set(old=>({...old,...patch}));fail('')}
  const dateField=(label,key,min,max)=><label>{label}<input type="date" required value={draft[key]} min={min} max={max} onChange={e=>update({[key]:e.target.value})}/></label>
  async function submit(e){
    e.preventDefault()
    if(busy || committed.current)return
    let command
    try{command=lifecycleCommand(action,draft,view,work,access)}catch(e){fail(e.message);return}
    wait(true);fail('')
    try{
      // EN: Reserved contract. Only advertised server capabilities enable this dialog.
      // PT: Contrato reservado. Somente capacidades anunciadas pelo servidor habilitam este diálogo.
      await request('/lifecycle',{id,revision,command})
      committed.current=true
      onSaved(id)
    }catch(e){fail((action==='terminate' || (action==='startAbsence' && draft.suspendAccess))?'Não foi possível confirmar a operação. A conta pode ter sido suspensa por segurança. Consulte o vínculo e a aba Acesso antes de repetir.':e.status===409?'Operação bloqueada por alteração concorrente ou pendência. Consulte o vínculo antes de repetir.':message(e))}
    finally{wait(false)}
  }
  return <WorkDialog title={actionLabels[action]} dirty={JSON.stringify(draft)!==initial} busy={busy} committed={committed} error={error} onClose={onClose} onSubmit={submit} submitLabel={action==='terminate'?'Confirmar encerramento':'Confirmar'}>
    {action==='startAbsence' && <>
      <label>Tipo de ausência<select value={draft.status} onChange={e=>update({status:e.target.value})}><option value="vacation">Férias</option><option value="leave">Afastamento</option></select></label>
      <div className="p-grid">{dateField('Início','start',view.start,view.today)}{dateField('Previsão de retorno','expectedReturn',draft.start)}</div>
      <label className="p-work-checkbox"><input type="checkbox" disabled={!view.suspendAccessAvailable} checked={draft.suspendAccess} onChange={e=>update({suspendAccess:e.target.checked})}/>Suspender acesso nesta unidade durante a ausência</label>
      {!view.suspendAccessAvailable && <p role="status">Suspensão indisponível para este vínculo ou perfil. A ausência não modificará o acesso.</p>}
      {draft.suspendAccess && <p>As sessões serão encerradas e credenciais provisórias invalidadas. Após o retorno, será necessário autorizar o acesso novamente.</p>}
    </>}
    {action==='changeExpectedReturn' && <>{dateField('Nova previsão de retorno','expectedReturn',view.absence.start)}<p>O histórico do período será preservado pelo servidor.</p></>}
    {action==='returnFromAbsence' && <>{dateField('Data de retorno','date',view.absence.start,view.today)}<p>O retorno não restabelece automaticamente acessos suspensos.</p></>}
    {action==='terminate' && <>
      {dateField('Data de encerramento','date',view.absence?.start ?? view.start,view.today)}
      <label>Motivo do encerramento<input required maxLength={120} value={draft.reason} onChange={e=>update({reason:e.target.value})}/></label>
      <label>Observação restrita (opcional)<textarea maxLength={500} value={draft.notes} onChange={e=>update({notes:e.target.value})}/></label>
      <p>No laboratório, o servidor verifica responsabilidades já registradas. A conta comum desta unidade ficará suspensa, as sessões e credenciais serão invalidadas. Não será restaurada automaticamente.</p>
    </>}
    {action==='rehire' && <><WorkFields draft={draft} update={update} jobs={work.jobs} kinds={work.kinds} access={access} min={view.terminationDate} max={view.today}/><p>O código da pessoa é preservado. O novo acesso exige autorização própria.</p></>}
  </WorkDialog>
}

export default function LifecyclePanel({view,onAction}){
  return <section className="p-card p-work-status" aria-label="Situação profissional">
    <div className="p-bar"><h2>Situação profissional</h2><span className={view.status==='active'?'p-badge':'p-muted'}>{view.label}</span></div>
    {!view.ready?<p>A consulta e as alterações de situação dependem da integração do ciclo profissional no servidor.</p>:<>
      {view.absence && <dl><div><dt>Início da ausência</dt><dd>{formatDate(view.absence.start)}</dd></div><div><dt>Previsão de retorno</dt><dd>{formatDate(view.absence.expectedReturn)}</dd></div><div><dt>Suspensão solicitada</dt><dd>{view.absence.suspendAccess?'Sim':'Não'}</dd></div></dl>}
      {view.status==='terminated' && <p>Encerrado em {formatDate(view.terminationDate)}.</p>}
      {view.returnDue && <p role="status">Retorno previsto atingido. Confira a situação profissional.</p>}
      <div className="p-flex">{view.actions.filter(a=>a!=='terminate' && a!=='rehire').map(a=><button key={a} type="button" onClick={()=>onAction(a)}>{actionLabels[a]}</button>)}</div>
    </>}
  </section>
}
