/* ERP COMPANY — FOODMANAGER
 * @file tests/cash.test.js
 * @module Cash
 * @layer Tests
 * @description EN: Cash permissions and durable transitions / PT: Permissões e transições persistentes de Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Cash permissions and durable transitions / Permissões e transições persistentes de Caixa
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, cashRequestAllowed } from '../src/auth/authorization.js';
import { HttpProblem } from '../src/core/http/problem.js';
import { entry } from '../src/core/audit/sanitizer.js';
import { initialCash, dateAt, transition, projectCash, validateState } from '../src/cash/model.js';
import { cashStore } from '../src/cash/repository.js';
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
  const docs=new Map(),events=[];let failAudit=false,uncertain=false;
  const cash={async findOne(filter){return [...docs.values()].filter(x=>x.company===filter.company&&x.unit===filter.unit&&x.labUnit===filter.labUnit&&x._id>=filter._id.$gte&&x._id<filter._id.$lt).sort((a,b)=>b._id.localeCompare(a._id))[0]??null;},async insertOne(doc,options){assert.deepEqual(options.writeConcern,{w:'majority',j:true});if(docs.has(doc._id))throw Object.assign(new Error(),{code:11000});docs.set(doc._id,structuredClone(doc));if(uncertain)throw new Error('unknown');}};
  const connections={async getDatabase(company){assert.ok(['alpha','beta'].includes(company));return {collection:n=>n==='cash_sessions_v1'?cash:{findOne:async()=>null}};}};
  const trail={async stage(doc,event,facts,critical){assert.ok(critical);if(failAudit)throw new HttpProblem(503);const row=entry(doc.company,doc.unit,instant,event,facts);doc.auditPending=[row];events.push(['stage',row]);return row;},async publish(source,doc,row){assert.equal(source,'cash_sessions_v1');assert.ok(docs.has(doc._id));events.push(['publish',row]);},async record(event){events.push([event]);}};
  function actor(role,changes,s){return {...ctx(role,changes,s),trail};}
  return {docs,events,connections,actor,fail:()=>{failAudit=true;},uncertain:()=>{uncertain=true;}};
}
test('33.2 • repository concurrent append yields one success, persists and retains audit',async()=>{
  const f=fake(),a=f.actor('owner'),b=f.actor('manager');
  const results=await Promise.allSettled([cashStore(f.connections,a,()=>instant).change('open',0,async()=>a),cashStore(f.connections,b,()=>instant).change('open',0,async()=>b)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);assert.equal(f.docs.size,1);
  const restored=await cashStore(f.connections,b,()=>instant+86400000).view(async()=>b);assert.equal(restored.status,'open');assert.equal(restored.detail.date,'2026-12-23');assert.equal(f.events.filter(e=>e[0]==='publish').length,1);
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
  const f=fake(),a=f.actor('owner');f.uncertain();const store=cashStore(f.connections,a,()=>instant);await assert.rejects(store.change('open',0,async()=>a));assert.equal(f.docs.size,1);assert.equal((await store.view(async()=>a)).status,'open');await assert.rejects(store.change('open',0,async()=>a),status(409));assert.equal(f.docs.size,1);assert.equal(f.events.filter(e=>e[0]==='publish').length,0);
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
