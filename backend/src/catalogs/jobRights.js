
/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/jobRights.js
 * @module Catalogs
 * @layer Domain
 * @description EN: Job permission sets / PT: Conjuntos de permissões por função
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.21.5
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.21.5 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.21.4 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.21.3 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-27 | 0.21.2 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-27 | 0.21.1 | Matheus Rodrigues | FEAT | Explicit job order rights / Direitos de pedidos explícitos por função
 * @history 2026-12-23 | 0.21.0 | Matheus Rodrigues | FEAT | Cash rights in job configuration / Direitos de Caixa na configuração de funções
 * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 */

import { permission } from '../auth/permissions.js';
import { HttpProblem } from '../core/http/problem.js';
import { sendData, validateBody } from '../core/http/contract.js';
import { prepare } from './model.js';
import { catalogStore } from './repository.js';

// EN: Explicit allowlist from the delegation matrix. PT: Menus dependem das ações autorizadas.
const definitions = [
  ['staff.create','Equipe','Cadastrar pessoa sem login','Equipe'],
  ['order.dineIn','Vendas / PDV','Criar pedido de salão','Vendas / PDV'],
  ['order.takeaway','Vendas / PDV','Criar pedido para viagem','Vendas / PDV'],
  ['order.delivery','Vendas / PDV','Criar pedido de delivery','Vendas / PDV'],
  ['delivery.region.read','Delivery','Consultar regiões e taxas','Delivery'],
  ['order.current','Vendas / PDV','Consultar pedidos em andamento','Pedidos'],
  ['order.financial','Vendas / PDV','Consultar valores individuais do pedido',null],
  ['payment.view','Vendas / PDV','Consultar recebimentos individuais',null],
  ['payment.receive','Vendas / PDV','Registrar recebimentos',null],
  ['payment.mixed','Vendas / PDV','Registrar pagamento misto',null],
  ['payment.pix','Vendas / PDV','Confirmar Pix conferido',null],
  ['payment.correct','Vendas / PDV','Corrigir forma de pagamento',null],
  ['order.edit','Vendas / PDV','Editar pedido confirmado',null],
  ['order.cancelAwaiting','Vendas / PDV','Cancelar pedido aguardando e não pago',null],
  ['order.cancelPreparing','Vendas / PDV','Cancelar pedido em preparo e não pago',null],
  ['order.reprint','Vendas / PDV','Reimprimir comanda',null],
  ['order.printRecover','Vendas / PDV','Recuperar impressão após falha',null],
  ['order.ready','Vendas / PDV','Marcar pedido em preparo ou pronto',null],
  ['order.complete','Vendas / PDV','Concluir atendimento presencial',null],
  ['cash.open','Caixa','Abrir Caixa',null],
  ['cash.request','Caixa','Solicitar abertura do Caixa',null],
  ['cash.read','Caixa','Consultar situação do Caixa',null],
  ['sales.total','Caixa','Consultar faturamento acumulado',null],
  ['menu.read','Cardápio','Consultar cardápio e preços atuais',null],
  ['menu.availability.read','Cardápio','Consultar disponibilidade',null],
  ['product.availability.disable','Cardápio','Indisponibilizar produto',null],
  ['product.availability.enable','Cardápio','Liberar produto',null],
].map(([key,group,label,menu])=>({key,group,label,menu})).filter(d=>permission(d.key)?.delegate);
const validId = v => typeof v==='string' && /^[a-f0-9-]{36}$/.test(v);

// EN: Validate and normalize permission sets against the delegation matrix.
// PT: Validar e normalizar conjuntos de permissões conforme a matriz de delegação.
function normalizeActions(actions) {
  if (!Array.isArray(actions) || actions.length>definitions.length ||
      new Set(actions).size!==actions.length || actions.some(key=>!definitions.some(d=>d.key===key))) {
    throw new HttpProblem(422);
  }
  return definitions.map(d=>d.key).filter(key=>actions.includes(key));
}

