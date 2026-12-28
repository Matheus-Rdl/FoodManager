/* ERP COMPANY — FOODMANAGER
 * @file tests/printQueue.test.js
 * @module Printing
 * @layer Test
 * @description EN: Queue contract and fault injection / PT: Contrato da fila e injeção de falhas
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Test — in-memory Mongo contract double
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | TEST | Native dispatch / Despacho nativo
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | TEST | Serial reconciliation gate / Conciliação serial bloqueada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Queue and failure scenarios / Cenários de fila e falha
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {capturePrintEvent,makePrintJobs} from '../src/printing/queueModel.js';
import {printQueueStore,queueCollection} from '../src/printing/queueRepository.js';
import {createPrintQueue} from '../src/printing/queueService.js';
import {createNativeDispatcher} from '../src/printing/nativeDispatcher.js';
import {renderQueueOriginal} from '../src/printing/queueReceipt.js';
import {renderReceipt} from '../src/printing/escpos.js';
import {createQueueProcessor} from '../src/printing/queueProcessor.js';
const clone=v=>structuredClone(v),status=n=>({status:n});
const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),labUnit:'lab_'+'a'.repeat(24)};
const other={company:'alpha',unit:'lab_'+'b'.repeat(24),labUnit:'lab_'+'b'.repeat(24)};
function order(ctx=scope){const id=randomUUID();const row={...ctx,_id:JSON.stringify([ctx.company,ctx.unit,ctx.labUnit,id]),id,number:1,date:'2026-12-28',shift:'test',createdAt:1000,mode:'takeaway',customerName:'QA',note:'',lines:[{id:'line',productId:'product',code:12,name:'Pastel',productKind:'prepared',qty:2,baseCents:1000,extras:[{id:'extra',name:'Queijo',qty:1,priceCents:200}],removal:'',note:'',lineCents:2400}],totalCents:2400};row.printOutbox=[capturePrintEvent(row,{event:'original',revision:0,at:1000,actor:'qa'})];return row;}
// EN: Explicit Mongo contract double; no actual server or network. PT: Dublê explícito do contrato, sem servidor real ou rede.
function fixture(){const docs={orders_v1:new Map(),[queueCollection]:new Map()};let now=1000,deny=null,fault=null,dbName='foodmanager_test_alpha';const indexes=[];
  const value=(r,k)=>k.split('.').reduce((x,y)=>x?.[y],r);
  const matches=(r,f)=>Object.entries(f).every(([k,v])=>{const x=value(r,k);if(v&&typeof v==='object'){if('$gt'in v)return x>v.$gt;if('$lte'in v)return x<=v.$lte;if('$exists'in v)return (x!==undefined)===v.$exists;}return x===v;});
  const sorted=(rows,sort={})=>rows.sort((a,b)=>{for(const [k,d]of Object.entries(sort)){const x=value(a,k),y=value(b,k);if(x!==y)return (x<y?-1:1)*d;}return 0;});
  const apply=(r,u)=>{for(const[k,v]of Object.entries(u.$set??{}))r[k]=clone(v);for(const[k,v]of Object.entries(u.$inc??{}))r[k]=(r[k]??0)+v;for(const[k,v]of Object.entries(u.$push??{}))(r[k]??=[]).push(clone(v));for(const[k,v]of Object.entries(u.$pull??{}))r[k]=r[k].filter(e=>!matches(e,v));};
  const db={get databaseName(){return dbName;},collection(name){const map=docs[name];assert.ok(map);const find=f=>[...map.values()].filter(r=>matches(r,f));return {async createIndex(keys,opts){indexes.push({name,keys,opts});},async findOne(f){return clone(find(f)[0]??null);},find(f){let rows=find(f).map(clone);return {sort(s){rows=sorted(rows,s);return this;},limit(n){rows=rows.slice(0,n);return this;},async toArray(){return rows;}};},async insertOne(j){if(map.has(j._id))throw Object.assign(Error('duplicate'),{code:11000});if(fault==='beforeInsert'){fault=null;throw Error('before insert');}map.set(j._id,clone(j));if(fault==='afterInsert'){fault=null;throw Error('lost insert response');}return {acknowledged:true};},async updateOne(f,u){const r=find(f)[0];if(!r)return {matchedCount:0};if(fault==='beforeAck'){fault=null;throw Error('before ack');}apply(r,u);if(fault==='afterAck'){fault=null;throw Error('lost ack');}return {matchedCount:1};},async findOneAndUpdate(f,u,o){const r=sorted(find(f),o.sort)[0];if(!r)return null;apply(r,u);if(fault==='afterTransition'){fault=null;throw Error('lost transition');}return clone(r);}};}};
  const connections={getDatabase:async()=>db};const make=()=>createPrintQueue({storeFor:c=>printQueueStore(connections,c),authorize:async(_c,a,s)=>deny!==a&&s!=='forbidden',now:()=>now});
  const add=(c=scope)=>{const r=order(c);docs.orders_v1.set(r._id,r);return r;};
  return {add,make,docs,indexes,advance:n=>{now+=n;},setFault:x=>{fault=x;},deny:a=>{deny=a;},dbName:n=>{dbName=n;}};
}
const ready=async()=>{const f=fixture(),r=f.add(),q=f.make();await q.reconcile(scope,'worker');return {f,r,q};};
test('39 • original two vias, edit/cancel kitchen only; snapshots immutable and legacy ignored',async()=>{const f=fixture(),r=f.add(),old=order();delete old.printOutbox;f.docs.orders_v1.set(old._id,old);const before=clone(r);r.lines[0].qty=3;r.totalCents=3600;r.printOutbox.push(capturePrintEvent(r,{event:'change',revision:2,at:1100,actor:'qa',reason:'Mais um',previous:before}));r.printOutbox.push(capturePrintEvent(r,{event:'cancel',revision:3,at:1200,actor:'qa',reason:'Cancelado',previous:r}));const q=f.make();assert.deepEqual(await q.reconcile(scope,'worker'),{events:3,jobs:4});const jobs=[...f.docs[queueCollection].values()];assert.deepEqual(jobs.map(j=>[j.event,j.via]),[['original','kitchen'],['original','customer'],['change','kitchen'],['cancel','kitchen']]);assert.equal(jobs[0].payload.snapshot.lines[0].qty,2);assert.equal(jobs[2].payload.before.lines[0].qty,2);assert.equal(jobs[2].payload.snapshot.lines[0].qty,3);assert.equal(r.printOutbox.length,0);assert.equal((await q.reconcile(scope,'worker')).jobs,0);});
test('39 • lost insert response leaves outbox; restart completes exactly two logical jobs',async()=>{const f=fixture(),r=f.add();f.setFault('afterInsert');await assert.rejects(f.make().reconcile(scope,'worker'),/lost insert/);assert.equal(r.printOutbox.length,1);assert.equal(f.docs[queueCollection].size,1);await f.make().reconcile(scope,'worker');assert.equal(f.docs[queueCollection].size,2);assert.equal(r.printOutbox.length,0);});
test('39 • lost acknowledgement and concurrent reconcilers do not duplicate',async()=>{const f=fixture(),r=f.add();f.setFault('beforeAck');await assert.rejects(f.make().reconcile(scope,'worker'),/before ack/);assert.equal(f.docs[queueCollection].size,2);assert.equal(r.printOutbox.length,1);await Promise.all([f.make().reconcile(scope,'worker'),f.make().reconcile(scope,'worker')]);assert.equal(f.docs[queueCollection].size,2);assert.equal(r.printOutbox.length,0);});
test('39 • lost ack after write is safe and terminal job is not reset',async()=>{const f=fixture(),r=f.add();f.setFault('afterAck');await assert.rejects(f.make().reconcile(scope,'worker'),/lost ack/);assert.equal(r.printOutbox.length,0);const q=f.make(),j=await q.reserve(scope,'pc');await q.start(scope,'pc',j.id,j.token);await q.settle(scope,'pc',j.id,j.token,'accepted');await q.reconcile(scope,'worker');assert.equal((await q.inspect(scope,'worker',j.id)).state,'accepted');});
test('39 • conflicting existing identity blocks acknowledgement',async()=>{const f=fixture(),r=f.add(),j=makePrintJobs(r,r.printOutbox[0])[0];j.hash='corrupt';f.docs[queueCollection].set(j._id,j);await assert.rejects(f.make().reconcile(scope,'worker'),status(409));assert.equal(r.printOutbox.length,1);});
test('39 • concurrent station reservations are exclusive, no payload until start',async()=>{const {q}=await ready();const [a,b,c]=await Promise.all(['pc','tablet','pc2'].map(s=>q.reserve(scope,s)));assert.ok(a&&b);assert.notEqual(a.id,b.id);assert.equal(c,null);assert.equal(a.payload,undefined);assert.equal(a.via,'kitchen');assert.equal(b.via,'customer');await assert.rejects(q.start(scope,'tablet',a.id,a.token),status(409));});
test('39 • per-copy payload projection and partial success',async()=>{const {q}=await ready();const a=await q.reserve(scope,'pc'),b=await q.reserve(scope,'pc');const ka=await q.start(scope,'pc',a.id,a.token),cb=await q.start(scope,'pc',b.id,b.token);assert.equal(ka.payload.snapshot.lines[0].code,12);assert.equal(ka.payload.snapshot.totalCents,undefined);assert.equal(ka.payload.snapshot.lines[0].extras[0].priceCents,undefined);assert.equal(cb.payload.snapshot.lines[0].code,undefined);assert.equal(cb.payload.snapshot.totalCents,2400);await q.settle(scope,'pc',a.id,a.token,'accepted');await q.settle(scope,'pc',b.id,b.token,'failed');assert.equal((await q.inspect(scope,'worker',a.id)).state,'accepted');assert.equal((await q.inspect(scope,'worker',b.id)).state,'failed');assert.equal(await q.reserve(scope,'pc'),null);});
test('39 • expired reservation returns to pending with new token; sending becomes uncertain',async()=>{const {q,f}=await ready();const a=await q.reserve(scope,'pc'),b=await q.reserve(scope,'pc');await q.start(scope,'pc',b.id,b.token);f.advance(30001);assert.equal(await q.recover(scope,'worker'),2);const again=await q.reserve(scope,'pc');assert.equal(again.id,a.id);assert.notEqual(again.token,a.token);await assert.rejects(q.start(scope,'pc',a.id,a.token),status(409));assert.equal((await q.inspect(scope,'worker',b.id)).state,'uncertain');assert.equal(await q.reserve(scope,'pc'),null);});
test('39 • lost start response never becomes pending automatically',async()=>{const {q,f}=await ready();const a=await q.reserve(scope,'pc');f.setFault('afterTransition');await assert.rejects(q.start(scope,'pc',a.id,a.token),/lost transition/);f.advance(30001);await f.make().recover(scope,'worker');assert.equal((await q.inspect(scope,'worker',a.id)).state,'uncertain');});
test('39 • lost settlement response resolved by inspection, no resend',async()=>{const {q,f}=await ready();const a=await q.reserve(scope,'pc');await q.start(scope,'pc',a.id,a.token);f.setFault('afterTransition');await assert.rejects(q.settle(scope,'pc',a.id,a.token,'accepted'),/lost transition/);assert.equal((await f.make().inspect(scope,'worker',a.id)).state,'accepted');await assert.rejects(q.settle(scope,'pc',a.id,a.token,'accepted'),status(409));});
test('39 • explicit cancellation only while pending, with reason; no automatic retry',async()=>{const {q,f}=await ready();const j=[...f.docs[queueCollection].values()][0];await assert.rejects(q.cancelPending(scope,'worker',j._id,''),status(422));assert.equal((await q.cancelPending(scope,'worker',j._id,'QA')).state,'cancelled');const b=await q.reserve(scope,'pc');await assert.rejects(q.cancelPending(scope,'worker',b.id,'QA'),status(409));});
test('39 • scope, production gate, live revocation and invalid identifier',async()=>{const {q,f}=await ready();assert.equal(await q.reserve(other,'pc'),null);await assert.rejects(q.reserve({...scope,company:'beta'},'pc'),status(403));await assert.rejects(q.reserve({...scope,unit:'real'},'pc'),status(403));await assert.rejects(q.reserve(scope,'forbidden'),status(403));const a=await q.reserve(scope,'pc');await assert.rejects(q.inspect(other,'worker',a.id),status(404));await assert.rejects(q.inspect(scope,'worker',{$ne:null}),status(422));f.deny('start');await assert.rejects(q.start(scope,'pc',a.id,a.token),status(403));f.deny(null);f.dbName('foodmanager_prod_alpha');await assert.rejects(q.reserve(scope,'pc'),status(403));});
test('39 • bounded repeated expired reservations become failed, not infinite history',async()=>{const {q,f}=await ready();let a;for(let n=0;n<10;n++){const j=await q.reserve(scope,'pc');a??=j;assert.equal(j.id,a.id);f.advance(30001);await q.recover(scope,'worker');}assert.equal((await q.inspect(scope,'worker',a.id)).state,'failed');assert.equal((await q.reserve(scope,'pc')).via,'customer');});

// EN: Automatic reconciliation is deliberately independent of delivery. PT: Conciliação automática é independente do envio.
const processor=(f,ctx=scope)=>createQueueProcessor({scope:ctx,worker:'worker',queue:f.make(),intervalMs:250});
test('41.2 • serial reconciliation produces the approved copies without reserving or sending',async()=>{
  const f=fixture(),row=f.add(),foreign=f.add(other),legacy=order();delete legacy.printOutbox;f.docs.orders_v1.set(legacy._id,legacy);
  row.printOutbox.push(capturePrintEvent(row,{event:'change',revision:1,at:1100,actor:'qa',previous:row}),capturePrintEvent(row,{event:'cancel',revision:2,at:1200,actor:'qa',previous:row}));
  const p=processor(f);assert.deepEqual(await p.cycle(),{recovered:0,events:3,jobs:4,dispatch:'blocked'});
  assert.deepEqual(await p.cycle(),{recovered:0,events:0,jobs:0,dispatch:'blocked'});
  const jobs=[...f.docs[queueCollection].values()];assert.deepEqual(jobs.map(j=>j.event+':'+j.via),['original:kitchen','original:customer','change:kitchen','cancel:kitchen']);
  assert.ok(jobs.every(j=>j.state==='pending'&&j.attempts===0));assert.equal(row.printOutbox.length,0);assert.equal(foreign.printOutbox.length,1);p.stop();
});
test('41.2 • overlapping cycles coalesce; independent reconcilers retain one logical task per copy',async()=>{
  const f=fixture();f.add();const p=processor(f),q=processor(f);const a=p.cycle(),b=p.cycle();assert.equal(a,b);await Promise.all([a,b,q.cycle()]);assert.equal(f.docs[queueCollection].size,2);p.stop();q.stop();
});
test('41.2 • recover expired leases without requeueing uncertain delivery',async()=>{
  const {f,q}=await ready();const a=await q.reserve(scope,'pc'),b=await q.reserve(scope,'pc');await q.start(scope,'pc',b.id,b.token);f.advance(30001);
  const p=processor(f);assert.equal((await p.cycle()).recovered,2);assert.equal((await q.inspect(scope,'worker',a.id)).state,'pending');assert.equal((await q.inspect(scope,'worker',b.id)).state,'uncertain');assert.equal((await p.cycle()).recovered,0);p.stop();
});
test('41.2 • lost insert halts this worker, explicit new instance reconciles without duplication',async()=>{
  const f=fixture(),row=f.add();f.setFault('afterInsert');const p=processor(f);await assert.rejects(p.cycle(),/lost insert/);assert.equal(p.stopped,true);assert.equal(row.printOutbox.length,1);await assert.rejects(p.cycle(),/encerrado/);
  const q=processor(f);await q.cycle();assert.equal(f.docs[queueCollection].size,2);assert.equal(row.printOutbox.length,0);q.stop();
});
test('41.2 • production, unauthorized actions and invalid worker configuration fail closed',async()=>{
  const f=fixture();f.add();assert.throws(()=>processor(f,{...scope,unit:'real'}),/recusado/);assert.throws(()=>processor(f,{...scope,company:'beta'}),/recusado/);assert.throws(()=>createQueueProcessor({scope,worker:'bad worker',queue:f.make()}),/recusado/);assert.throws(()=>createQueueProcessor({scope,worker:'worker',queue:f.make(),intervalMs:1}),/recusado/);
  f.deny('reconcile');const p=processor(f);await assert.rejects(p.cycle(),status(403));assert.ok(p.stopped);assert.equal(f.docs[queueCollection].size,0);
});
test('41.2 • stop during recovery prevents next phase, cannot restart',async()=>{
  let release,called=0;const barrier=new Promise(r=>{release=r;});const p=createQueueProcessor({scope,worker:'worker',queue:{recover:async()=>{await barrier;return 1;},reconcile:async()=>{called++;return {events:1,jobs:2};}}});
  const cycle=p.cycle();await Promise.resolve();p.stop();release();assert.deepEqual(await cycle,{recovered:1,events:0,jobs:0,dispatch:'blocked'});assert.equal(called,0);await assert.rejects(p.run(),/indisponível/);
});
test('41.2 • continuous loop is serial and stops without transport capability',async()=>{
  let recovered=0,reconciled=0;const p=createQueueProcessor({scope,worker:'worker',intervalMs:250,queue:{recover:async()=>++recovered,reconcile:async()=>({events:++reconciled,jobs:0})}});let ticks=0;
  const running=p.run({onCycle:r=>{assert.equal(r.dispatch,'blocked');if(++ticks===2)p.stop();}});await assert.rejects(p.run(),/indisponível/);await running;assert.equal(ticks,2);assert.equal(recovered,2);assert.equal(reconciled,2);assert.ok(p.stopped);
});
test('41.2 • stopping during interval aborts wait without a second cycle',async()=>{
  let ticks=0;const p=createQueueProcessor({scope,worker:'worker',intervalMs:60000,queue:{recover:async()=>0,reconcile:async()=>({events:0,jobs:0})}});let signal;const first=new Promise(r=>{signal=r;});
  const running=p.run({onCycle:()=>{ticks++;signal();}});await first;await new Promise(r=>setImmediate(r));p.stop();await running;assert.equal(ticks,1);
});

// EN: Real queue service + Mongo contract double; no physical output. PT: Servico de fila real + duble Mongo; sem papel.
async function nativeFixture({probe=async()=>true,send=async()=>({state:'accepted',jobId:42}),authorize=async()=>true,render,storeOverride}={}){
  const {f,q}=await ready();const calls=[];const station='native-test';
  const d=createNativeDispatcher({scope,station,queue:q,store:{get:storeOverride??(async id=>structuredClone(f.docs[queueCollection].get(id)))},authorize,now:()=>1000,render:render??(j=>renderQueueOriginal(j,{businessName:'QA ficticio',displayDate:'28/12/2026'})),transport:{probe,send:async x=>{calls.push(x);return send(x);}}});return {f,q,d,calls};
}
test('41 native • two original copies serially; accepted is not paper confirmation',async()=>{const {d,calls}=await nativeFixture();const a=d.cycle(),b=d.cycle();assert.equal(a,b);assert.equal((await a).state,'accepted');const second=await d.cycle();assert.equal(second.via,'customer');assert.equal(second.state,'accepted');assert.deepEqual(await d.cycle(),{state:'idle'});assert.equal(calls.length,2);assert.notEqual(calls[0].id,calls[1].id);assert.ok(calls.every(x=>Buffer.isBuffer(x.bytes)));});
test('41 native • unavailable printer does not reserve',async()=>{const {f,d,calls}=await nativeFixture({probe:async()=>false});assert.deepEqual(await d.cycle(),{state:'unavailable'});assert.equal(calls.length,0);assert.ok([...f.docs[queueCollection].values()].every(j=>j.state==='pending'&&j.attempts===0));});
test('41 native • lost send response becomes uncertain and stops',async()=>{const {f,d,calls}=await nativeFixture({send:async()=>{throw Error('lost reply');}});assert.equal((await d.cycle()).state,'uncertain');assert.equal(d.stopped,true);await assert.rejects(d.cycle());assert.equal(calls.length,1);assert.equal([...f.docs[queueCollection].values()].filter(j=>j.state==='uncertain').length,1);});
test('41 native • invalid acceptance never becomes accepted',async()=>{const {d,calls}=await nativeFixture({send:async()=>({state:'accepted',jobId:0})});assert.equal((await d.cycle()).state,'uncertain');assert.equal(calls.length,1);});
test('41 native • lost settlement after commit stops without resend',async()=>{let fixture;fixture=await nativeFixture({send:async()=>{fixture.f.setFault('afterTransition');return {state:'accepted',jobId:42};}});await assert.rejects(fixture.d.cycle());assert.ok(fixture.d.stopped);assert.equal(fixture.calls.length,1);assert.equal([...fixture.f.docs[queueCollection].values()].filter(j=>j.state==='accepted').length,1);});
test('41 native • revocation before dispatch sends nothing',async()=>{let checks=0;const {d,calls}=await nativeFixture({authorize:async()=>++checks<5});assert.equal((await d.cycle()).state,'uncertain');assert.equal(calls.length,0);assert.ok(d.stopped);});
test('41 native • changed durable payload is blocked',async()=>{const {d,calls}=await nativeFixture({storeOverride:async()=>null});assert.equal((await d.cycle()).state,'uncertain');assert.equal(calls.length,0);});
test('41 native • invalid render is blocked and does not replay',async()=>{const {d,calls}=await nativeFixture({render:()=>Buffer.from('invalid')});assert.equal((await d.cycle()).state,'uncertain');assert.equal(calls.length,0);await assert.rejects(d.cycle());});
test('41 native • non-laboratory scope denied',()=>{assert.throws(()=>createNativeDispatcher({scope:{company:'alpha',unit:'real',labUnit:'real'}}));});

test('41 native • receipt projection multiplies per-unit extras without mutating snapshot',async()=>{const {q}=await ready();const r=await q.reserve(scope,'pc');await q.start(scope,'pc',r.id,r.token);const c=await q.reserve(scope,'pc');const job=await q.start(scope,'pc',c.id,c.token),before=structuredClone(job);assert.equal(job.payload.snapshot.lines[0].extras[0].qty,1);const actual=renderQueueOriginal(job,{businessName:'QA ficticio',displayDate:'28/12/2026'});const expected=structuredClone(job.payload.snapshot);expected.lines[0].extras[0].qty=2;assert.deepEqual(actual,renderReceipt({...expected,businessName:'QA ficticio',number:1,displayDate:'28/12/2026'},{via:'customer'}));assert.deepEqual(job,before);assert.throws(()=>renderQueueOriginal({...job,event:'change'},{businessName:'QA ficticio',displayDate:'28/12/2026'}));});
