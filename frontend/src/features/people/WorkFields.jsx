/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/WorkFields.jsx
 * @module People
 * @layer UI
 * @description EN: Shared professional bond fields / PT: Campos reutilizáveis do vínculo profissional
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Shared bond fields / Campos compartilhados do vínculo
 */
import {useId} from 'react'
import {JobPermissionSummary} from './Account.jsx'

export default function WorkFields({draft,update,jobs,kinds,access,review=false,min,max,startLocked=false}){
  const listId=useId()
  const toggle=key=>update({jobIds:draft.jobIds.includes(key)?draft.jobIds.filter(id=>id!==key):access.multiple?[...draft.jobIds,key]:[key]})
  const options=kinds.map(k=><option key={k} value={k}>{k}</option>)
  const unavailable=draft.jobIds.filter(id=>!jobs.some(j=>j.id===id))
  return <>
    <div className="p-grid">
      <label>Tipo de vínculo{access.fields?<><input list={listId} required maxLength={60} value={draft.kind} onChange={e=>update({kind:e.target.value})}/><datalist id={listId}>{options}</datalist></>:<select required value={draft.kind} onChange={e=>update({kind:e.target.value})}><option value="">Selecione</option>{options}</select>}</label>
      <label>Data de início<input type="date" required readOnly={startLocked} min={min} max={max} value={draft.start} onChange={e=>update({start:e.target.value})}/></label>
    </div>
    {startLocked && <p>O início do vínculo está preservado por já possuir histórico de situação.</p>}
    <div className="p-functions-picker" role="group" aria-label="Funções">
      <h3>Funções · {draft.jobIds.length}</h3>
      <small>{access.multiple?'Marque todas as funções que a pessoa exerce.':'Selecione uma função.'}</small>
      <div className="p-flex">{jobs.map(j=><button key={j.id} type="button" aria-pressed={draft.jobIds.includes(j.id)} onClick={()=>toggle(j.id)}><i style={{background:j.color}}/>{draft.jobIds.includes(j.id)?'✓ ':''}{j.name}{j.sector?' · '+j.sector:''}</button>)}</div>
      {unavailable.length>0 && <><p>Há funções indisponíveis no catálogo. Revise antes de salvar.</p><button type="button" onClick={()=>update({jobIds:draft.jobIds.filter(id=>!unavailable.includes(id))})}>Retirar funções indisponíveis</button></>}
      {!draft.jobIds.length && <small>Sem função. Nenhuma permissão profissional será concedida.</small>}
      {review && <p>Vínculo antigo. Confira as funções e salve para combinar as permissões.</p>}
    </div>
    {access.manageAccount && draft.jobIds.length>0 && <details className="p-work-rights"><summary>Prévia das permissões acumuladas</summary><JobPermissionSummary jobs={jobs.filter(j=>draft.jobIds.includes(j.id))} preview/></details>}
    <p>A atribuição de funções não cria automaticamente uma conta de acesso.</p>
  </>
}