// EN: Return every available permission, including those not granted to the job.
// PT: Retornar todas as permissões disponíveis, inclusive as não concedidas à função.
export function jobOptions(ctx) {
  if (!ctx.manageJobs) return null;
  return {history:ctx.allow('settings.history'),choices:definitions.map(d=>({...d,editable:ctx.allow(d.key)}))};
}

// EN: Selection reflects the stored job rights, never the operator's own permissions.
// PT: A seleção reflete os direitos da função, nunca as permissões do próprio operador.
export function jobSelection(job,ctx) {
  if (!ctx.manageJobs) throw new HttpProblem(403);
  if (!job || !validId(job.id) || job.type!=='job_function') throw new HttpProblem(422);
  const actions=normalizeActions(job.actions ?? []);
  return definitions.map(d=>({...d,checked:actions.includes(d.key),
    editable:job.active===true && ctx.allow(d.key)}));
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
  const selected=normalizeActions(actions);
  for (const key of new Set([...previous,...selected])) {
    if (selected.includes(key)===previous.includes(key)) continue;
    if (!ctx.allow(key) || !permission(key)?.delegate) throw new HttpProblem(403);
    if (!fields.active || old?.active===false) throw new HttpProblem(409);
  }
  change.record.actions=selected;
  return change;
}

// EN: Preview, never an account grant. PT: Recalcular do zero ao retirar uma função.
export function preview(entries,ids) {
  // EN: UUID format is validated at the HTTP boundary.
  // PT: O formato UUID é validado na fronteira HTTP.
  if (!Array.isArray(ids) || !ids.length ||
      !ids.every(id=>typeof id==='string' && id.trim()) ||
      new Set(ids).size!==ids.length) throw new HttpProblem(422);
  const jobs=ids.map(id=>entries.find(e=>e.id===id && e.type==='job_function' && e.active));
  if (jobs.some(j=>!j)) throw new HttpProblem(422);
  const actions=definitions.filter(d=>jobs.some(j=>j.actions?.includes(d.key)));
  return {actions:actions.map(d=>d.key),menus:[...new Set([...actions.map(d=>d.menu).filter(Boolean),...( ['menu.read','menu.availability.read'].every(k=>actions.some(d=>d.key===k))?['Produtos']:[])])]};
}

// EN: Build initial account rights from all active jobs.
// PT: Construir os direitos iniciais da conta pelas funções ativas.
export function accountBinding(job,ctx) {
  if (Array.isArray(job)) {
    if (!job.length || new Set(job.map(j=>j?.id)).size!==job.length) throw new HttpProblem(422);
    const bindings=job.map(item=>{
      if (Array.isArray(item)) throw new HttpProblem(422);
      return accountBinding(item,ctx);
    });
    return {...bindings[0],grants:[...new Set(bindings.flatMap(b=>b.grants))].sort()};
  }
  if (!ctx.manageJobs) throw new HttpProblem(403);
  if (typeof ctx.unit!=='string' || !ctx.unit.trim()) throw new HttpProblem(422);
  if (!job || !validId(job.id) || job.type!=='job_function' || job.active!==true) throw new HttpProblem(422);
  const actions=normalizeActions(job.actions ?? []);
  if (actions.some(key=>!ctx.allow(key) || !permission(key)?.delegate)) throw new HttpProblem(403);
  // EN: No implicit role or individual permission. PT: Sem perfil implícito ou permissão individual.
  return {unit:ctx.unit,roles:[],grants:actions,denials:[],custom:[]};
}

// EN: Compare effective job rights without modifying accounts.
// PT: Comparar os direitos efetivos da função sem modificar contas.
export function jobRightsChanged(previous,current) {
  const before=normalizeActions(previous?.actions ?? []);
  const after=normalizeActions(current?.actions ?? []);
  return {changed:before.length!==after.length || before.some(key=>!after.includes(key)),
    added:after.filter(key=>!before.includes(key)),removed:before.filter(key=>!after.includes(key))};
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
