/* ERP COMPANY — FOODMANAGER
 * @file tests/agentDispatch.test.js
 * @module Printing QA
 * @layer Test
 * @description EN: Real loopback dispatch and queue contract double / PT: Despacho loopback real e dublê de fila
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Synthetic tests; no hardware or MongoDB
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | TEST | Continuous simulation / Simulação contínua
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | TEST | Physical mode gates / Bloqueios do modo físico
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Dispatch and ambiguity / Despacho e incerteza
 */
import test from 'node:test';import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
import {createAgentDispatch,createAgentDispatchController,physicalProof,verifyPhysicalProof,physicalMode,integratedMode} from '../src/printing/agentDispatch.js';
import {createWindowsSpooler} from '../src/printing/windowsSpooler.js';
import {startIntegratedAgentLab} from '../integration/agentIntegratedLab.js';
import {boundedPhysicalTransport,physicalConfirmation} from '../integration/nativePrintingLab.js';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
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
  const factory=({identity,expires,physicalJobs})=>createAgentDispatchController({identity,expires,now,store,queue:createPrintQueue({storeFor:()=>store,now,authorize:async(...args)=>!revoked&&await identity.authorize(...args)}),render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:'28/12/2026 18:00'}),reconcile:async()=>{},physicalJobs});
  const transport={probe:async()=>true,send:async()=>({state:'accepted',jobId:++sends})};
  const recover=()=>createPrintQueue({storeFor:()=>store,now,authorize:async()=>true}).recover(scope,'qa-worker');
  return {rows,store,now,factory,transport,recover,get sends(){return sends;},advance:n=>{clock+=n;},revoke:()=>{revoked=true;},loseSettlement:()=>{failSettlement=true;}};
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

