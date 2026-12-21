/* ERP COMPANY — FOODMANAGER
 * @file src/people/work.js
 * @module People
 * @layer Domain
 * @description EN: Employment and functions / PT: Vínculos profissionais e funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Authorized primary job changes / Mudança autorizada da função principal
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Account and employment safeguards / Proteção de contas e vínculos profissionais
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account linking / Vinculação de contas de acesso
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 */

import { HttpProblem } from '../core/http/problem.js';
import { catalogStore } from '../catalogs/repository.js';
import { normalize } from '../catalogs/model.js';
import { mongoAccounts } from '../auth/repository.js';
import { managedBinding, canManageProfessionalAccount, withPersonAccess } from '../auth/managedAccount.js';
import { grantsFor, linkedJobs, needsReview } from './jobRightsResolver.js';
import { text, validId } from './model.js';
import { settingsRepository } from '../settings/repository.js';
import { defaults as settingsDefaults } from '../settings/model.js';
import { stateOf, civilDate, canChangeAbsence, absenceProjection, absenceEvent, preserveLifecycle } from './absence.js';

const defaults=['CLT','PJ/MEI','Autônomo','Freelancer','Temporário','Estagiário','Sócio/proprietário','Outro'];
const requireValid=ok=>{ if (!ok) throw new HttpProblem(422); };
export function validateWork(value,jobs) {
  // EN: The wire format is a set. Preserve the event layout for old readers.
  // PT: O formulário envia um conjunto. Manter o formato dos eventos anteriores.
  const modern=Object.hasOwn(value,'jobIds');
  if (modern) {
    requireValid(Object.keys(value).sort().join(',')==='jobIds,kind,start' &&
      Array.isArray(value.jobIds) && value.jobIds.every(validId));
    const [primary=null,...extra]=[...value.jobIds].sort();
    value={kind:value.kind,start:value.start,primary,extra,manager:null};
  }
  const {kind,start,primary,extra,manager}=value;
  requireValid(Object.keys(value).length===5 && (validId(primary) || (modern && primary===null)) && Array.isArray(extra) &&
    extra.every(validId) && (manager===null || validId(manager)));
  requireValid(typeof start==='string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(start) &&
    Number.isFinite(Date.parse(start)) && new Date(start).toISOString().slice(0,10)===start);
  const ids=primary===null?[]:[primary,...extra];
  requireValid(new Set(ids).size===ids.length && ids.every(id=>jobs.some(j=>j.id===id && j.active)));
  const clean=text(kind,60);
  requireValid(normalize(clean));
  return {kind:clean,start,primary,extra,manager,...(modern?{cumulative:true}:{})};
}

