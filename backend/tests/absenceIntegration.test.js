/* ERP COMPANY — FOODMANAGER
 * @file tests/absenceIntegration.test.js
 * @module People
 * @layer Tests
 * @description EN: Work store and append-only absence tests / PT: Testes do vínculo e persistência de ausências
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | TEST | Absence integration / Integração de ausências
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {workStore} from '../src/people/work.js';
import {rights} from '../src/people/model.js';
import {stateOf,absenceEvent,absenceProjection,civilDate,preserveLifecycle} from '../src/people/absence.js';
import {entry} from '../src/core/audit/sanitizer.js';
const id='00000000-0000-4000-8000-000000000001', job='00000000-0000-4000-8000-000000000002';
const base={id,type:'assignment',kind:'CLT',start:'2020-01-01',primary:job,extra:[],manager:null,cumulative:true,snapshot:{kind:'CLT',start:'2020-01-01',primary:'Caixa',extra:[],manager:null}};
const ctx={company:'alpha',unit:'loja',actor:'manager',deviceId:'browser',allow:()=>true,manageJobs:true};
const day='2026-12-21';
const command={type:'startAbsence',status:'vacation',start:day,expectedReturn:day,suspendAccess:false};
const next=(record,c=command)=>absenceEvent(record,c,day,ctx);

test('legacy state is read without modifying original assignment',()=>{
  const copy=structuredClone(base);assert.equal(stateOf(copy).status,'active');assert.deepEqual(copy,base);
  assert.equal(absenceProjection(stateOf(copy),day,true).actions.startAbsence,true);
});
test('civil date uses configured timezone; invalid timezone fails closed',()=>{
  const now=Date.parse('2026-12-21T01:00:00Z');assert.equal(civilDate('America/Sao_Paulo',now),'2026-12-20');
  assert.equal(civilDate('UTC',now),day);assert.throws(()=>civilDate('invalid',now),{status:503});
});
test('absence only: reject suspension, termination, rehire and untrusted fields',()=>{
  for (const c of [{...command,suspendAccess:true},{type:'terminate'},{type:'rehire'}]) assert.throws(()=>next(base,c),{status:409});
  assert.throws(()=>next(base,{...command,unit:'other'}),{status:422});
});
test('absence authorization requires read/edit/link independently',()=>{
  for(const key of ['staff.read','staff.edit','staff.link'])assert.throws(()=>absenceEvent(base,command,day,{allow:k=>k!==key}),{status:403});
  assert.equal(absenceProjection(stateOf(base),day,false).actions.startAbsence,false);
});
test('absence preserves assignment, captures history and never changes account',()=>{
  const r=next(base);assert.equal(r.lifecycle.status,'vacation');assert.equal(r.lifecycleEvent.before.status,'active');
  assert.equal(r.lifecycleEvent.after.status,'vacation');assert.deepEqual(r.snapshot,base.snapshot);assert.equal(r.primary,job);
  assert.equal(absenceProjection(r.lifecycle,day,true).returnDue,true);assert.equal(absenceProjection(r.lifecycle,day,true).suspendAccessAvailable,false);
  const returned=next(r,{type:'returnFromAbsence',date:day});assert.equal(returned.lifecycle.status,'active');assert.equal(returned.lifecycleEvent.before.status,'vacation');
  assert.equal(r.lifecycle.status,'vacation');
});
test('assignment edits preserve lifecycle; historical start cannot be silently rewritten',()=>{
  const r=next(base);assert.deepEqual(preserveLifecycle(r,{start:base.start}),{lifecycle:r.lifecycle});
  assert.throws(()=>preserveLifecycle(r,{start:'2021-01-01'}),{status:409});assert.deepEqual(preserveLifecycle(base,{start:'2021-01-01'}),{});
});
test('audit accepts lifecycle event, discards private text',()=>{
  const audit=entry('alpha','loja',1,'person.lifecycleChanged',{actor:'manager',target:id,historyIndex:2,notes:'private'});
  assert.equal(audit.event,'person.lifecycleChanged');assert.equal(audit.historyIndex,2);assert.ok(!Object.hasOwn(audit,'notes'));
});
// EN: In-memory adapter exercises the real work/catalog stores, not MongoDB itself.
// PT: Adaptador em memória executa repositórios reais de vínculo/catálogo, não o MongoDB.
function fixture({person=true}={}){
  const prefix=JSON.stringify(['alpha','loja'])+':';
  const docs=[{_id:prefix+'0000000000000001',company:'alpha',unit:'loja',revision:1,at:1,actor:'manager',record:structuredClone(base)}];
  const events=[];
  const catalog={find(filter){assert.equal(filter.company,'alpha');assert.equal(filter.unit,'loja');assert.equal(filter.labUnit,null);
    return {sort(){return (async function*(){for(const row of docs)yield structuredClone(row);})()}}},
    distinct:async()=>['CLT'],insertOne:async row=>{if(docs.some(d=>d._id===row._id))throw Object.assign(new Error('duplicate'),{code:11000});docs.push(structuredClone(row));}};
  const db={collection(name){if(name==='catalogs_v1')return catalog;if(name==='people_v1')return {findOne:async q=>{assert.equal(q.company,'alpha');assert.equal(q.labUnit,null);return person && q._id===id?{_id:id}:null;}};
    if(name==='unit_settings_v1')return {findOne:async()=>null};throw Error('Unexpected collection: '+name);}};
  const context={...ctx,trail:{record:async()=>{},stage:async(_doc,event)=>{events.push(event);return {};},publish:async()=>{}}};
  return {store:workStore({getDatabase:async()=>db},context,db,rights(context)),context,docs,events};
}
test('actual work store persists absence, extension, return and separate history',async()=>{
  const f=fixture(), verify=async()=>f.context; const view=()=>f.store.view(id);
  const initial=await view();const today=initial.lifecycle.today;assert.equal(initial.lifecycle.status,'active');
  await f.store.changeLifecycle({id,revision:1,command:{...command,start:today,expectedReturn:today}},verify);
  let v=await view();assert.equal(v.lifecycle.status,'vacation');assert.equal(v.lifecycle.returnDue,true);assert.equal(v.revision,2);assert.equal(v.startLocked,true);
  assert.equal(v.history[0].lifecycleEvent.type,'startAbsence');assert.equal((await f.store.summary()).links.get(id).professionalStatus,'vacation');
  await f.store.changeLifecycle({id,revision:2,command:{type:'changeExpectedReturn',expectedReturn:'2099-12-31'}},verify);
  v=await view();assert.equal(v.lifecycle.absence.expectedReturn,'2099-12-31');
  await f.store.changeLifecycle({id,revision:3,command:{type:'returnFromAbsence',date:today}},verify);
  v=await view();assert.equal(v.lifecycle.status,'active');assert.equal(v.history.length,4);assert.equal(f.docs.length,4);
  assert.deepEqual(f.events,Array(3).fill('person.lifecycleChanged'));
});
test('actual work store rejects stale revision, missing person and lost authorization before writing',async()=>{
  const f=fixture(), verify=async()=>f.context; const today=(await f.store.view(id)).lifecycle.today;
  const input={id,revision:1,command:{...command,start:today,expectedReturn:today}};
  await assert.rejects(f.store.changeLifecycle({...input,revision:0},verify),{status:409});
  await assert.rejects(f.store.changeLifecycle({...input,id:job},verify),{status:404});
  let called=0;await assert.rejects(f.store.changeLifecycle(input,async()=>++called===1?f.context:{...f.context,allow:()=>false}),{status:403});
  assert.equal(f.docs.length,1);
});
test('concurrent commands on same revision result in one commit',async()=>{
  const f=fixture();const today=(await f.store.view(id)).lifecycle.today;
  const input={id,revision:1,command:{...command,start:today,expectedReturn:today}};
  const results=await Promise.allSettled([f.store.changeLifecycle(input,async()=>f.context),f.store.changeLifecycle(input,async()=>f.context)]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.find(r=>r.status==='rejected').reason.status,409);assert.equal(f.docs.length,2);
});