// EN: Real HTTP plus native child-process double; no invocation of PowerShell or printer.
// PT: HTTP real e dublê do processo filho nativo; sem executar PowerShell ou impressora.
async function physicalBoot(t,f,{key=randomBytes(32).toString('base64url'),jobs=f.rows.map(j=>({id:j._id,via:j.via}))}={}){
  const api=await startAgentStatusServer({scope,now:f.now,inspect:async()=>f.rows,physicalKey:key,dispatchFactory:x=>f.factory({...x,physicalJobs:jobs})});t.after(()=>api.close());
  const client=createAgentStatusClient(api.origin,{allowPhysical:true});await client.activate(api.activation);
  const agent=createAgentDispatch({client,transport:f.transport,physicalKey:key,now:f.now});return {api,client,agent,key};
}
function fakeNative(f,{failSend=false,ready=true}={}){
  const calls=[];let jobId=100;
  const spawnProcess=(exe,args,opts)=>{const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>true;const mode=args[args.indexOf('-Mode')+1],call={mode,exe,args,opts,parts:[]};calls.push(call);child.stdin.on('data',c=>call.parts.push(c));child.stdin.on('end',()=>{if(mode==='Probe'&&!ready||mode==='Send'&&failSend){child.emit('close',1);return;}child.stdout.write(mode==='Probe'?'FM41_READY':`FM41_ACCEPTED ${++jobId}`);child.emit('close',0);});return child;};
  const transport=boundedPhysicalTransport(createWindowsSpooler({platform:'win32',systemRoot:'C:\\Windows',spawnProcess,enableDispatch:true,now:f.now}),{platform:'win32',confirmation:physicalConfirmation,budget:2});return {calls,transport};
}
test('41.5.4 • authenticated physical HTTP and native process double; two distinct receipts and bounded sends',async t=>{
  const f=fixture(),{client,key}=await physicalBoot(t,f),{calls,transport}=fakeNative(f);const a=createAgentDispatch({client,transport,physicalKey:key,now:f.now});
  const initial=await client.status();assert.equal(initial.mode,physicalMode);assert.ok(verifyPhysicalProof(key,'status',initial,initial));
  const first=await a.cycle(),second=await a.cycle();assert.deepEqual([first.via,second.via],['kitchen','customer']);assert.deepEqual([first.nativeJobId,second.nativeJobId],[101,102]);assert.deepEqual(states(f),['accepted','accepted']);
  assert.deepEqual(calls.map(c=>c.mode),['Probe','Send','Probe','Send']);assert.ok(calls.filter(c=>c.mode==='Probe').every(c=>c.parts.length===0));assert.ok(calls.filter(c=>c.mode==='Send').every(c=>Buffer.concat(c.parts)[0]===27&&c.opts.shell===false));assert.equal(transport.attempts,2);assert.equal(transport.accepted,2);
  const final=await client.status();assert.ok(verifyPhysicalProof(key,'status',final,final));await assert.rejects(a.cycle());await assert.rejects(client.next());assert.equal(calls.length,4);
});
test('41.5.4 • physical server requires separate valid key and dispatch factory',async()=>{
  await assert.rejects(startAgentStatusServer({scope,inspect:async()=>[],physicalKey:'bad',dispatchFactory:()=>({})}));await assert.rejects(startAgentStatusServer({scope,inspect:async()=>[],physicalKey:randomBytes(32).toString('base64url')}));
});
test('41.5.4 • read or simulation client cannot consume physical mode',async t=>{
  const f=fixture(),{client}=await physicalBoot(t,f);const a=createAgentDispatch({client,transport:f.transport,now:f.now});await assert.rejects(a.cycle());assert.equal(f.sends,0);assert.deepEqual(states(f),['pending','pending']);
  const g=fixture(),key=randomBytes(32).toString('base64url'),api=await startAgentStatusServer({scope,inspect:async()=>g.rows,physicalKey:key,dispatchFactory:x=>g.factory({...x,physicalJobs:g.rows.map(j=>({id:j._id,via:j.via}))})});t.after(()=>api.close());const ordinary=createAgentStatusClient(api.origin);await ordinary.activate(api.activation);await assert.rejects(ordinary.status());await assert.rejects(ordinary.next());
});
test('41.5.4 • wrong physical key or simulated endpoint fails before probe or reservation',async t=>{
  const f=fixture(),{client}=await physicalBoot(t,f);let probes=0;const a=createAgentDispatch({client,transport:{...f.transport,probe:async()=>{probes++;return true;}},physicalKey:randomBytes(32).toString('base64url'),now:f.now});await assert.rejects(a.cycle());assert.equal(probes,0);assert.deepEqual(states(f),['pending','pending']);
  const g=fixture(),b=await boot(t,g);await assert.rejects(createAgentDispatch({client:b.client,transport:g.transport,physicalKey:randomBytes(32).toString('base64url'),now:g.now}).cycle());assert.equal(g.sends,0);
});
test('41.5.4 • altered bytes with recomputed unkeyed hash still denied',async t=>{
  const f=fixture(),{client,key}=await physicalBoot(t,f);const a=createAgentDispatch({client:{...client,next:async()=>{const j=await client.next(),bytes=Buffer.from([27,64,65,29,86,1]);return {...j,bytes:bytes.toString('base64'),hash:createHash('sha256').update(bytes).digest('hex')};}},transport:f.transport,physicalKey:key,now:f.now});await assert.rejects(a.cycle());assert.equal(f.sends,0);assert.ok(a.stopped);f.advance(31000);assert.equal(await f.recover(),1);assert.deepEqual(states(f),['uncertain','pending']);
});
test('41.5.4 • proof binds session and ticket; replay from another session denied',async t=>{
  const f=fixture(),g=fixture(),a=await physicalBoot(t,f),b=await physicalBoot(t,g,{key:a.key});await a.client.status();const j=await a.client.next(),status=await b.client.status();assert.equal(verifyPhysicalProof(a.key,'next',status,j),false);
  const dispatch=createAgentDispatch({client:{...b.client,next:async()=>j},transport:g.transport,physicalKey:b.key,now:g.now});await assert.rejects(dispatch.cycle());assert.equal(g.sends,0);assert.deepEqual(states(g),['pending','pending']);
});
test('41.5.4 • wrong authorized job is blocked before start or bytes',async t=>{
  const f=fixture(),jobs=f.rows.map(j=>({id:j._id,via:j.via}));jobs[0].id='not-this-job';const {agent}=await physicalBoot(t,f,{jobs});await assert.rejects(agent.cycle());assert.equal(f.sends,0);assert.deepEqual(states(f),['reserved','pending']);
});
test('41.5.4 • even signed wrong via denied before transport',async t=>{
  const f=fixture(),{client,key}=await physicalBoot(t,f),status=await client.status();const a=createAgentDispatch({client:{...client,next:async()=>{const j={...await client.next(),via:'customer'};return {...j,proof:physicalProof(key,'next',status,j)};}},transport:f.transport,physicalKey:key,now:f.now});await assert.rejects(a.cycle());assert.equal(f.sends,0);
});
test('41.5.4 • physical printer unavailable never reserves',async t=>{
  const f=fixture(),{client,key}=await physicalBoot(t,f),{calls,transport}=fakeNative(f,{ready:false});const a=createAgentDispatch({client,transport,physicalKey:key,now:f.now});assert.equal((await a.cycle()).state,'unavailable');assert.equal(transport.attempts,0);assert.deepEqual(calls.map(c=>c.mode),['Probe']);assert.deepEqual(states(f),['pending','pending']);
});
test('41.5.4 • uncertain native receipt stops before second copy',async t=>{
  const f=fixture(),{client,key}=await physicalBoot(t,f),{calls,transport}=fakeNative(f,{failSend:true});const a=createAgentDispatch({client,transport,physicalKey:key,now:f.now});assert.equal((await a.cycle()).state,'uncertain');await assert.rejects(a.cycle());assert.deepEqual(calls.map(c=>c.mode),['Probe','Send']);assert.deepEqual(states(f),['uncertain','pending']);
});
test('41.5.4 • tampered settlement stops without second send after first accepted',async t=>{
  const f=fixture(),{client,key}=await physicalBoot(t,f);const a=createAgentDispatch({client:{...client,settle:async(...args)=>({...await client.settle(...args),proof:'0'.repeat(64)})},transport:f.transport,physicalKey:key,now:f.now});await assert.rejects(a.cycle());await assert.rejects(a.cycle());assert.equal(f.sends,1);assert.deepEqual(states(f),['accepted','pending']);
});
test('41.5.4 • physical wrapper requires explicit confirmation and refuses third attempt',async()=>{
  let sends=0;const native={probe:async()=>true,send:async()=>({state:'accepted',jobId:++sends})};assert.throws(()=>boundedPhysicalTransport(native,{platform:'win32',budget:2}));assert.throws(()=>boundedPhysicalTransport(native,{platform:'linux',confirmation:physicalConfirmation,budget:2}));assert.throws(()=>boundedPhysicalTransport(native,{platform:'win32',confirmation:physicalConfirmation,budget:7}));const t=boundedPhysicalTransport(native,{platform:'win32',confirmation:physicalConfirmation,budget:2});await t.send({id:'a'});await t.send({id:'b'});assert.equal(await t.probe(),false);await assert.rejects(t.send({id:'c'}));assert.equal(sends,2);
});

