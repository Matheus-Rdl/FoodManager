/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/jobRights.js
 * @module Catalogs
 * @layer Domain
 * @description EN: Job permission sets / PT: Conjuntos de permissões por função
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.18.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account permission binding / Vinculação de permissões da conta
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 */

import { permission } from '../auth/permissions.js';
import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { prepare } from './model.js';
import { catalogStore } from './repository.js';

// EN: Explicit allowlist from the delegation matrix. PT: Menus dependem das ações autorizadas.
const definitions = [
  ['staff.create','Pessoas','Cadastrar pessoa sem login','Pessoas'],
  ['order.dineIn','Vendas / PDV','Criar pedido de salão','Vendas / PDV'],
  ['order.takeaway','Vendas / PDV','Criar pedido para viagem','Vendas / PDV'],
  ['order.delivery','Vendas / PDV','Criar pedido de delivery','Vendas / PDV'],
  ['sales.total','Caixa','Consultar faturamento acumulado',null],
].map(([key,group,label,menu])=>({key,group,label,menu})).filter(d=>permission(d.key)?.delegate);
const validId = v => typeof v==='string' && /^[a-f0-9-]{36}$/.test(v);
export function jobOptions(ctx) {
  if (!ctx.manageJobs) return null;
  return {history:ctx.allow('settings.history'),choices:definitions.map(d=>({...d,editable:ctx.allow(d.key)}))};
}
export function jobChange(entries,input,ctx) {
  const {actions,...fields}=input.value;
  const old=entries.find(e=>e.id===input.id && e.type==='job_function');
  const previous=old?.actions ?? [];
  const change=prepare(entries,{...input,value:fields});
  if (actions === undefined) {
    change.record.actions=previous;
    return change;
  }
  if (!ctx.manageJobs) throw new HttpProblem(403);
  if (!Array.isArray(actions) || actions.length>definitions.length ||
      new Set(actions).size!==actions.length || actions.some(key=>!definitions.some(d=>d.key===key))) {
    throw new HttpProblem(422);
  }
  for (const key of new Set([...previous,...actions])) {
    if (actions.includes(key)===previous.includes(key)) continue;
    if (!ctx.allow(key) || !permission(key)?.delegate) throw new HttpProblem(403);
    if (!fields.active || old?.active===false) throw new HttpProblem(409);
  }
  change.record.actions=definitions.map(d=>d.key).filter(key=>actions.includes(key));
  return change;
}

// EN: Preview, never an account grant. PT: Recalcular do zero ao retirar uma função.
export function preview(entries,ids) {
  const jobs=ids.map(id=>entries.find(e=>e.id===id && e.type==='job_function' && e.active));
  if (!jobs.length || jobs.some(j=>!j)) throw new HttpProblem(422);
  const actions=definitions.filter(d=>jobs.some(j=>j.actions?.includes(d.key)));
  return {actions:actions.map(d=>d.key),menus:[...new Set(actions.map(d=>d.menu).filter(Boolean))]};
}

// EN: Build initial account rights from the active primary job only.
// PT: Construir os direitos iniciais da conta somente pela função principal ativa.
export function accountBinding(job,ctx) {
  if (!ctx.manageJobs) throw new HttpProblem(403);
  if (typeof ctx.unit!=='string' || !ctx.unit.trim()) throw new HttpProblem(422);
  if (!job || !validId(job.id) || job.type!=='job_function' || job.active!==true) throw new HttpProblem(422);
  const actions=job.actions ?? [];
  if (!Array.isArray(actions) || actions.length>definitions.length ||
      new Set(actions).size!==actions.length || actions.some(key=>!definitions.some(d=>d.key===key))) {
    throw new HttpProblem(422);
  }
  if (actions.some(key=>!ctx.allow(key) || !permission(key)?.delegate)) throw new HttpProblem(403);
  // EN: No implicit role or individual permission. PT: Sem perfil implícito ou permissão individual.
  return {unit:ctx.unit,roles:[],grants:definitions.map(d=>d.key).filter(key=>actions.includes(key)),
    denials:[],custom:[]};
}
export function historyPage(rows) {
  const versions=rows.slice(0,20).map(({revision,at,actor,action,record},i)=>{
    const old=rows[i+1]?.record;
    const prior=old?.actions ?? [], current=record.actions ?? [];
    return {revision,at,actor,action,name:record.name,
      fields:['name','sector','description','position','color','active'].filter(k=>old && old[k]!==record[k]),
      added:current.filter(k=>!prior.includes(k)),removed:prior.filter(k=>!current.includes(k))};
  });
  return {versions,next:rows.length>20?versions.at(-1).revision:null};
}
export function mountJobReads(app,{auth,connections,guard,handle,readToken}) {
  for (const history of [true,false]) {
    const rules=history ? {id:validId,before:v=>v===null || (Number.isSafeInteger(v) && v>0)} :
      {ids:v=>Array.isArray(v) && v.length>0 && v.every(validId) && new Set(v).size===v.length};
    app.post('/api/v1/catalogs/jobs/'+(history?'history':'preview'),guard,validateBody(rules),handle(async(req,res)=>{
      const required=['settings.read','catalog.functions',...(history?['settings.history']:[])];
      const verify=()=>auth.settingsContext(readToken(req,res),res.locals.device,required);
      const ctx=await verify();
      if (!ctx.manageJobs) throw new HttpProblem(403);
      const store=catalogStore(connections,ctx);
      const {id,before,ids}=res.locals.input;
      const data=history ? historyPage(await store.history(id,before,true)) : preview((await store.load()).entries,ids);
      const fresh=await verify();
      if (!fresh.manageJobs || fresh.rights!==ctx.rights || fresh.company!==ctx.company ||
          fresh.unit!==ctx.unit || fresh.deviceId!==ctx.deviceId) throw new HttpProblem(403);
      sendData(res,data);
    }));
  }
}