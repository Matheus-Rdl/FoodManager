/* ERP COMPANY — FOODMANAGER
 * @file tests/agentDispatch.test.js
 * @module Printing QA
 * @layer Test
 * @description EN: Real loopback dispatch and queue contract double / PT: Despacho loopback real e dublê de fila
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic tests; no hardware or MongoDB
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Dispatch and ambiguity / Despacho e incerteza
 */
import test from 'node:test';import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
import {createAgentDispatch,createAgentDispatchController} from '../src/printing/agentDispatch.js';
import {createPrintQueue} from '../src/printing/queueService.js';
import {capturePrintEvent,makePrintJobs} from '../src/printing/queueModel.js';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),labUnit:'lab_'+'a'.repeat(24)};
const clone=structuredClone;
function fixture(){
  let clock=Date.now(),sends=0,revoked=false,failSettlement=false;const now=()=>clock;
  const row={...scope,id:randomUUID(),number:27,date:'2026-12-28',shift:'qa',mode:'takeaway',customerName:'QA',note:'',totalCents:1200,lines:[{id:'qa',productId:'qa',code:'001',name:'Pastel',productKind:'prepared',qty:1,baseCents:1200,extras:[],lineCents:1200}]};
  const rows=makePrintJobs(row,capturePrintEvent(row,{event:'original',revision:0,at:now(),actor:'qa'}));
  const store={get:async id=>clone(rows.find(r=>r._id===id)??null),async reserve(station,token,at,leaseUntil,guard){await guard();const r=rows.find(r=>r.state==='pending');if(!r)return null;Object.assign(r,{state:'reserved',station,token,leaseUntil,attempts:r.attempts+1});return clone(r);},async transition(id,filter,set,event,guard){await guard();const r=rows.find(r=>r._id===id&&Object.entries(filter).every(([k,v])=>typeof v==='object'&&v!==null&&'$gt'in v?r[k]>v.$gt:r[k]===v));if(!r)return null;Object.assign(r,set);r.history.push(event);if(failSettlement&&event.state==='accepted')throw Error('Lost settlement response');return clone(r);},async expired(state,at){return clone(rows.filter(r=>r.state===state&&r.leaseUntil<=at));}};
  const factory=({identity,expires})=>createAgentDispatchController({identity,expires,now,store,queue:createPrintQueue({storeFor:()=>store,now,authorize:async(...args)=>!revoked&&await identity.authorize(...args)}),render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:'28/12/2026 18:00'}),reconcile:async()=>{}});
  const transport={probe:async()=>true,send:async()=>({state:'accepted',jobId:++sends})};
  const recover=()=>createPrintQueue({storeFor:()=>store,now,authorize:async()=>true}).recover(scope,'qa-worker');
  return {rows,now,factory,transport,recover,get sends(){return sends;},advance:n=>{clock+=n;},revoke:()=>{revoked=true;},loseSettlement:()=>{failSettlement=true;}};
}
async function boot(t,f,opts={}){const api=await startAgentStatusServer({scope,now:f.now,inspect:async()=>f.rows,dispatchFactory:f.factory,...opts});t.after(()=>api.close());const client=createAgentStatusClient(api.origin);await client.activate(api.activation);await client.status();return {api,client,agent:createAgentDispatch({client,transport:f.transport,now:f.now})};}
const states=f=>f.rows.map(r=>r.state);
test('41.5.3 • real HTTP and queue service: both original copies, then idle, no raw lease in response',async t=>{const f=fixture(),{agent}=await boot(t,f);assert.equal((await agent.cycle()).via,'kitchen');assert.equal((await agent.cycle()).via,'customer');assert.deepEqual(await agent.cycle(),{state:'idle'});assert.deepEqual(states(f),['accepted','accepted']);assert.equal(f.sends,2);});
test('41.5.3 • dispatch default off, client refuses next',async t=>{const f=fixture(),{client}=await boot(t,f,{dispatchFactory:undefined});assert.equal((await client.status()).dispatchEnabled,false);await assert.rejects(client.next());assert.deepEqual(states(f),['pending','pending']);});
test('41.5.3 • unauthenticated and browser dispatch denied',async t=>{const f=fixture(),{api}=await boot(t,f);for(const headers of [{'Content-Type':'application/json'},{'Content-Type':'application/json',Origin:'http://example.test'}])assert.equal((await fetch(api.origin+'/v1/dispatch/next',{method:'POST',headers,body:'{}'})).status,403);assert.deepEqual(states(f),['pending','pending']);});
test('41.5.3 • ticket one use, wrong ticket denied, no second outstanding task',async t=>{const f=fixture(),{client}=await boot(t,f);const job=await client.next();assert.equal(job.state,'ready');assert.ok(!('token'in job)&&!('payload'in job));await assert.rejects(client.next());await assert.rejects(client.settle('x'.repeat(43),'accepted'));assert.equal((await client.settle(job.ticket,'accepted')).state,'accepted');await assert.rejects(client.settle(job.ticket,'accepted'));assert.deepEqual(states(f),['accepted','pending']);});
test('41.5.3 • concurrent requests reserve only one task',async t=>{const f=fixture(),{client}=await boot(t,f);const a=await Promise.allSettled([client.next(),client.next()]);assert.equal(a.filter(x=>x.status==='fulfilled').length,1);assert.deepEqual(states(f),['sending','pending']);});
test('41.5.3 • concurrent server identities cannot reserve the same task',async t=>{const f=fixture(),a=await boot(t,f),b=await boot(t,f);const jobs=await Promise.all([a.client.next(),b.client.next()]);assert.notEqual(jobs[0].id,jobs[1].id);assert.deepEqual(states(f),['sending','sending']);});
test('41.5.3 • probe unavailable does not reserve',async t=>{const f=fixture(),{client}=await boot(t,f);const a=createAgentDispatch({client,now:f.now,transport:{...f.transport,probe:async()=>false}});assert.equal((await a.cycle()).state,'unavailable');assert.deepEqual(states(f),['pending','pending']);});
test('41.5.3 • lost prepare response, recovery to uncertain, never resend',async t=>{const f=fixture(),{client}=await boot(t,f);const a=createAgentDispatch({client:{...client,next:async()=>{await client.next();throw Error('lost');}},transport:f.transport,now:f.now});await assert.rejects(a.cycle());assert.ok(a.stopped);assert.equal(f.sends,0);f.advance(31000);assert.equal(await f.recover(),1);assert.deepEqual(states(f),['uncertain','pending']);const b=await boot(t,f);assert.equal((await b.agent.cycle()).via,'customer');assert.equal(f.sends,1);});
test('41.5.3 • failed transport settles uncertain and stops',async t=>{const f=fixture(),{client}=await boot(t,f);const a=createAgentDispatch({client,now:f.now,transport:{...f.transport,send:async()=>{throw Error('lost');}}});assert.equal((await a.cycle()).state,'uncertain');assert.ok(a.stopped);await assert.rejects(a.cycle());assert.deepEqual(states(f),['uncertain','pending']);});
test('41.5.3 • lost settlement response after durable acceptance stops without retransmission',async t=>{const f=fixture(),{agent}=await boot(t,f);f.loseSettlement();await assert.rejects(agent.cycle());assert.ok(agent.stopped);await assert.rejects(agent.cycle());assert.equal(f.sends,1);assert.deepEqual(states(f),['accepted','pending']);});
test('41.5.3 • tampered bytes rejected before transport',async t=>{const f=fixture(),{client}=await boot(t,f);const a=createAgentDispatch({client:{...client,next:async()=>({...await client.next(),hash:'0'.repeat(64)})},transport:f.transport,now:f.now});await assert.rejects(a.cycle());assert.equal(f.sends,0);assert.ok(a.stopped);});
test('41.5.3 • late receipt becomes uncertain',async t=>{const f=fixture(),{client}=await boot(t,f);const a=createAgentDispatch({client,now:f.now,transport:{...f.transport,send:async()=>{f.advance(13000);return {state:'accepted',jobId:1};}}});assert.equal((await a.cycle()).state,'uncertain');assert.deepEqual(states(f),['uncertain','pending']);});
test('41.5.3 • expired or revoked queue grant prevents dispatch',async t=>{const f=fixture(),{agent}=await boot(t,f);f.revoke();await assert.rejects(agent.cycle());assert.equal(f.sends,0);assert.deepEqual(states(f),['pending','pending']);const g=fixture(),b=await boot(t,g,{lifetime:1000});g.advance(1000);await assert.rejects(b.agent.cycle());assert.equal(g.sends,0);});
test('41.5.3 • mismatched durable scope or hash cannot release bytes',async t=>{const f=fixture(),{agent}=await boot(t,f);f.rows[0].hash='bad';await assert.rejects(agent.cycle());assert.equal(f.sends,0);assert.deepEqual(states(f),['sending','pending']);});
test('41.5.3 • client rejects repeated task even with fresh ticket',async t=>{const f=fixture(),{client}=await boot(t,f);let first;const a=createAgentDispatch({client:{...client,next:async()=>first??=await client.next()},transport:f.transport,now:f.now});assert.equal((await a.cycle()).state,'accepted');await assert.rejects(a.cycle());assert.equal(f.sends,1);});