async function integratedBoot(t,f){
  const api=await startAgentStatusServer({scope,now:f.now,inspect:async()=>f.rows,dispatchFactory:f.factory,integrated:true});t.after(()=>api.close());
  const client=createAgentStatusClient(api.origin,{allowIntegrated:true});await client.activate(api.activation);
  return {api,client,agent:createAgentDispatch({client,transport:f.transport,now:f.now,integrated:true})};
}
test('41.5.5 • idle polling remains live and consumes later jobs serially',async t=>{
  const f=fixture(),jobs=f.rows.splice(0),{agent}=await integratedBoot(t,f),seen=[];
  await agent.run({intervalMs:250,onCycle:r=>{seen.push(r.state);if(seen.length===1)f.rows.push(...jobs);if(seen.length===4)agent.stop();}});
  assert.deepEqual(seen,['idle','accepted','accepted','idle']);assert.equal(f.sends,2);assert.ok(agent.stopped);
});
test('41.5.5 • probe unavailable then recovery does not consume early',async t=>{
  const f=fixture(),{client}=await integratedBoot(t,f);let ready=false;const agent=createAgentDispatch({client,now:f.now,integrated:true,transport:{...f.transport,probe:async()=>ready}});
  const seen=[];await agent.run({intervalMs:250,onCycle:r=>{seen.push(r.state);if(!ready){assert.deepEqual(states(f),['pending','pending']);ready=true;}if(seen.length===3)agent.stop();}});
  assert.deepEqual(seen,['unavailable','accepted','accepted']);assert.equal(f.sends,2);
});
test('41.5.5 • stop wakes idle wait, concurrent cycle/run denied',async t=>{
  const f=fixture();f.rows.splice(0);const {agent}=await integratedBoot(t,f);let entered;const ready=new Promise(r=>{entered=r;});
  const task=agent.run({intervalMs:60000,onCycle:()=>entered()});await ready;
  assert.throws(()=>agent.cycle());await assert.rejects(agent.run());agent.stop();await task;assert.equal(f.sends,0);
});
test('41.5.5 • integrated mode is explicit; physical or ordinary agent cannot consume',async t=>{
  const f=fixture(),{api,client}=await integratedBoot(t,f);assert.equal((await client.status()).mode,integratedMode);
  const ordinary=createAgentDispatch({client,transport:f.transport,now:f.now});await assert.rejects(ordinary.cycle());
  assert.throws(()=>createAgentDispatch({client,transport:f.transport,integrated:true,physicalKey:randomBytes(32).toString('base64url')}));
  await assert.rejects(startAgentStatusServer({scope,inspect:async()=>[],integrated:true,physicalKey:randomBytes(32).toString('base64url'),dispatchFactory:f.factory}));
  assert.deepEqual(states(f),['pending','pending']);assert.equal(f.sends,0);void api;
});
test('41.5.5 • uncertain result blocks subsequent integrated session and run',async t=>{
  const f=fixture(),{client}=await integratedBoot(t,f);const agent=createAgentDispatch({client,now:f.now,integrated:true,transport:{...f.transport,send:async()=>{throw Error('unknown');}}});
  let count=0;await agent.run({intervalMs:250,onCycle:r=>{assert.equal(r.state,'uncertain');count++;}});assert.equal(count,1);assert.deepEqual(states(f),['uncertain','pending']);
  const b=await integratedBoot(t,f);await assert.rejects(b.agent.run({intervalMs:250}));assert.equal(f.sends,0);
});
test('41.5.5 • explicit new session after channel close cannot replay accepted job',async t=>{
  const f=fixture(),a=await integratedBoot(t,f);assert.equal((await a.agent.cycle()).via,'kitchen');await a.api.close();await assert.rejects(a.agent.cycle());
  const b=await integratedBoot(t,f);assert.equal((await b.agent.cycle()).via,'customer');assert.equal((await b.agent.cycle()).state,'idle');assert.equal(f.sends,2);
});
test('41.5.5 • lab reconciliation survives disconnected agent; rotation revokes old session',async()=>{
  const f=fixture(),jobs=f.rows.splice(0);let reconciliations=0;
  const h={printScope:scope,printHarness:()=>({recover:async()=>0,reconcile:async()=>{reconciliations++;if(reconciliations===2)f.rows.push(...jobs);return {events:0,jobs:0};}}),printStore:()=>f.store,agentQueue:identity=>createPrintQueue({storeFor:()=>f.store,authorize:(...a)=>identity.authorize(...a)}),inspectPrintJobs:async()=>f.rows};
  const lab=await startIntegratedAgentLab(h,{intervalMs:250});
  try{
    const first=createAgentStatusClient(lab.connection.origin,{allowIntegrated:true});await first.activate(lab.connection.activation);
    const until=Date.now()+3000;while(f.rows.length===0&&Date.now()<until)await new Promise(r=>setTimeout(r,50));
    assert.equal((await first.status()).counts.pending,2);
    const a=createAgentDispatch({client:first,transport:f.transport,integrated:true});assert.equal((await a.cycle()).via,'kitchen');
    const next=await lab.rotate();await assert.rejects(first.status());const second=createAgentStatusClient(next.origin,{allowIntegrated:true});await second.activate(next.activation);
    const b=createAgentDispatch({client:second,transport:f.transport,integrated:true});assert.equal((await b.cycle()).via,'customer');assert.equal((await b.cycle()).state,'idle');assert.equal(f.sends,2);
    assert.deepEqual(await lab.summary(),{'original:kitchen:accepted':1,'original:customer:accepted':1});
    await lab.close();await assert.rejects(second.status());
  }finally{await lab.close();}
});
test('41.5.5 • rotated lab cannot dispatch while a previous lease is unresolved',async()=>{
  const f=fixture();const h={printScope:scope,printHarness:()=>({recover:async()=>0,reconcile:async()=>({events:0,jobs:0})}),printStore:()=>f.store,agentQueue:identity=>createPrintQueue({storeFor:()=>f.store,authorize:(...a)=>identity.authorize(...a)}),inspectPrintJobs:async()=>f.rows};
  const lab=await startIntegratedAgentLab(h,{intervalMs:250});try{
    const first=createAgentStatusClient(lab.connection.origin,{allowIntegrated:true});await first.activate(lab.connection.activation);await first.status();await first.next();assert.deepEqual(states(f),['sending','pending']);
    const next=await lab.rotate();const second=createAgentStatusClient(next.origin,{allowIntegrated:true});await second.activate(next.activation);
    const b=createAgentDispatch({client:second,transport:f.transport,integrated:true});await assert.rejects(b.cycle());assert.equal(f.sends,0);assert.deepEqual(states(f),['sending','pending']);
  }finally{await lab.close();}
});
