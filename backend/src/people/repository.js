/* ERP COMPANY — FOODMANAGER
 * @file src/people/repository.js
 * @module People
 * @layer Repository
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Shared effective account authority / Autoridade efetiva compartilhada de contas
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Account lifecycle authorization / Autorização do ciclo de vida das contas
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Account management status / Situação e gerenciamento de contas
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account linking / Vinculação de contas de acesso
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
import { settingsRepository } from '../settings/repository.js';
import { mongoAccounts } from '../auth/repository.js';
import { canManageProfessionalAccount, managedBinding } from '../auth/managedAccount.js';
import { createJobRightsResolver } from './jobRightsResolver.js';
import { workStore } from './work.js';
import { individualHistory } from './history.js';
import { basic, rights, text, validate } from './model.js';

const writeConcern={w:'majority',j:true};
const indexes=new WeakMap();
async function ensure(db) {
  if (!indexes.has(db)) {
    const scope={company:1,labUnit:1};
    const promise=Promise.all([
      db.collection('people_v1').createIndexes([
        {key:{...scope,code:1},name:'person_code',unique:true},
        {key:{...scope,cpf:1},name:'person_cpf',unique:true,partialFilterExpression:{cpf:{$type:'string'}}},
        {key:{...scope,unit:1},name:'directory_unit'},
      ]),
      db.collection('people_fields_v1').createIndex({...scope,normalized:1},{unique:true}),
    ]).catch(error=>{ indexes.delete(db); throw error; });
    indexes.set(db,promise);
  }
  await indexes.get(db);
}

export async function peopleStore(connections,ctx) {
  const { company,unit,actor,deviceId,trail }=ctx;
  const scope={company,labUnit:ctx.labUnit ?? null};
  const local={...scope,unit};
  const db=await connections.getDatabase(company);
  await ensure(db);
  const people=db.collection('people_v1'), fields=db.collection('people_fields_v1');
  const access=rights(ctx);
  const work=workStore(connections,ctx,db,access);
  const accounts=mongoAccounts(connections,company);
  async function definitions() {
    if (!access.full) return [];
    const docs=await fields.find(scope,{projection:{label:1}}).sort({label:1}).toArray();
    return docs.map(row=>({id:row._id,label:row.label}));
  }
  async function addField(label,verify) {
    const name=text(label,60);
    const normalized=name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
    if (!normalized) throw new HttpProblem(422);
    const doc={...local,_id:randomUUID(),label:name,normalized,actor,at:Date.now()};
    const event=await trail.stage(doc,'person.field',{actor,deviceId,target:doc._id},true);
    await verify();
    try { await fields.insertOne(doc,{writeConcern}); }
    catch (e) { if (e.code===11000) throw new HttpProblem(409); throw e; }
    await trail.publish('people_fields_v1',doc,event);
    return {id:doc._id,label:name};
  }
  // EN: Never return private fields in list responses. PT: A listagem contém somente o resumo autorizado.
  async function directory(cpf) {
    const {links,jobs}=access.read ? await work.summary() : {links:new Map(),jobs:[]};
    const query=cpf ? {...local,cpf} : {...scope,$or:[{unit},{_id:{$in:[...links.keys()]}}]};
    if (cpf) await trail.record('person.read',{actor,deviceId},true);
    const rows=access.read ? await people.find(query,{projection:{unit:1,code:1,active:1,'value.name':1,
      'value.preferred':1,'value.phone':1,'value.email':1}}).sort({code:1}).toArray() : [];
    // EN: Batch only local account flags, with no credentials or cross-unit details.
    // PT: Consultar em lote apenas estados locais, sem credenciais nem dados de outra unidade.
    const states=new Map();
    if (access.manageAccount && rows.length) {
      const actors=rows.filter(r=>r.unit===unit).map(r=>r._id);
      const records=await db.collection('auth_accounts_v1').find(
        {company,units:unit,actor:{$in:actors}},
        {projection:{_id:0,actor:1,member:1,active:1}}
      ).toArray();
      for (const a of records) {
        if (states.has(a.actor)) throw new HttpProblem(409);
        states.set(a.actor,!a.member?'none':a.active?'active':'suspended');
      }
    }
    const identity=await settingsRepository(connections,ctx,'identity').latest();
    const unitName=identity?.value?.unit || (ctx.labUnit ? 'Laboratório' : unit);
    return { access,unit:unitName,fields:await definitions(),jobs,sources:!!ctx.sources?.length && access.link,
      rows:rows.map(r=>({id:r._id,code:r.code,active:r.active,...r.value,professionalStatus:links.get(r._id)?.professionalStatus ?? 'unassigned',...links.get(r._id),
        ...(access.manageAccount && r.unit===unit?{accountState:states.get(r._id)??'none'}:{})})) };
  }
  async function read(id) {
    const projection={code:1,active:1,revision:1};
    if (access.full) projection.value=1;
    else for (const k of Object.keys(basic)) projection['value.'+k]=1;
    let row=await people.findOne({...local,_id:id},{projection});
    const shared=!row;
    const assignment=(await work.summary()).links.get(id);
    if (shared && assignment) {
      row=await people.findOne({...scope,_id:id},{projection:{code:1,active:1,revision:1,
        'value.name':1,'value.preferred':1,'value.phone':1,'value.email':1}});
    }
    if (!row) throw new HttpProblem(404);
    await trail.record('person.read',{actor,deviceId,target:id},true);
    return {id,shared,code:row.code,active:row.active,revision:row.revision,value:row.value,professionalStatus:assignment?.professionalStatus ?? 'unassigned'};
  }
  async function save({id,revision,value},verify) {
    if ((id===null)!==(revision===0)) throw new HttpProblem(422);
    const data=validate(value,access.full,await definitions());
    const doc={...local,_id:id ?? randomUUID(),revision:revision+1,actor,at:Date.now()};
    const event=await trail.stage(doc,id?'person.edited':'person.created',
      {actor,deviceId,target:doc._id,historyIndex:doc.revision},true);
    // EN: Retry sequence collisions only. PT: O índice de CPF arbitra duplicidades inclusive entre unidades.
    for (let attempt=0;attempt<20;attempt++) {
      try {
        if (!id) {
          const latest=await people.findOne(scope,{sort:{code:-1},projection:{code:1}});
          doc.code=(latest?.code ?? 0)+1;
          doc.active=true;
          doc.value=data;
          if (data.cpf) doc.cpf=data.cpf;
          await verify();
          await people.insertOne(doc,{writeConcern});
        } else {
          const changes={actor,at:doc.at,revision:doc.revision};
          for (const [k,v] of Object.entries(data)) changes['value.'+k]=v;
          if (data.cpf) changes.cpf=data.cpf;
          await verify();
          const result=await people.findOneAndUpdate({...local,_id:id,revision},
            {$set:changes,$push:{auditPending:event},...(data.cpf===''?{$unset:{cpf:1}}:{})},
            {projection:{code:1},returnDocument:'after',includeResultMetadata:false,writeConcern});
          if (!result) throw new HttpProblem(409);
          doc.code=result.code;
        }
        await trail.publish('people_v1',doc,event);
        return {id:doc._id,code:doc.code,revision:doc.revision};
      } catch (error) {
        if (error.code!==11000) throw error;
        if (id || !error.keyPattern?.code) throw new HttpProblem(409);
      }
    }
    throw new HttpProblem(409);
  }

  // EN: Account management requires explicit authority.
  // PT: A gestão de contas exige autorização explícita.
  function requireAccountAccess() {
    if (access.manageAccount!==true || access.read!==true ||
        access.full!==true || access.link!==true || ctx.manageJobs!==true) throw new HttpProblem(403);
  }
  // EN: Protect administrative, foreign and multi-unit accounts.
  // PT: Proteger contas administrativas, externas e de múltiplas unidades.
  async function canManageAccount(account,id) {
    if (!managedBinding(account,ctx) || account.actor!==id || actor===id) return false;
    const actions=await createJobRightsResolver(connections,ctx)({company,unit,actor:id,labUnit:ctx.labUnit});
    return canManageProfessionalAccount(account,ctx,id,actions);
  }
  // EN: Return account status without exposing credentials or sessions.
  // PT: Retornar a situação da conta sem expor credenciais ou sessões.
  async function accountStatus(id) {
    requireAccountAccess();
    if (typeof id!=='string' || !id.trim()) throw new HttpProblem(422);
    const person=await read(id);
    if (person.shared) throw new HttpProblem(403);
    const {links,jobs}=await work.summary();
    const assignment=links.get(id);
    const assigned=jobs.filter(job=>assignment?.jobIds.includes(job.id) && job.active===true);
    const linked=await accounts.byActor(id);
    if (linked.length>1) throw new HttpProblem(409);
    const account=linked[0];
    const visible=account?.company===company && account.actor===id &&
      Array.isArray(account.units) && account.units.includes(unit);
    const manageable=!!visible && await canManageAccount(account,id);
    const active=visible && account.active===true;
    const member=visible && account.member===true;
    const eligible=person.active===true && assigned.length>0 && !assignment.review && assigned.length===assignment.jobIds.length && assignment.accessBlocked!==true;
    const time=Date.now();
    const hasPassword=visible && typeof account.passwordHash==='string' && account.passwordHash.length>0;
    const hasTemporary=visible && Number.isFinite(account.temporary?.expiresAt) &&
      account.temporary.expiresAt>time;
    const hasFirstGrant=visible && account.firstGrant?.unit===unit &&
      Number.isFinite(account.firstGrant?.expiresAt) && account.firstGrant.expiresAt>time;
    // EN: Restrict restoration and credential issuance to eligible local personnel.
    // PT: Restringir reativação e emissão de credenciais a pessoas locais elegíveis.
    const actions={
      suspend:manageable && active,
      reactivate:manageable && account?.active===false && eligible,
      resetPassword:false, // EN: Technical flow only. PT: Somente fluxo técnico.
      revokeSessions:manageable && active,
      terminate:manageable && assignment?.professionalStatus!=='terminated',
    };
    return {id,linked:!!account,available:!account && eligible && actor!==id,
      jobs:assigned.map(({id,name})=>({id,name})),review:!!assignment?.review,
      account:visible ? {username:account._id,active,member,
        manageable,mustChangePassword:member && !!(hasTemporary || hasFirstGrant),
        requiresReset:member && !(hasPassword || hasTemporary || hasFirstGrant),
        actions} : null};
  }
  // EN: Resolve the selected jobs without exposing authentication records.
  // PT: Resolver as funções sem expor registros de autenticação.
  async function accountJob(id) {
    requireAccountAccess();
    if (typeof id!=='string' || !id.trim()) throw new HttpProblem(422);
    const person=await read(id);
    if (person.shared || person.active!==true || actor===id) throw new HttpProblem(403);
    return work.accountJob(id);
  }
  // EN: Validate account operations against the current personal record.
  // PT: Validar operações da conta conforme o cadastro atual da pessoa.
  async function accountTarget(id,action) {
    requireAccountAccess();
    if (typeof id!=='string' || !id.trim() ||
        !['suspend','reactivate','resetPassword','revokeSessions','terminate'].includes(action)) throw new HttpProblem(422);
    if (actor===id || action==='resetPassword') throw new HttpProblem(403);
    const status=await accountStatus(id);
    if (!status.account?.manageable) throw new HttpProblem(403);
    if (status.account.actions[action]!==true) throw new HttpProblem(409);
    return {id,company,unit,username:status.account.username,action};
  }
  return {directory,read,save,addField,work,accountStatus,accountJob,accountTarget,history:input=>individualHistory(db,ctx,input)};
}