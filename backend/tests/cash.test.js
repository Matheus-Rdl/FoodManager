/* ERP COMPANY — FOODMANAGER
 * @file tests/cash.test.js
 * @module Cash
 * @layer Tests
 * @description EN: Cash permissions and durable transitions / PT: Permissões e transições persistentes de Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.3.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.3.0 | Matheus Rodrigues | TEST | Scoped fault decorator validation / Validação do decorador delimitado de falhas
 * @history 2026-12-23 | 0.2.0 | Matheus Rodrigues | TEST | Restoration eligibility, recovery and concurrency / Elegibilidade, recuperação e concorrência da restauração
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Cash permissions and durable transitions / Permissões e transições persistentes de Caixa
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, cashRequestAllowed } from '../src/auth/authorization.js';
import { HttpProblem } from '../src/core/http/problem.js';
import { entry } from '../src/core/audit/sanitizer.js';
import { initialCash, dateAt, transition, projectCash, validateState } from '../src/cash/model.js';
import { cashStore } from '../src/cash/repository.js';
import { catalogStore } from '../src/catalogs/repository.js';
import { menuStore } from '../src/products/repository.js';
const zone='America/Sao_Paulo',instant=Date.parse('2026-12-24T02:50:00Z');
import {accountBinding,jobOptions} from '../src/catalogs/jobRights.js';
import {grantsFor} from '../src/people/jobRightsResolver.js';
const scope={company:'alpha',unit:'loja',labUnit:null};
function ctx(role,changes={},s=scope){
  const account={company:s.company,units:[s.unit],actor:role,active:true,member:true,access:[{unit:s.unit,roles:[role],grants:[],custom:[],denials:[],...changes}]};
  const decision=k=>evaluate(account,s.company,s.unit,k,s);
  return {...s,actor:role,operator:role+'_qa',deviceId:'device_'+role,allow:k=>decision(k)==='allow',requestOpen:cashRequestAllowed(account,s.company,s.unit)};
}
const change=(s,action,c)=>transition(s,action,s.revision,c,zone,instant);
const status=(n)=>({status:n});
test('33.2 • real rights 77/78/81, explicit function grants and no veto bypass',()=>{
  for(const role of ['owner','manager','supervisor'])assert.equal(change(initialCash(),'open',ctx(role)).status,'open');
  for(const role of ['attendant','production','reception','technicalAdmin'])assert.throws(()=>change(initialCash(),'open',ctx(role)),status(403));
  assert.throws(()=>change(initialCash(),'open',ctx('owner',{denials:['cash.open']})),status(403));
  assert.throws(()=>change(initialCash(),'open',ctx('attendant',{grants:['cash.open']})),status(403));
  assert.throws(()=>change(initialCash(),'open',ctx('attendant',{grants:['cash.request']})),status(403));
  assert.throws(()=>change(initialCash(),'request',ctx('reception',{denials:['cash.request']})),status(403));
  assert.throws(()=>change(initialCash(),'request',ctx('reception',{denials:['cash.open']})),status(403));
  assert.throws(()=>change(initialCash(),'request',ctx('owner')),status(403));
});
test('33.2 • request is unique, opening resolves it atomically, no duplicate or second shift',()=>{
  const request=change(initialCash(),'request',ctx('reception'));assert.equal(request.status,'closed');
  assert.throws(()=>change(request,'request',ctx('reception')),status(409));
  const opened=change(request,'open',ctx('manager'));assert.equal(opened.pending,null);assert.equal(opened.shift.requestId,request.pending.id);
  assert.throws(()=>change(opened,'open',ctx('owner')),status(409));
  assert.throws(()=>transition(request,'open',0,ctx('owner'),zone,instant),status(409));
});
test('33.2 • date is determined by server and stays fixed over midnight',()=>{
  const opened=change(initialCash(),'open',ctx('owner'));assert.equal(opened.shift.date,'2026-12-23');
  const now=instant+20*60000;assert.equal(dateAt(zone,now),'2026-12-24');
  const v=projectCash(opened,ctx('owner'),zone,now,'Matriz');assert.equal(v.detail.date,'2026-12-23');assert.equal(v.serverDate,'2026-12-24');
  assert.throws(()=>transition(initialCash(),'open',0,ctx('owner'),'Invalid/Zone',instant),status(503));
});
test('33.2 • minimal operational state for attendants, details separately authorized, no financial fixtures',()=>{
  const opened=change(initialCash(),'open',ctx('owner'));
  for(const role of ['owner','manager','supervisor','reception','attendant']){
    const v=projectCash(opened,ctx(role),zone,instant,'Matriz');assert.equal(v.status,'open');assert.equal(v.total,null);assert.equal(v.payment,null);assert.equal(!!v.detail,role!=='attendant');assert.equal(v.rights.open,false);
  }
  assert.equal(projectCash(opened,ctx('owner',{denials:['cash.read']}),zone,instant,'Matriz').detail,null);
  assert.equal(projectCash(opened,ctx('attendant',{grants:['cash.read']}),zone,instant,'Matriz').detail,null);
  assert.equal(projectCash(change(initialCash(),'request',ctx('reception')),ctx('attendant'),zone,instant,'Matriz').pending,null);
});
test('33.2 • previous pending permits opening, checking blocks, corrupt state fails closed',()=>{
  assert.equal(change({...initialCash(),previousPending:true},'open',ctx('owner')).previousPending,true);
  const opened=change(initialCash(),'open',ctx('owner'));
  assert.throws(()=>change({...opened,status:'checking'},'open',ctx('owner')),status(409));
  assert.throws(()=>validateState({...opened,shift:{...opened.shift,date:'2026-12-24'}}),status(503));
  assert.throws(()=>validateState({...opened,status:'closed'}),status(503));
});
function fake(){
  const docs=new Map(),catalogs=new Map(),events=[];let failAudit=false,uncertain=false,catalogFault=null;
  const cash={async findOne(filter){return [...docs.values()].filter(x=>x.company===filter.company&&x.unit===filter.unit&&x.labUnit===filter.labUnit&&x._id>=filter._id.$gte&&x._id<filter._id.$lt).sort((a,b)=>b._id.localeCompare(a._id))[0]??null;},async insertOne(doc,options){assert.deepEqual(options.writeConcern,{w:'majority',j:true});if(docs.has(doc._id))throw Object.assign(new Error(),{code:11000});docs.set(doc._id,structuredClone(doc));if(uncertain)throw new Error('unknown');}};
  const catalog={find(filter){let rows=[...catalogs.values()].filter(x=>x.company===filter.company&&x.unit===filter.unit&&(x.labUnit??null)===filter.labUnit&&x._id>=filter._id.$gte&&x._id<filter._id.$lt);return {sort(){rows.sort((a,b)=>a._id.localeCompare(b._id));return this;},async *[Symbol.asyncIterator](){yield*structuredClone(rows);}};},async insertOne(doc,options){assert.deepEqual(options.writeConcern,{w:'majority',j:true});if(catalogFault==='before'){catalogFault=null;throw new HttpProblem(503);}if(catalogs.has(doc._id))throw Object.assign(new Error(),{code:11000});catalogs.set(doc._id,structuredClone(doc));if(catalogFault==='after'){catalogFault=null;throw new Error('unknown catalog write');}}};
  const connections={async getDatabase(company){assert.ok(['alpha','beta'].includes(company));return {collection:n=>n==='cash_sessions_v1'?cash:n==='catalogs_v1'?catalog:{findOne:async()=>null}};}};
  const trail={async stage(doc,event,facts,critical){assert.ok(critical);if(failAudit)throw new HttpProblem(503);const row=entry(doc.company,doc.unit,instant,event,facts);(doc.auditPending??=[]).push(row);events.push(['stage',row]);return row;},async publish(source,doc,row){assert.ok((source==='cash_sessions_v1'?docs:catalogs).has(doc._id));events.push(['publish',row,source]);},async record(event){events.push([event]);}};
  function actor(role,changes,s){return {...ctx(role,changes,s),trail};}
  return {docs,catalogs,events,connections,actor,fail:()=>{failAudit=true;},uncertain:()=>{uncertain=true;},catalogFault:value=>{catalogFault=value;}};
}
test('33.2 • repository concurrent append yields one success, persists and retains audit',async()=>{
  const f=fake(),a=f.actor('owner'),b=f.actor('manager');
  const results=await Promise.allSettled([cashStore(f.connections,a,()=>instant).change('open',0,async()=>a),cashStore(f.connections,b,()=>instant).change('open',0,async()=>b)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);assert.equal(f.docs.size,1);
  const restored=await cashStore(f.connections,b,()=>instant+86400000).view(async()=>b);assert.equal(restored.status,'open');assert.equal(restored.detail.date,'2026-12-23');assert.equal(f.events.filter(e=>e[0]==='publish'&&e[2]==='cash_sessions_v1').length,1);
  const persisted=[...f.docs.values()][0];assert.equal(persisted.auditPending[0].event,'cash.opened');assert.equal(persisted.auditPending[0].target,persisted.state.shift.id);
});
test('33.2 • persisted request resolution and isolation by company, unit and lab',async()=>{
  const f=fake(),r=f.actor('reception'),a=f.actor('owner');const requested=await cashStore(f.connections,r,()=>instant).change('request',0,async()=>r);assert.ok(requested.pending);
  const opened=await cashStore(f.connections,a,()=>instant).change('open',1,async()=>a);assert.equal(opened.status,'open');assert.equal(opened.pending,null);assert.equal(f.docs.size,2);
  for(const s of [{...scope,company:'beta'},{...scope,unit:'outra'},{...scope,labUnit:'lab_x'}]){const other=f.actor('owner',{},s);assert.equal((await cashStore(f.connections,other,()=>instant).view(async()=>other)).status,'closed');}
});
test('33.2 • audit outage and lost permission prevent append',async()=>{
  const f=fake(),a=f.actor('owner');f.fail();await assert.rejects(cashStore(f.connections,a,()=>instant).change('open',0,async()=>a),status(503));assert.equal(f.docs.size,0);
  const g=fake(),b=g.actor('owner');let checks=0;await assert.rejects(cashStore(g.connections,b,()=>instant).change('open',0,async()=>++checks===1?b:g.actor('owner',{denials:['cash.open']})),status(403));assert.equal(g.docs.size,0);
});
test('33.2 • unknown write result must be read, not replayed',async()=>{
  const f=fake(),a=f.actor('owner');f.uncertain();const store=cashStore(f.connections,a,()=>instant);await assert.rejects(store.change('open',0,async()=>a));assert.equal(f.docs.size,1);assert.equal((await store.view(async()=>a)).status,'open');await assert.rejects(store.change('open',0,async()=>a),status(409));assert.equal(f.docs.size,1);assert.equal(f.events.filter(e=>e[0]==='publish'&&e[2]==='cash_sessions_v1').length,0);
});
test('33.2 • audit projection includes stable id but never names or credentials',()=>{
  for(const event of ['cash.opened','cash.requested']){const row=entry('alpha','loja',instant,event,{actor:'actor',target:'shift',deviceId:'device',historyIndex:1,operator:'private',password:'secret'});assert.equal(row.target,'shift');assert.equal(row.historyIndex,1);assert.equal(row.operator,undefined);assert.equal(row.password,undefined);}
});

test('33.2 • managed job with order grants does not implicitly receive cash rights',()=>{
  const account={company:'alpha',units:['loja'],actor:'managed',active:true,member:true,access:[{unit:'loja',roles:[],grants:['order.dineIn','order.delivery','sales.total'],custom:[],denials:[]}]};
  const decision=k=>evaluate(account,'alpha','loja',k,scope);assert.equal(decision('order.dineIn'),'allow');assert.equal(decision('cash.open'),'deny');assert.equal(decision('cash.read'),'deny');
  const c={...scope,actor:'managed',operator:'managed_qa',allow:k=>decision(k)==='allow',requestOpen:false};const v=projectCash(initialCash(),c,zone,instant,'Matriz');assert.deepEqual(v.rights,{open:false,request:false,detail:false});
});

// EN: Managed job rights are selected, never inferred from labels. PT: Direitos por função são selecionados, nunca inferidos pelo nome.
test('33.2 • job catalog, accumulated rights, removal, and request distinct from open',()=>{
  const admin={unit:'loja',manageJobs:true,allow:()=>true};
  const job=(id,name,actions)=>({id,type:'job_function',name,active:true,actions});
  const a=job('10000000-0000-4000-8000-000000000001','Gerente',['order.dineIn','cash.open','cash.read']);
  const b=job('10000000-0000-4000-8000-000000000002','Recepção',['order.dineIn','cash.request','cash.read']);
  const c=job('10000000-0000-4000-8000-000000000003','Proprietário',['order.dineIn']);
  const choices=jobOptions(admin).choices.map(x=>x.key);for(const key of ['cash.open','cash.request','cash.read'])assert.ok(choices.includes(key));
  const effective=jobs=>{const grants=grantsFor(jobs,{primary:jobs[0].id,extra:jobs.slice(1).map(j=>j.id),cumulative:true});const binding={...accountBinding(jobs,admin),grants};return {company:'alpha',unit:'loja',units:['loja'],actor:'qa_managed',active:true,member:true,managedAccount:true,access:[binding]};};
  const rights=acct=>({open:evaluate(acct,'alpha','loja','cash.open',scope)==='allow',request:cashRequestAllowed(acct,'alpha','loja'),detail:evaluate(acct,'alpha','loja','cash.read',scope)==='allow'});
  assert.deepEqual(rights(effective([a])),{open:true,request:false,detail:true});
  assert.deepEqual(rights(effective([b])),{open:false,request:true,detail:true});
  assert.deepEqual(rights(effective([c])),{open:false,request:false,detail:false});
  assert.deepEqual(rights(effective([a,b])),{open:true,request:false,detail:true});
  const veto=effective([a,b]);veto.access[0].denials=['cash.open'];assert.deepEqual(rights(veto),{open:false,request:false,detail:true});
  assert.throws(()=>accountBinding(a,{...admin,allow:k=>k!=='cash.open'}),{status:403});
});

// EN: Persisted opening and catalog contract doubles, not real MongoDB. PT: Dublês de abertura e catálogo, não MongoDB real.
const productId=n=>`10000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
async function seedMenu(f,actor,records){
  const store=catalogStore(f.connections,actor);
  for(const [i,fields] of records.entries())await store.append(i+1,{action:'created',record:{type:'product',id:productId(i+1),name:'QA '+i,code:i+1,priceCents:1500,active:true,availability:'next',availabilityAt:instant-1,revision:1,...fields}},async()=>actor);
  return store;
}
const markers=f=>[...f.catalogs.values()].filter(x=>x.record.type==='menu_shift_restoration');
test('33.3 • only eligible products and extras restored in one catalog revision, original actor and prices preserved',async()=>{
  const f=fake(),owner=f.actor('owner'),r=f.actor('reception');
  const store=await seedMenu(f,owner,[{}, {type:'product_extra'}, {availability:'manual'}, {availability:'pending'}, {active:false}, {availabilityAt:instant}, {availabilityAt:instant+1}, {availability:'available'}]);
  await cashStore(f.connections,r,()=>instant-1).change('request',0,async()=>r);
  assert.equal(markers(f).length,0);
  const before=await store.load();
  await cashStore(f.connections,owner,()=>instant).change('open',1,async()=>owner);
  const after=await store.load(),rows=[...after.products,...after.extras];
  assert.equal(after.revision,before.revision+1);assert.equal(markers(f).length,1);
  for(const n of [1,2]){const row=rows.find(x=>x.id===productId(n));assert.equal(row.availability,'available');assert.equal(row.priceCents,1500);assert.equal(row.code,n);assert.equal(row.revision,2);assert.equal(row.updatedBy,owner.actor);}
  for(const row of [...before.products,...before.extras].filter(x=>![productId(1),productId(2)].includes(x.id)))assert.deepEqual(rows.find(x=>x.id===row.id),row);
  const marker=markers(f)[0];assert.equal(marker.record.changes.length,2);assert.equal(marker.auditPending.length,3);assert.equal(after.restoredShifts.get(marker.record.id),instant);
  assert.deepEqual(marker.auditPending.map(x=>x.event),['menu.shiftRestored','product.availabilityChanged','product.extra.availabilityChanged']);
  await cashStore(f.connections,r,()=>instant+86400000).view(async()=>r);assert.equal(markers(f).length,1);
  assert.equal((await menuStore(f.connections,r).view(async()=>r)).revision,after.revision);
});
test('33.3 • recovery after failed or uncertain catalog insert, no second opening and no repeated restoration',async()=>{
  for(const fault of ['before','after']){
    const f=fake(),owner=f.actor('owner'),r=f.actor('reception'),store=await seedMenu(f,owner,[{}]);
    f.catalogFault(fault);await assert.rejects(cashStore(f.connections,owner,()=>instant).change('open',0,async()=>owner));
    assert.equal(f.docs.size,1);assert.equal(markers(f).length,fault==='after'?1:0);
    const menu=await menuStore(f.connections,r).view(async()=>r);assert.equal(menu.rows[0].availability,'available');assert.equal(markers(f).length,1);
    assert.equal(markers(f)[0].actor,owner.actor);assert.equal(markers(f)[0].auditPending[0].deviceId,owner.deviceId);
    const cash=await cashStore(f.connections,owner,()=>instant+1).view(async()=>owner);assert.equal(cash.status,'open');
    assert.equal((await store.load()).revision,2);await assert.rejects(cashStore(f.connections,owner,()=>instant+2).change('open',0,async()=>owner),status(409));
    assert.equal(markers(f).length,1);assert.equal(f.docs.size,1);
  }
});
test('33.3 • competing reconciliations, reblock in same shift and isolation',async()=>{
  const f=fake(),owner=f.actor('owner'),r=f.actor('reception'),store=await seedMenu(f,owner,[{}]);
  f.catalogFault('before');await assert.rejects(cashStore(f.connections,owner,()=>instant).change('open',0,async()=>owner));
  await Promise.all([cashStore(f.connections,owner).view(async()=>owner),menuStore(f.connections,r).view(async()=>r)]);
  assert.equal(markers(f).length,1);
  const state=await store.load(),old=state.products[0];
  await store.append(state.revision+1,{action:'availabilityChanged',record:{...old,availability:'next',availabilityAt:instant+1,revision:old.revision+1}},async()=>owner);
  assert.equal((await menuStore(f.connections,r).view(async()=>r)).rows[0].availability,'next');assert.equal(markers(f).length,1);
  for(const other of [{...scope,unit:'other'},{...scope,labUnit:'other'},{...scope,company:'beta'}]){
    const a=f.actor('owner',{},other);assert.equal((await cashStore(f.connections,a).view(async()=>a)).status,'closed');assert.equal((await menuStore(f.connections,a).view(async()=>a)).rows.length,0);
  }
  assert.equal(markers(f).length,1);
});
test('33.3 • legacy opening does not trigger retroactive restoration; denied menu cannot recover',async()=>{
  const f=fake(),owner=f.actor('owner'),r=f.actor('reception'),store=await seedMenu(f,owner,[{}]);
  f.catalogFault('before');await assert.rejects(cashStore(f.connections,owner,()=>instant).change('open',0,async()=>owner));
  const denied={...r,allow:()=>false};await assert.rejects(menuStore(f.connections,denied).view(async()=>denied),status(403));assert.equal(markers(f).length,0);
  delete [...f.docs.values()][0].menuOpening;
  assert.equal((await cashStore(f.connections,owner).view(async()=>owner)).status,'open');assert.equal((await store.load()).products[0].availability,'next');assert.equal(markers(f).length,0);
});


// EN: QA controls must never turn a scoped failure into a global database operation.
// PT: Controles QA nunca convertem falha delimitada em operação global de banco.
test('33.4 • QA fault decorator scopes before and after failures and preserves other writes',async()=>{
  const {createCashQaControls}=await import('../integration/cashQaControls.js');
  const scope={company:'alpha',unit:'lab_'+'a'.repeat(24)},writes=[],reads=[];
  const collection={async insertOne(doc,options){writes.push({doc:structuredClone(doc),options});return {acknowledged:true};},find(filter){reads.push(filter);return {toArray:async()=>[]};}};
  const manager={async getDatabase(){return {databaseName:'foodmanager_test_alpha',collection:()=>collection};}};
  assert.throws(()=>createCashQaControls(manager,{company:'alpha',unit:'real'}));
  const qa=createCashQaControls(manager,scope);await assert.rejects(qa.connections.getDatabase('beta'));
  const db=await qa.connections.getDatabase('alpha'),catalog=db.collection('catalogs_v1');
  const doc={...scope,labUnit:scope.unit,record:{type:'menu_shift_restoration',id:'synthetic',changes:[]}},options={writeConcern:{w:'majority',j:true}};
  qa.setFault('before');await assert.rejects(catalog.insertOne(doc,options),{status:503});assert.equal(writes.length,0);
  await assert.rejects(catalog.insertOne({...doc,labUnit:'foreign'},options));assert.equal(qa.hits(),1);
  await catalog.insertOne({...doc,record:{type:'product'}},options);assert.equal(writes.length,1);
  qa.setFault('after');await assert.rejects(catalog.insertOne(doc,options),{status:503});assert.equal(writes.length,2);assert.deepEqual(writes[1],{doc,options});
  qa.setFault(null);assert.equal((await catalog.insertOne(doc,options)).acknowledged,true);assert.equal(qa.hits(),2);
  const sample=qa.sample();sample.record.id='changed';assert.equal(qa.sample().record.id,'synthetic');
  assert.deepEqual(await qa.inspect(),{openings:[],markers:[]});assert.equal(reads.length,2);
  assert.ok(reads.every(row=>row.company===scope.company&&row.unit===scope.unit&&row.labUnit===scope.unit));
  const wrong=createCashQaControls({getDatabase:async()=>({databaseName:'commercial'})},scope);await assert.rejects(wrong.connections.getDatabase('alpha'));
});
