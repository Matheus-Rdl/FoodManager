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
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | TEST | Controlled lifecycle transitions / Transições controladas
 * @history 2026-12-21 | 0.19.0 | ERP Company | TEST | Absence integration / Integração de ausências
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {workStore} from '../src/people/work.js';
import {peopleStore} from '../src/people/repository.js';
import {createJobRightsResolver} from '../src/people/jobRightsResolver.js';
import {randomUUID} from 'node:crypto';
import {createAuth} from '../src/auth/service.js';
import {hashPassword} from '../src/auth/password.js';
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
const labUnit='lab_1234567890abcdef12345678';
function fixture({person=true,lab=false,account=null,additional=[],failAppend=false}={}){
  const unit=lab?labUnit:'loja';
  const labScope=lab?unit:null;
  const prefix=JSON.stringify(['alpha',unit])+':';
  const records=[base,...additional];
  const docs=records.map((record,i)=>({_id:prefix+String(i+1).padStart(16,'0'),company:'alpha',unit,revision:i+1,at:1,actor:'manager',record:structuredClone(record)}));
  let stored=account?structuredClone(account):null;
  const writes=[];
  const events=[];
  const catalog={find(filter){assert.equal(filter.company,'alpha');assert.equal(filter.unit,unit);assert.equal(filter.labUnit,labScope);
    return {sort(){return (async function*(){for(const row of docs)yield structuredClone(row);})()}}},
    distinct:async()=>['CLT'],insertOne:async row=>{if(failAppend)throw Error('fixture append unavailable');if(docs.some(d=>d._id===row._id))throw Object.assign(new Error('duplicate'),{code:11000});docs.push(structuredClone(row));}};
  const db={collection(name){if(name==='catalogs_v1')return catalog;if(name==='people_v1')return {findOne:async q=>{assert.equal(q.company,'alpha');assert.equal(q.labUnit,labScope);return person && q._id===id?{_id:id,active:true,unit,revision:1,code:1,value:{name:'Pessoa fictícia'}}:null;},createIndexes:async()=>{}};
    if(name==='unit_settings_v1')return {findOne:async()=>null};
    if(name==='people_fields_v1')return {createIndex:async()=>{}};
    if(name==='auth_accounts_v1')return {
      find(q){assert.equal(q.company,'alpha');assert.equal(q.actor,id);return {toArray:async()=>stored?[structuredClone(stored)]:[]};},
      replaceOne:async(q,record)=>{assert.equal(q.company,'alpha');if(stored?._id!==q._id||stored?.revision!==q.revision)return {matchedCount:0};stored=structuredClone(record);writes.push(structuredClone(record));return {matchedCount:1};}
    };
    throw Error('Unexpected collection: '+name);}};
  const context={...ctx,unit,labUnit:labScope,trail:{record:async()=>{},stage:async(_doc,event)=>{events.push(event);return {};},publish:async()=>{}}};
  const connections={getDatabase:async()=>db};
  const authAdapter={async byName(name){return stored?._id===name?structuredClone(stored):null;},
    async byToken(hash){return stored?.sessions?.some(s=>s.hash===hash)?structuredClone(stored):null;},
    async byGrant(hash){return stored?.firstGrant?.hash===hash?structuredClone(stored):null;},
    async save(record,revision){return (await db.collection('auth_accounts_v1').replaceOne({company:'alpha',_id:record._id,revision},record)).matchedCount===1;}};
  return {store:workStore(connections,context,db,rights(context)),context,docs,events,connections,writes,account:()=>structuredClone(stored),authAdapter};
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

// EN: No real credentials or database. PT: Sem credenciais ou banco reais.
const fixtureJob={id:job,type:'job_function',name:'Caixa',active:true,actions:['order.dineIn'],position:1};
const accountOf=(unit=labUnit,patch={})=>({_id:'employee-fixture',company:'alpha',actor:id,managedAccount:true,member:true,active:true,revision:randomUUID(),units:[unit],access:[{unit,roles:[],grants:['order.dineIn'],denials:['order.delivery'],custom:[]}],sessions:[{hash:'fixture-session',unit}],firstGrant:{hash:'fixture-first'},temporary:{hash:'fixture-temp'},passwordHash:'fixture-hash',...patch});
const commandFor=(f,v,command)=>f.store.changeLifecycle({id,revision:v.revision,command},async()=>f.context);
const termination=v=>({type:'terminate',date:v.lifecycle.today,reason:'Fim do vínculo',notes:'restrito'});

test('suspension writes account first, keeps vetoes, invalidates sessions and requires authorization after return',async()=>{
  const f=fixture({account:accountOf('loja'),additional:[fixtureJob]});
  let v=await f.store.view(id);
  assert.equal(v.lifecycle.suspendAccessAvailable,true);
  await commandFor(f,v,{...command,start:v.lifecycle.today,expectedReturn:v.lifecycle.today,suspendAccess:true});
  v=await f.store.view(id);
  assert.equal(v.lifecycle.absence.suspendAccess,true);
  assert.equal(f.account().active,false);assert.deepEqual(f.account().sessions,[]);
  assert.equal(f.account().temporary,undefined);assert.equal(f.account().firstGrant,undefined);
  assert.equal(f.account().passwordHash,'fixture-hash');assert.deepEqual(f.account().access[0].denials,['order.delivery']);
  assert.equal((await peopleStore(f.connections,f.context)).accountStatus instanceof Function,true);
  let status=await (await peopleStore(f.connections,f.context)).accountStatus(id);
  assert.equal(status.account.actions.reactivate,false);
  await assert.rejects((await peopleStore(f.connections,f.context)).accountTarget(id,'reactivate'),{status:409});
  await assert.rejects(createJobRightsResolver(f.connections,f.context)({...f.context,actor:id,enforceLifecycle:true}),{status:403});
  await commandFor(f,v,{type:'returnFromAbsence',date:v.lifecycle.today});
  v=await f.store.view(id);assert.equal(v.lifecycle.status,'active');assert.equal(f.account().active,false);
  status=await (await peopleStore(f.connections,f.context)).accountStatus(id);
  assert.equal(status.account.actions.reactivate,true);assert.equal(f.writes.length,1);
});
test('termination and rehire in isolated lab preserve person, create new link, invalidate credentials and keep access suspended',async()=>{
  const f=fixture({lab:true,account:accountOf(),additional:[fixtureJob]});
  let v=await f.store.view(id);assert.equal(v.lifecycle.actions.terminate,true);
  await commandFor(f,v,termination(v));
  v=await f.store.view(id);assert.equal(v.lifecycle.status,'terminated');assert.equal(v.lifecycle.actions.rehire,true);
  assert.equal(v.lifecycle.termination.notes,undefined);assert.equal(JSON.stringify(v.history).includes('restrito'),false);
  assert.equal(f.account().active,false);assert.equal(f.account().member,true);assert.equal(f.account().passwordHash,undefined);assert.deepEqual(f.account().sessions,[]);
  const before=f.docs.at(-1).record.lifecycle.linkId;
  assert.equal((await peopleStore(f.connections,f.context)).accountStatus instanceof Function,true);
  const blocked=await (await peopleStore(f.connections,f.context)).accountStatus(id);
  assert.equal(blocked.account.actions.reactivate,false);
  assert.equal(blocked.account.actions.terminate,false);
  await assert.rejects(f.store.accountJob(id),{status:409});
  await assert.rejects(createJobRightsResolver(f.connections,f.context)({...f.context,actor:id,enforceLifecycle:true}),{status:403});
  await commandFor(f,v,{type:'rehire',start:v.lifecycle.today,kind:'CLT',jobIds:[job]});
  v=await f.store.view(id);assert.equal(v.lifecycle.status,'active');assert.equal(v.value.kind,'CLT');
  const latest=f.docs.at(-1).record;assert.equal(latest.id,id);assert.notEqual(latest.lifecycle.linkId,before);
  assert.equal(latest.lifecycleEvent.before.status,'terminated');assert.equal(f.account().active,false);assert.equal(f.account().passwordHash,undefined);
  const rehireStatus=await (await peopleStore(f.connections,f.context)).accountStatus(id);
  assert.equal(rehireStatus.account.actions.reactivate,true);assert.equal(rehireStatus.account.requiresReset,true);
});
test('unknown operational providers outside isolated lab block termination and forged request',async()=>{
  const f=fixture({account:accountOf('loja'),additional:[fixtureJob]});const v=await f.store.view(id);
  assert.equal(v.lifecycle.terminationBlock,'pendingProviders');assert.equal(v.lifecycle.actions.terminate,false);
  await assert.rejects(commandFor(f,v,termination(v)),{status:409});assert.equal(f.writes.length,0);assert.equal(f.docs.length,2);
});
test('active dependent responsibility blocks termination before account writes',async()=>{
  const child={...base,id:'00000000-0000-4000-8000-000000000003',manager:id};
  const f=fixture({lab:true,account:accountOf(),additional:[fixtureJob,child]});const v=await f.store.view(id);
  assert.equal(v.lifecycle.terminationBlock,'responsibilities');await assert.rejects(commandFor(f,v,termination(v)),{status:409});assert.equal(f.writes.length,0);
});
test('privileged and multi-unit accounts are not modified or offered termination',async()=>{
  for(const account of [accountOf(labUnit,{managedAccount:false}),accountOf(labUnit,{access:[{unit:labUnit,roles:['owner'],grants:[],denials:[],custom:[]}]}),accountOf(labUnit,{units:[labUnit,'other'],access:[{unit:labUnit,roles:[],grants:[],denials:[],custom:[]},{unit:'other',roles:[],grants:[],denials:[],custom:[]}]})]){
    const f=fixture({lab:true,account,additional:[fixtureJob]});const v=await f.store.view(id);
    assert.equal(v.lifecycle.terminationBlock,'protectedAccount');assert.equal(v.lifecycle.suspendAccessAvailable,false);
    await assert.rejects(commandFor(f,v,termination(v)),{status:409});assert.deepEqual(f.account(),account);assert.equal(f.writes.length,0);
  }
});
test('an account exclusively in another unit is preserved when local lab bond ends',async()=>{
  const account=accountOf('other'),f=fixture({lab:true,account,additional:[fixtureJob]});const v=await f.store.view(id);
  assert.equal(v.lifecycle.actions.terminate,true);await commandFor(f,v,termination(v));
  assert.equal((await f.store.view(id)).lifecycle.status,'terminated');assert.deepEqual(f.account(),account);assert.equal(f.writes.length,0);
});
test('missing account does not prevent independent professional termination and rehire in lab',async()=>{
  const f=fixture({lab:true,additional:[fixtureJob]});let v=await f.store.view(id);
  await commandFor(f,v,termination(v));v=await f.store.view(id);assert.equal(v.lifecycle.actions.rehire,true);
  await commandFor(f,v,{type:'rehire',start:v.lifecycle.today,kind:'CLT',jobIds:[job]});assert.equal((await f.store.view(id)).lifecycle.status,'active');assert.equal(f.writes.length,0);
});
test('account revocation stays effective when subsequent append fails',async()=>{
  const f=fixture({lab:true,account:accountOf(),additional:[fixtureJob],failAppend:true});const v=await f.store.view(id);
  await assert.rejects(commandFor(f,v,termination(v)),/fixture append unavailable/);
  assert.equal(f.account().active,false);assert.deepEqual(f.account().sessions,[]);assert.equal(f.account().passwordHash,undefined);
  assert.equal((await f.store.view(id)).lifecycle.status,'active');assert.equal(f.docs.length,2);
});
test('invalid date/reason and unauthorized functions fail before account writes',async()=>{
  const f=fixture({lab:true,account:accountOf(),additional:[fixtureJob]});let v=await f.store.view(id);
  await assert.rejects(commandFor(f,v,{...termination(v),reason:' '}),{status:422});assert.equal(f.writes.length,0);
  await commandFor(f,v,termination(v));v=await f.store.view(id);
  await assert.rejects(commandFor(f,v,{type:'rehire',start:v.lifecycle.today,kind:'CLT',jobIds:[job],linkId:id}),{status:422});
  await assert.rejects(f.store.changeLifecycle({id,revision:v.revision,command:{type:'rehire',start:v.lifecycle.today,kind:'CLT',jobIds:[job]}},async()=>({...f.context,allow:k=>k!=='order.dineIn'})),{status:409});
  assert.equal((await f.store.view(id)).lifecycle.status,'terminated');
});

test('authentication service refuses the old session and login after suspension and professional return',async()=>{
  const password='Fixture!'+randomUUID();
  const account=accountOf('loja',{passwordHash:await hashPassword(password),temporary:undefined,firstGrant:undefined,sessions:[],failures:[],lockedUntil:0});
  const f=fixture({account,additional:[fixtureJob]});
  const auth=createAuth({...f.context,accounts:f.authAdapter,devices:{async check(_device,_session,_touch,browser){if(browser)browser.id='fixture';return 'generation';}},resolveJobRights:createJobRightsResolver(f.connections,f.context),write(){}});
  const login=await auth.login({username:account._id,password});
  assert.equal(await auth.authorize(login.token,'order.dineIn',{company:'alpha',unit:'loja'}),'allow');
  let v=await f.store.view(id);
  await commandFor(f,v,{...command,start:v.lifecycle.today,expectedReturn:v.lifecycle.today,suspendAccess:true});
  await assert.rejects(auth.session(login.token),{status:401});
  await assert.rejects(auth.login({username:account._id,password}),{status:401});
  v=await f.store.view(id);await commandFor(f,v,{type:'returnFromAbsence',date:v.lifecycle.today});
  await assert.rejects(auth.login({username:account._id,password}),{status:401});
  await assert.rejects(auth.session(login.token),{status:401});
});
