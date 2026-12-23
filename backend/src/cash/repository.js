/* ERP COMPANY — FOODMANAGER
 * @file src/cash/repository.js
 * @module Cash
 * @layer Infrastructure
 * @description EN: Atomic cash event stream / PT: Fluxo atômico de eventos do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.2.0 | Matheus Rodrigues | FEAT | Persisted opening reconciliation / Conciliação da abertura persistida
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Atomic cash event stream / Fluxo atômico de eventos do Caixa
 */
import { HttpProblem } from '../core/http/problem.js';
import { settingsRepository } from '../settings/repository.js';
import { defaults } from '../settings/model.js';
import { initialCash, validateState, transition, projectCash } from './model.js';
import { restoreMenuForOpening } from '../products/shiftRestoration.js';
const source='cash_sessions_v1';
// EN: Each revision has exactly one deterministic key. PT: Cada revisão tem uma única chave determinística.
export function cashStore(connections,ctx,now=Date.now) {
  const scope={company:ctx.company,unit:ctx.unit,labUnit:ctx.labUnit??null};
  const prefix=JSON.stringify([scope.company,scope.unit,scope.labUnit])+':';
  const filter={...scope,_id:{$gte:prefix,$lt:prefix+'~'}};
  const collection=async()=> (await connections.getDatabase(scope.company)).collection(source);
  async function loadDocument() {
    const db=await collection(), doc=await db.findOne(filter,{sort:{_id:-1},readConcern:{level:'majority'}});
    if(!doc)return null;
    if(doc._id!==prefix+String(doc.state?.revision).padStart(16,'0')||doc.revision!==doc.state?.revision||doc.revision<1)throw new HttpProblem(503);
    validateState(doc.state);
    return doc;
  }
  async function load(){return (await loadDocument())?.state??initialCash();}
  // EN: Reconcile only new, persisted openings; a request or old deployment cannot release items.
  // PT: Conciliar somente novas aberturas persistidas; solicitação ou versão anterior não libera itens.
  async function reconcile(verify){
    const doc=await loadDocument(),fresh=await verify();
    if(fresh.company!==scope.company||fresh.unit!==scope.unit||(fresh.labUnit??null)!==scope.labUnit||fresh.actor!==ctx.actor||fresh.deviceId!==ctx.deviceId)throw new HttpProblem(403);
    if(doc?.menuOpening===true){
      if(doc.action!=='open'||doc.state.status!=='open'||doc.state.shift.actor!==doc.actor||doc.at!==doc.state.shift.openedAt||typeof doc.deviceId!=='string'||!doc.deviceId)throw new HttpProblem(503);
      await restoreMenuForOpening(connections,fresh,doc,verify);
    }
    return doc?.state??initialCash();
  }
  async function settings() {
    const regional=await settingsRepository(connections,ctx,'regional').latest();
    const identity=await settingsRepository(connections,ctx,'identity').latest();
    const zone=regional?regional.value?.zone:defaults(scope.company).regional.zone;
    if(typeof zone!=='string'||!zone)throw new HttpProblem(503);
    return {zone,unitLabel:identity?.value?.unit||scope.unit};
  }
  async function view(verify) {
    const state=await reconcile(verify),{zone,unitLabel}=await settings(),fresh=await verify();
    return projectCash(state,fresh,zone,now(),unitLabel);
  }
  async function change(action,revision,verify) {
    const state=await load(),{zone}=await settings(),fresh=await verify(),instant=now();
    let next;
    try{next=transition(state,action,revision,fresh,zone,instant);}catch(error){if(error instanceof HttpProblem&&error.status===403)await fresh.trail.record('access.denied',{actor:fresh.actor,deviceId:fresh.deviceId});throw error;}
    const doc={...scope,_id:prefix+String(next.revision).padStart(16,'0'),revision:next.revision,at:instant,actor:fresh.actor,action,state:next,...(action==='open'?{menuOpening:true,deviceId:fresh.deviceId}:{})};
    const event=await fresh.trail.stage(doc,action==='open'?'cash.opened':'cash.requested',{actor:fresh.actor,deviceId:fresh.deviceId,target:next.shift?.id??next.pending.id,historyIndex:next.revision},true);
    const db=await collection(),confirmed=await verify();
    // EN: Recheck authority after audit, never retry an uncertain write. PT: Revalidar autoridade após auditoria, nunca repetir gravação incerta.
    transition(state,action,revision,confirmed,zone,instant);
    try{await db.insertOne(doc,{writeConcern:{w:'majority',j:true}});}catch(error){if(error.code===11000)throw new HttpProblem(409);throw error;}
    await fresh.trail.publish(source,doc,event);
    return view(verify);
  }
  return {load,view,change,reconcile};
}