export function workStore(connections,ctx,db,access) {
  const {company,unit,actor,deviceId,trail,sources=[]}=ctx;
  const scope={company,labUnit:ctx.labUnit ?? null};
  const people=db.collection('people_v1');
  const store=catalogStore(connections,ctx);
  const accounts=mongoAccounts(connections,company);
  const functions=state=>state.entries.filter(j=>j.type==='job_function' && j.active)
    .sort((a,b)=>a.position-b.position).map(({id,name,color,sector,active})=>({id,name,color,sector,active}));
  async function summary() {
    const state=await store.load();
    return {jobs:functions(state),links:new Map(state.assignments.map(a=>[a.id,{jobIds:linkedJobs(a),review:needsReview(a),professionalStatus:stateOf(a).status}]))};
  }
  const audit=id=>trail.record('person.read',{actor,deviceId,target:id},true);
  async function source(code) {
    if (!sources.length || !access.full || !access.link) throw new HttpProblem(403);
    const row=await people.findOne({...scope,code,unit:{$in:sources},active:true},{projection:{'value.name':1}});
    if (!row) throw new HttpProblem(404);
    await audit(row._id);
    return {id:row._id,name:row.value.name};
  }
  async function person(id,state) {
    const current=state.assignments.find(a=>a.id===id);
    const query={...scope,_id:id,active:true};
    if (!current) query.unit={$in:[unit,...(access.link && access.full ? sources : [])]};
    if (!await people.findOne(query,{projection:{_id:1}})) throw new HttpProblem(404);
    return current;
  }
  async function kinds() {
    // EN: Only type labels are shared. PT: Tipos por empresa sem expor a equipe de outras unidades.
    const names=await db.collection('catalogs_v1').distinct('record.kind',{...scope,'record.type':'assignment'});
    return [...defaults,...names.filter(n=>!defaults.includes(n)).sort()];
  }
  async function today() {
    const regional=await settingsRepository(connections,ctx,'regional').latest();
    return civilDate(regional?.value?.zone ?? settingsDefaults(company).regional.zone);
  }
  async function view(id) {
    const state=await store.load(id);
    const current=await person(id,state);
    await audit(id);
    const value=current ? {kind:current.kind,start:current.start,jobIds:linkedJobs(current)} : null;
    return {revision:state.revision,value,jobs:functions(state),kinds:await kinds(),review:needsReview(current),
      history:state.changes.reverse(),editable:access.link && (!current || access.edit),
      lifecycle:current ? absenceProjection(stateOf(current),await today(),canChangeAbsence(ctx)) : null,
      startLocked:!!current && Object.hasOwn(current,'lifecycle')};
  }
  // EN: Recheck the entire set before writing, including a change of just one job.
  // PT: Revalidar o conjunto completo antes de gravar, mesmo ao mudar só uma função.
  async function verifyAccountAssignment(id,current,data,state,fresh=ctx) {
    if (current && !needsReview(current) && !needsReview(data) &&
        JSON.stringify(linkedJobs(current).sort())===JSON.stringify(linkedJobs(data).sort())) return;
    const linked=await accounts.byActor(id);
    if (linked.length>1) throw new HttpProblem(409);
    const account=linked[0];
    if (!account || account.member!==true || !account.units?.includes(unit)) return;
    // EN: Preserve old and privileged account policies until a specific migration is approved.
    // PT: Preservar contas antigas e privilegiadas até autorização de migração específica.
    if (!managedBinding(account,fresh)) throw new HttpProblem(409);
    if (!current || !canManageProfessionalAccount(account,fresh,id,
        grantsFor(state.entries,current))) throw new HttpProblem(403);
    if (grantsFor(state.entries,data).some(key=>!fresh.allow(key))) throw new HttpProblem(403);
  }
  async function save({id,revision,value},verify) {
    const state=await store.load();
    if (revision!==state.revision) throw new HttpProblem(409);
    const current=await person(id,state);
    if (!access.link || (current && !access.edit)) throw new HttpProblem(403);
    const jobs=functions(state);
    const data=validateWork(value,jobs);
    if (current?.cumulative && !data.cumulative) throw new HttpProblem(409);
    if (data.cumulative) data.manager=current?.manager ?? null;
    if (!access.multiple && (data.extra.length || current?.extra.length)) throw new HttpProblem(403);
    await verifyAccountAssignment(id,current,data,state);
    const known=(await kinds()).find(k=>normalize(k)===normalize(data.kind));
    if (!known && !access.fields) throw new HttpProblem(403);
    data.kind=known || data.kind;
    if (data.manager && !data.cumulative) {
      requireValid(data.manager!==id && await people.findOne({...scope,_id:data.manager,active:true,
        $or:[{unit},{_id:{$in:state.assignments.map(a=>a.id)}}]},{projection:{_id:1}}));
      const chain=new Map(state.assignments.map(a=>[a.id,a.manager]));
      const seen=new Set([id]);
      for (let m=data.manager;m;m=chain.get(m)) { requireValid(!seen.has(m)); seen.add(m); }
    }
    const name=key=>jobs.find(j=>j.id===key).name;
    const snapshot={kind:data.kind,start:data.start,primary:data.primary?name(data.primary):null,extra:data.extra.map(name),manager:data.manager};
    // EN: Never touch auth accounts. PT: O identificador estável da pessoa é único nesta unidade.
    const record={id,type:'assignment',...data,snapshot,...preserveLifecycle(current,data)};
    async function verifyAssignment() {
      const fresh=await verify();
      await verifyAccountAssignment(id,current,data,state,fresh ?? ctx);
    }
    await store.append(revision+1,{action:current?'edited':'created',record},verifyAssignment);
    return {id,revision:revision+1};
  }

  // EN: Same optimistic revision and person serialization as assignment updates.
  // PT: Mesma revisão otimista e serialização por pessoa das alterações de vínculo.
  async function changeLifecycle({id,revision,command},verify) {
    return withPersonAccess(company,id,async()=>{
      const fresh=await verify();
      const state=await store.load();
      if (revision!==state.revision) throw new HttpProblem(409);
      const current=await person(id,state);
      const day=await today();
      const record=absenceEvent(current,command,day,fresh ?? ctx);
      await store.append(revision+1,{action:'edited',record},async()=>{
        const latest=await verify();
        if (!canChangeAbsence(latest ?? ctx)) throw new HttpProblem(403);
        await person(id,state);
        if (await today()!==day) throw new HttpProblem(409);
      });
      return {id,revision:revision+1};
    });
  }
  async function accountJob(id) {
    requireValid(validId(id));
    if (!access.full || !access.link || ctx.manageJobs!==true || actor===id) throw new HttpProblem(403);
    const local=await people.findOne({...scope,unit,_id:id,active:true},{projection:{_id:1}});
    if (!local) throw new HttpProblem(404);
    const state=await store.load();
    const current=await person(id,state);
    requireValid(current);
    requireValid(!needsReview(current));
    const jobs=linkedJobs(current).map(key=>state.entries.find(j=>j.id===key && j.type==='job_function' && j.active===true));
    requireValid(jobs.length && jobs.every(Boolean));
    return {id,company,unit,revision:state.revision,jobs:structuredClone(jobs)};
  }
  const saveSerialized=(input,verify)=>withPersonAccess(company,input.id,async()=>{
    await verify();
    return save(input,verify);
  });
  return {summary,view,save:saveSerialized,source,accountJob,changeLifecycle};
}