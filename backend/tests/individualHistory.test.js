/* ERP COMPANY — FOODMANAGER
 * @file tests/individualHistory.test.js
 * @module People
 * @layer Test
 * @description EN: Scoped history tests / PT: Testes de histórico por escopo
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | TEST | Individual history / Histórico individual
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {individualHistory,historyAccess,validateHistory,projectBond,projectAudit,cursorClause,mergeHistory} from '../src/people/history.js';
import {rights} from '../src/people/model.js';
import {entry} from '../src/core/audit/sanitizer.js';
const id='00000000-0000-4000-8000-000000000001', actor='00000000-0000-4000-8000-000000000002';
const scope={company:'alpha',unit:'loja',labUnit:null};
const permissions=['staff.read','staff.private','staff.link','audit.business'];
const payload={id,actor:null,from:null,to:null,type:'all',cursor:null,export:false};
const prefix=JSON.stringify([scope.company,scope.unit])+':';
const person={...scope,_id:id,code:1,value:{name:'Pessoa teste',cpf:'PRIVATE_CPF',phone:'PRIVATE_PHONE'}};
const operator={...scope,_id:actor,code:2,value:{name:'Operador teste',cpf:'PRIVATE_OPERATOR'}};
function bond(n,at,record={},patch={}){return {...scope,_id:prefix+String(n).padStart(16,'0'),revision:n,actor,at,action:n===1?'created':'edited',record:{id,type:'assignment',kind:'CLT',start:'2026-01-01',snapshot:{kind:'CLT',start:'2026-01-01',primary:n===1?'Caixa':'Gerente',extra:[]},...record},...patch}}
function audit(n,at,event='account.suspended',patch={}){return {company:'alpha',unit:'loja',_id:'event-'+String(n).padStart(4,'0'),actor,target:id,at,channel:'business',result:'success',event,before:'active',after:'suspended',passwordHash:'PRIVATE_HASH',...patch}}
const get=(doc,key)=>key.split('.').reduce((obj,k)=>obj?.[k],doc);
function matches(doc,q){return Object.entries(q).every(([key,want])=>{
 if(key==='$or')return want.some(branch=>matches(doc,branch));
 const got=get(doc,key);
 if(want&&typeof want==='object')return Object.entries(want).every(([op,v])=>({'$lt':()=>got<v,'$gte':()=>got>=v,'$in':()=>v.includes(got),'$exists':()=>((got!==undefined)===v)})[op]());
 return want===null?got==null:got===want;
})}
function fixture(bonds=[],audits=[],people=[person,operator]){
 const queries=[],logs=[];const sources={people_v1:people,catalogs_v1:bonds,security_audit_v1:audits};
 const sorted=(rows,sort={})=>[...rows].sort((a,b)=>{for(const [k,dir] of Object.entries(sort)){const x=get(a,k),y=get(b,k);if(x!==y)return (x<y?-1:1)*dir}return 0});
 const db={collection(name){return {async findOne(q,options={}){queries.push({name,q,options});return sorted(sources[name].filter(d=>matches(d,q)),options.sort)[0]??null},find(q,options){queries.push({name,q,options});let rows=sources[name].filter(d=>matches(d,q));return {sort(spec){rows=sorted(rows,spec);return this},limit(n){rows=rows.slice(0,n);return this},async toArray(){return rows}}}}}};
 const ctx={...scope,actor,deviceId:'device',allow:k=>permissions.includes(k),trail:{async record(event,facts,required){logs.push({event,facts,required})}}};
 return {db,ctx,queries,logs,read:(input=payload)=>individualHistory(db,ctx,input)};
}
test('30.5.5 • permission requires each explicit right, including audit veto',()=>{for(const denied of permissions){const ctx={allow:k=>permissions.includes(k)&&k!==denied};assert.equal(historyAccess(ctx),false);assert.equal(rights(ctx).history,false)}assert.equal(historyAccess({allow:()=>true}),true);assert.equal(rights({allow:()=>true,manageJobs:true}).history,false);assert.equal(historyAccess({allow:()=>1}),false)});
test('30.5.5 • rejects untrusted fields and invalid query types',()=>{for(const patch of [{unit:'foreign'},{actor:{$ne:null}},{type:'__proto__'},{from:1,to:1},{from:Infinity},{cursor:{at:1,id:'a',source:'other'}},{cursor:{at:1,id:'a',source:'audit'},export:true},{id:'bad'}])assert.throws(()=>validateHistory({...payload,...patch}),{status:422})});
test('30.5.5 • before and after do not expose termination notes, reason, link id or raw credentials',()=>{const old=bond(1,1);const current=bond(2,2,{lifecycle:{status:'terminated',linkId:'PRIVATE_LINK',termination:{date:'2026-12-21',notes:'PRIVATE_NOTE',reason:'PRIVATE_REASON'}},lifecycleEvent:{type:'terminate',effectiveDate:'2026-12-21',before:{notes:'PRIVATE_BEFORE'}}});const row=projectBond(current,old);assert.equal(row.type,'terminate');assert.equal(row.before.status,'active');assert.equal(row.after.terminationDate,'2026-12-21');assert.ok(!JSON.stringify(row).includes('PRIVATE_'));const log=projectAudit(audit(1,2));assert.deepEqual(log.after,{status:'suspended'});assert.ok(!JSON.stringify(log).includes('PRIVATE_'))});
test('30.5.5 • merges committed events, avoids duplicate audit link events, filters and resolves local operator',async()=>{const f=fixture([bond(1,1),bond(2,3)],[audit(1,2,'person.created'),audit(2,4,'person.linked'),audit(3,5),audit(4,6,'account.suspended',{channel:'technical',result:'attempt'}),audit(5,7,'person.edited',{unit:'other'})]);const result=await f.read();assert.deepEqual(result.rows.map(r=>r.type),['account.suspended','bond.edited','person.created','bond.created']);assert.equal(result.rows[1].before.functions[0],'Caixa');assert.equal(result.rows[1].after.functions[0],'Gerente');assert.ok(result.rows.every(r=>r.operator==='Operador teste'));assert.ok(!JSON.stringify(result).includes('PRIVATE_'));const filtered=await f.read({...payload,type:'bond.edited',from:3,to:4,actor});assert.equal(filtered.rows.length,1);assert.equal(filtered.rows[0].before.functions[0],'Caixa');assert.equal((await f.read({...payload,type:'account.suspended'})).rows.length,1);assert.equal(f.logs[0].event,'person.historyRead')});
test('30.5.5 • refuses shared or foreign person, and denied rights before reading',async()=>{const f=fixture([],[],[{...person,unit:'foreign'}]);await assert.rejects(f.read(),{status:404});assert.equal(f.queries.length,1);f.ctx.allow=()=>false;await assert.rejects(f.read(),{status:403});assert.equal(f.queries.length,1)});
test('30.5.5 • applies same company, unit and lab scope to records and local operator',async()=>{const f=fixture([bond(1,1),bond(2,2,{}, {company:'beta'}),bond(3,3,{}, {labUnit:'foreign'}),bond(4,4,{}, {unit:'other'})],[audit(1,1),audit(2,2,'person.edited',{company:'beta'}),audit(3,3,'person.edited',{target:actor})],[person,{...operator,unit:'other'}]);const result=await f.read();assert.equal(result.rows.length,2);assert.ok(result.rows.every(r=>r.operator===actor));assert.ok(!JSON.stringify(result).includes('Operador teste'))});
test('30.5.5 • cursor traverses mixed streams at equal timestamps without duplication or omission',async()=>{const bonds=Array.from({length:35},(_,n)=>bond(n+1,100));const audits=Array.from({length:35},(_,n)=>audit(n+1,100));const f=fixture(bonds,audits);let cursor=null;const rows=[];do{const result=await f.read({...payload,cursor});rows.push(...result.rows);cursor=result.next}while(cursor);assert.equal(rows.length,70);assert.equal(new Set(rows.map(r=>r.source+r.id)).size,70);assert.ok(rows.slice(0,35).every(r=>r.source==='bond'));assert.deepEqual(cursorClause({at:100,source:'bond',id:'a'},'audit'),{$or:[{at:{$lt:100}},{at:100}]});assert.equal(mergeHistory([{id:'a',source:'bond',at:1}],[{id:'b',source:'audit',at:2}],1)[0].id,'b')});
test('30.5.5 • PDF export rechecks rights, audits and refuses silent truncation',async()=>{const f=fixture([bond(1,1)],[audit(1,1)]);assert.equal((await f.read({...payload,export:true})).rows.length,2);assert.equal(f.logs.at(-1).event,'person.historyExport');assert.equal(f.logs.at(-1).required,true);f.ctx.trail.record=async()=>{throw Object.assign(new Error('audit'),{status:503})};await assert.rejects(f.read({...payload,export:true}),{status:503});const many=fixture([],Array.from({length:301},(_,n)=>audit(n,n)));await assert.rejects(many.read({...payload,export:true}),{status:422});assert.equal(many.logs.length,0)});
test('30.5.5 • audit sanitizes history consult and export without private fields',()=>{for(const name of ['person.historyRead','person.historyExport']){const row=entry('alpha','loja',1,name,{actor,target:id,password:'PRIVATE',notes:'PRIVATE'});assert.equal(row.event,name);assert.equal(row.result,'success');assert.ok(!JSON.stringify(row).includes('PRIVATE'))}});
