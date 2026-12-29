/* ERP COMPANY — FOODMANAGER
 * @file tests/agentDispatch.test.js
 * @module Printing QA
 * @layer Test
 * @description EN: Real loopback dispatch and queue contract double / PT: Despacho loopback real e dublê de fila
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.6
 * @status Development
 * @scope Synthetic tests; no hardware or MongoDB
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.6 | Matheus Rodrigues | TEST | Final physical QA / QA físico final
 * @history 2026-12-29 | 0.1.5 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | TEST | Continuous simulation / Simulação contínua
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | TEST | Physical mode gates / Bloqueios do modo físico
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Dispatch and ambiguity / Despacho e incerteza
 */
import test from 'node:test';import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
import {createAgentDispatch,createAgentDispatchController,physicalProof,verifyPhysicalProof,physicalMode,integratedMode,integratedPhysicalMode} from '../src/printing/agentDispatch.js';
import {createWindowsSpooler} from '../src/printing/windowsSpooler.js';
import {startIntegratedAgentLab} from '../integration/agentIntegratedLab.js';
import {boundedPhysicalTransport,physicalConfirmation} from '../integration/nativePrintingLab.js';
import {createRuntime} from '../../print-agent/runtime.mjs';
import {startLocalUi} from '../../print-agent/localServer.mjs';
import {setTimeout as delay} from 'node:timers/promises';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createPrintQueue} from '../src/printing/queueService.js';
import {capturePrintEvent,makePrintJobs,makeManualJob} from '../src/printing/queueModel.js';
import {renderQueueEvent} from '../src/printing/queueReceipt.js';
const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),labUnit:'lab_'+'a'.repeat(24)};
const clone=structuredClone;
function fixture({manualSimulation=false}={}){
  let clock=Date.now(),sends=0,revoked=false,failSettlement=false;const now=()=>clock;
  const row={...scope,id:randomUUID(),number:27,date:'2026-12-28',shift:'qa',mode:'takeaway',customerName:'QA',note:'',totalCents:1200,lines:[{id:'qa',productId:'qa',code:'001',name:'Pastel',productKind:'prepared',qty:1,baseCents:1200,extras:[],lineCents:1200}]};
  const rows=makePrintJobs(row,capturePrintEvent(row,{event:'original',revision:0,at:now(),actor:'qa'}));
  const store={get:async id=>clone(rows.find(r=>r._id===id)??null),async reserve(station,token,at,leaseUntil,guard,manual=false){await guard();const r=rows.find(r=>r.state==='pending'&&(manual||r.event!=='manual'));if(!r)return null;Object.assign(r,{state:'reserved',station,token,leaseUntil,attempts:r.attempts+1});return clone(r);},async transition(id,filter,set,event,guard){await guard();const r=rows.find(r=>r._id===id&&Object.entries(filter).every(([k,v])=>typeof v==='object'&&v!==null&&'$gt'in v?r[k]>v.$gt:typeof v==='object'&&v!==null&&'$ne'in v?r[k]!==v.$ne:r[k]===v));if(!r)return null;Object.assign(r,set);r.history.push(event);if(failSettlement&&event.state==='accepted')throw Error('Lost settlement response');return clone(r);},async expired(state,at){return clone(rows.filter(r=>r.state===state&&r.leaseUntil<=at));}};
  const factory=({identity,expires,physicalJobs,integratedPhysical})=>createAgentDispatchController({identity,expires,now,store,queue:createPrintQueue({manualSimulation,storeFor:()=>store,now,authorize:async(...args)=>!revoked&&await identity.authorize(...args)}),render:j=>renderQueueEvent(j,{businessName:'QA FICTÍCIO',displayDate:'28/12/2026 18:00'}),reconcile:async()=>{},physicalJobs,integratedPhysical,manualSimulation});
  const transport={probe:async()=>true,send:async()=>({state:'accepted',jobId:++sends})};
  const recover=()=>createPrintQueue({storeFor:()=>store,now,authorize:async()=>true}).recover(scope,'qa-worker');
  return {row,rows,store,now,factory,transport,recover,get sends(){return sends;},advance:n=>{clock+=n;},revoke:()=>{revoked=true;},loseSettlement:()=>{failSettlement=true;}};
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

// EN: Physical integration uses real HTTP and queue contract, with injected native transport only.
// PT: Integração física usa HTTP real e contrato de fila, somente com dublê do transporte nativo.
const harness417=f=>({printScope:scope,printHarness:()=>({recover:async()=>0,reconcile:async()=>({events:0,jobs:0})}),printStore:()=>f.store,agentQueue:identity=>createPrintQueue({storeFor:()=>f.store,authorize:(...a)=>identity.authorize(...a)}),inspectPrintJobs:async()=>f.rows});
async function physical417(t,f){const lab=await startIntegratedAgentLab(harness417(f),{intervalMs:250,physical:true});t.after(()=>lab.close());return lab;}
async function wait417(check){for(let n=0;n<120;n++){if(await check())return;await delay(50);}throw Error('Critério 41.5.7.1 não confirmado.');}
const options417=(lab,f,extra={})=>({physicalKey:lab.connection.physicalKey,confirmation:physicalConfirmation,platform:'win32',makeTransport:()=>f.transport,intervalMs:250,...extra});
async function client417(lab){const c=createAgentStatusClient(lab.connection.origin,{allowIntegrated:true,integratedPhysicalKey:lab.connection.physicalKey});await c.activate(lab.connection.activation);return c;}
test('41.5.7.1 • physical runtime requires Windows, explicit confirmation and valid key before transport',()=>{const key=randomBytes(32).toString('base64url');let created=0;const makeTransport=()=>{created++;throw Error('unexpected');};for(const o of [{platform:'linux',physicalKey:key,confirmation:physicalConfirmation},{platform:'win32',physicalKey:key,confirmation:'no'},{platform:'win32',physicalKey:'bad',confirmation:physicalConfirmation}])assert.throws(()=>createRuntime({...o,makeTransport}));assert.equal(created,0);});
test('41.5.7.1 • physical runtime through local UI, real queue and signed HTTP; idle, pause, unavailable and recovery',async t=>{
 const f=fixture(),lab=await physical417(t,f);let ready=false;const receipts=[];const runtime=createRuntime(options417(lab,f,{makeTransport:()=>({...f.transport,probe:async()=>ready}),onPhysicalResult:r=>receipts.push(r)}));const ui=await startLocalUi(runtime);t.after(()=>ui.close());const headers={'X-Agent-UI':new URL(ui.url).hash.slice(1),Origin:ui.origin,'Content-Type':'application/json'};const post=async(path,body={})=>{const r=await fetch(ui.origin+'/api/'+path,{method:'POST',headers,body:JSON.stringify(body)});assert.equal(r.status,200);return r.json();};const s=await post('connect',{origin:lab.connection.origin,code:lab.connection.activation});assert.equal(s.mode,'physical');assert.equal(s.phase,'paused');assert.ok(!JSON.stringify(s).includes(lab.connection.physicalKey));await delay(300);assert.equal(f.sends,0);await post('resume');await wait417(()=>runtime.snapshot().diagnostic==='unavailable');assert.deepEqual(states(f),['pending','pending']);await post('pause');await wait417(()=>runtime.snapshot().phase==='paused');ready=true;assert.equal(f.sends,0);await post('resume');await wait417(()=>runtime.snapshot().counts.accepted===2);assert.equal(f.sends,2);assert.equal(runtime.snapshot().physicalAttempts,2);await delay(400);assert.equal(f.sends,2);assert.deepEqual(receipts.map(r=>r.nativeJobId),[1,2]);assert.deepEqual(receipts.map(r=>r.via),['kitchen','customer']);
});
test('41.5.7.1 • integrated physical only, wrong key and simulation client denied before reservation',async t=>{for(const key of [undefined,randomBytes(32).toString('base64url')]){const f=fixture(),lab=await physical417(t,f);const c=createAgentStatusClient(lab.connection.origin,{allowIntegrated:true,integratedPhysicalKey:key});await c.activate(lab.connection.activation);await assert.rejects(c.status());await assert.rejects(c.monitor());await assert.rejects(c.next());assert.equal(f.sends,0);assert.deepEqual(states(f),['pending','pending']);}});
test('41.5.7.1 • physical runtime refuses simulated server; physical rotation forbidden',async t=>{const f=fixture(),lab=await physical417(t,f);await assert.rejects(lab.rotate());const simulated=await startIntegratedAgentLab(harness417(f));t.after(()=>simulated.close());const r=createRuntime(options417(lab,f));t.after(()=>r.close());await assert.rejects(r.connect(simulated.connection.origin,simulated.connection.activation));assert.equal(f.sends,0);});
test('41.5.7.1 • tampered signed event or bytes denied, no send',async t=>{for(const field of ['event','bytes']){const f=fixture(),lab=await physical417(t,f),c=await client417(lab);const agent=createAgentDispatch({client:{...c,next:async()=>{const job=await c.next();return {...job,[field]:field==='event'?'cancel':Buffer.from([27,64,65,29,86,1]).toString('base64'),...(field==='bytes'?{hash:createHash('sha256').update(Buffer.from([27,64,65,29,86,1])).digest('hex')}:{})};}},transport:f.transport,integrated:true,integratedPhysical:true,physicalKey:lab.connection.physicalKey});await assert.rejects(agent.cycle());assert.equal(f.sends,0);assert.equal(agent.stopped,true);}});
test('41.5.7.1 • physical uncertainty blocks further sends and visible state',async t=>{const f=fixture(),lab=await physical417(t,f);let sends=0;const r=createRuntime(options417(lab,f,{makeTransport:()=>({...f.transport,send:async()=>{sends++;throw Error('lost native receipt');}})}));t.after(()=>r.close());await r.connect(lab.connection.origin,lab.connection.activation);r.resume();await wait417(()=>r.snapshot().phase==='blocked');assert.equal(r.snapshot().counts.uncertain,1);assert.equal(sends,1);assert.throws(()=>r.resume());await delay(300);assert.equal(sends,1);});
test('41.5.7.1 • six physical attempts maximum, original/change/cancel via policy and seventh remains pending',async t=>{const f=fixture();const changed={...f.row,note:'changed'},second={...f.row,id:randomUUID(),number:28},third={...f.row,id:randomUUID(),number:29};f.rows.push(...makePrintJobs(second,capturePrintEvent(second,{event:'original',revision:0,at:Date.now(),actor:'qa'})),...makePrintJobs(changed,capturePrintEvent(changed,{event:'change',revision:1,at:Date.now(),actor:'qa',reason:'QA',previous:f.row})),...makePrintJobs(changed,capturePrintEvent(changed,{event:'cancel',revision:2,at:Date.now(),actor:'qa',reason:'QA',previous:changed})),...makePrintJobs(third,capturePrintEvent(third,{event:'original',revision:0,at:Date.now(),actor:'qa'})));const lab=await physical417(t,f);const results=[];const r=createRuntime(options417(lab,f,{onPhysicalResult:x=>results.push(x)}));t.after(()=>r.close());await r.connect(lab.connection.origin,lab.connection.activation);r.resume();await wait417(()=>r.snapshot().phase==='blocked');assert.equal(r.snapshot().counts.accepted,6);assert.equal(r.snapshot().counts.pending,2);assert.equal(f.sends,6);assert.equal(r.snapshot().physicalAttempts,6);assert.deepEqual(results.map(x=>x.event+':'+x.via),['original:kitchen','original:customer','original:kitchen','original:customer','change:kitchen','cancel:kitchen']);assert.throws(()=>r.resume());await assert.rejects(lab.rotate());await delay(300);assert.equal(f.sends,6);});
test('41.5.7.1 • server hard cap independent of client runtime',async t=>{const f=fixture();for(let n=0;n<3;n++){const o={...f.row,id:randomUUID(),number:40+n};f.rows.push(...makePrintJobs(o,capturePrintEvent(o,{event:'original',revision:0,at:Date.now(),actor:'qa'})));}const lab=await physical417(t,f),c=await client417(lab);await c.status();for(let i=0;i<6;i++){const j=await c.next();assert.equal(j.state,'ready');assert.equal((await c.settle(j.ticket,'accepted')).state,'accepted');}await assert.rejects(c.next());assert.equal(f.rows.filter(r=>r.state==='pending').length,2);assert.equal(f.sends,0);});

test('41.5.7.1 • signed idle and repeated ready response do not emit another copy',async t=>{const f=fixture(),lab=await physical417(t,f),c=await client417(lab);let saved;const a=createAgentDispatch({client:{...c,next:async()=>saved??=await c.next()},transport:f.transport,integrated:true,integratedPhysical:true,physicalKey:lab.connection.physicalKey});assert.equal((await a.cycle()).state,'accepted');await assert.rejects(a.cycle());assert.equal(f.sends,1);const g=fixture();g.rows.splice(0);const l=await physical417(t,g),d=await client417(l),b=createAgentDispatch({client:d,transport:g.transport,integrated:true,integratedPhysical:true,physicalKey:l.connection.physicalKey});assert.deepEqual(await b.cycle(),{state:'idle'});assert.equal(g.sends,0);});
test('41.5.7.1 • monitor signature binds redacted rows and context',async t=>{const f=fixture(),lab=await physical417(t,f);const activation=await fetch(lab.connection.origin+'/v1/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:lab.connection.activation})});const {token}=await activation.json();const m=await (await fetch(lab.connection.origin+'/v1/monitor',{headers:{Authorization:'Bearer '+token}})).json();assert.equal(m.mode,integratedPhysicalMode);assert.equal(verifyPhysicalProof(lab.connection.physicalKey,'monitor',m,m),true);assert.equal(verifyPhysicalProof(lab.connection.physicalKey,'monitor',m,{...m,rows:m.rows.map(x=>({...x,number:x.number+1}))}),false);assert.equal(verifyPhysicalProof(lab.connection.physicalKey,'monitor',{...m,station:'station-'+'f'.repeat(24)},m),false);});

test('42.3 • real authenticated HTTP, manual event accepted only by explicit simulated channel, monitor redacted',async t=>{
  for(const manualSimulation of [false,true]){
    const f=fixture({manualSimulation});for(const row of f.rows)row.state='accepted';
    const request={operationId:randomUUID(),event:'original',eventRevision:0,at:f.now(),actor:'qa',reason:'QA manual'};
    const source=f.rows[0],item={via:'kitchen',kind:'reprint',sourceId:source._id,sourceHash:source.hash};f.rows.push(makeManualJob(f.row,request,item,source));
    const {agent,client}=await integratedBoot(t,f);const result=await agent.cycle();assert.equal(result.state,manualSimulation?'accepted':'idle');assert.equal(f.sends,Number(manualSimulation));assert.equal((await agent.cycle()).state,'idle');const monitor=await client.monitor();assert.equal(monitor.rows.find(r=>r.event==='manual').state,manualSimulation?'accepted':'pending');assert.ok(!JSON.stringify(monitor).includes('QA manual'));assert.ok(!JSON.stringify(monitor).includes(source.hash));
  }
});

test('42.4 • authenticated channel stays stopped after uncertainty; explicit new session resumes only other pending copy',async t=>{
  const f=fixture({manualSimulation:true}),h=harness417(f),lab=await startIntegratedAgentLab(h,{intervalMs:250});t.after(()=>lab.close());
  const first=createAgentStatusClient(lab.connection.origin,{allowIntegrated:true});await first.activate(lab.connection.activation);
  const a=createAgentDispatch({client:first,transport:{...f.transport,send:async()=>{throw Error('synthetic unknown');}},integrated:true});assert.equal((await a.cycle()).state,'uncertain');assert.equal((await first.status()).counts.uncertain,1);
  const target=f.rows[0];target.resolution={operationId:randomUUID(),decision:'found',targetState:'uncertain',actor:'qa',at:f.now()};
  const projected=await first.monitor();assert.equal(projected.counts.resolved,1);assert.equal(projected.counts.uncertain,0);assert.equal(projected.rows.find(r=>r.via==='kitchen').state,'resolved');assert.equal(target.state,'uncertain');assert.ok(!JSON.stringify(projected).includes(target.resolution.operationId));
  await assert.rejects(a.cycle());await assert.rejects(first.next());assert.equal(f.sends,0);
  const next=await lab.rotate();await assert.rejects(first.status());const fresh=createAgentStatusClient(next.origin,{allowIntegrated:true});await fresh.activate(next.activation);const b=createAgentDispatch({client:fresh,transport:f.transport,integrated:true});assert.equal((await b.cycle()).via,'customer');assert.equal((await b.cycle()).state,'idle');assert.equal(f.sends,1);assert.equal((await fresh.status()).counts.resolved,1);
});
test('42.4 • resolution is never a physical status bypass; synthetic injection refused in physical mode',async t=>{
  const f=fixture(),target=f.rows[0];target.state='uncertain';target.resolution={operationId:randomUUID(),decision:'found',targetState:'uncertain',actor:'qa',at:f.now()};const lab=await physical417(t,f);await assert.rejects(lab.injectQaOutcome('failed'));const c=await client417(lab);const status=await c.status();assert.equal(status.counts.uncertain,1);assert.equal(status.counts.resolved,undefined);await assert.rejects(c.next());assert.equal(f.sends,0);
});

test('42.4 • synthetic injection revokes old channel, reserves and settles without render or transport',async t=>{
  const f=fixture({manualSimulation:true}),h=harness417(f);h.printHarness=(now,manualSimulation)=>{const q=createPrintQueue({storeFor:()=>f.store,now,manualSimulation,authorize:async()=>true});return {...q,recover:async()=>0,reconcile:async()=>({events:0,jobs:0})}};
  const lab=await startIntegratedAgentLab(h,{intervalMs:250});t.after(()=>lab.close());const c=createAgentStatusClient(lab.connection.origin,{allowIntegrated:true});await c.activate(lab.connection.activation);
  assert.deepEqual(await lab.injectQaOutcome('uncertain'),{state:'uncertain',via:'kitchen'});await assert.rejects(c.status());assert.equal(f.sends,0);assert.equal(f.rows[0].state,'uncertain');assert.equal(f.rows[1].state,'pending');await assert.rejects(lab.injectQaOutcome('failed'));assert.equal(f.rows[1].attempts,0);
});

// QA42.5 — Authenticated HTTP, no spooler: one server ledger spans key rotation.
// QA42.5 — HTTP autenticado, sem spooler: uma cota do servidor atravessa a rotação de chaves.
async function final425(t,f){
 const h=harness417(f);h.agentQueue=(identity,manualSimulation)=>createPrintQueue({storeFor:()=>f.store,manualSimulation,authorize:(...a)=>identity.authorize(...a)});
 const lab=await startIntegratedAgentLab(h,{intervalMs:250,physical:true,finalPhysical:true});t.after(()=>lab.close());return lab;
}
async function bind425(c){const client=createAgentStatusClient(c.origin,{allowIntegrated:true,integratedPhysicalKey:c.physicalKey});await client.activate(c.activation);return client;}
function manual425(f,source=f.rows[0]){const request={operationId:randomUUID(),event:'original',eventRevision:0,at:f.now(),actor:'qa',reason:'QA manual'};const job=makeManualJob(f.row,request,{via:source.via,kind:'reprint',sourceId:source._id,sourceHash:source.hash},source);f.rows.push(job);return job;}
test('42.5 • physical manual events, uncertain recovery and shared six-release cap across explicit sessions',async t=>{
 const f=fixture(),lab=await final425(t,f);await assert.rejects(lab.injectQaOutcome('uncertain'));const c=await bind425(lab.connection),key=lab.connection.physicalKey;
 const a=createAgentDispatch({client:c,transport:f.transport,integrated:true,integratedPhysical:true,physicalKey:key});assert.equal((await a.cycle()).via,'kitchen');assert.equal((await a.cycle()).via,'customer');assert.equal((await c.status()).physicalAttempts,2);
 const manual=manual425(f);const other=manual425(f,f.rows[1]);const bad=createAgentDispatch({client:c,transport:{...f.transport,send:async()=>{throw Error('native double uncertain');}},integrated:true,integratedPhysical:true,physicalKey:key});assert.equal((await bad.cycle()).state,'uncertain');assert.equal(manual.state,'uncertain');assert.equal((await c.status()).physicalAttempts,3);await assert.rejects(bad.cycle());await assert.rejects(lab.rotate());await assert.rejects(c.status());
 // Resolution recorded by the authorized service in its own tests; use its durable shape here.
 manual.resolution={operationId:randomUUID(),decision:'found',targetState:'uncertain',actor:'qa',at:f.now()};
 const fresh=await lab.rotate();assert.notEqual(fresh.physicalKey,key);const n=await bind425(fresh);const monitor=await n.monitor();assert.equal(monitor.physicalAttempts,3);assert.equal(monitor.counts.resolved,1);assert.equal(monitor.rows.find(x=>x.state==='resolved').event,'manual');
 const b=createAgentDispatch({client:n,transport:f.transport,integrated:true,integratedPhysical:true,physicalKey:fresh.physicalKey});assert.equal((await b.cycle()).id,other._id);manual425(f);manual425(f);const seventh=manual425(f);assert.equal((await b.cycle()).event,'manual');assert.equal((await b.cycle()).event,'manual');assert.equal((await n.status()).physicalAttempts,6);await assert.rejects(b.cycle());await assert.rejects(n.next());await assert.rejects(lab.rotate());assert.equal(seventh.state,'pending');assert.equal(manual.state,'uncertain');assert.equal(f.sends,5);assert.equal((await lab.summary()).released,6);
});
test('42.5 • signed status budget and resolved count reject tampering, no transport',async t=>{
 const f=fixture(),lab=await final425(t,f),c=await bind425(lab.connection);const status=await c.status();assert.equal(verifyPhysicalProof(lab.connection.physicalKey,'status',status,status),true);for(const altered of [{...status,physicalAttempts:1},{...status,counts:{...status.counts,resolved:1}}])assert.equal(verifyPhysicalProof(lab.connection.physicalKey,'status',status,altered),false);
 const m=await c.monitor();assert.equal(m.physicalAttempts,0);assert.equal(m.counts.resolved,0);const a=createAgentDispatch({client:{...c,status:async()=>({...status,physicalAttempts:1})},transport:f.transport,integrated:true,integratedPhysical:true,physicalKey:lab.connection.physicalKey});await assert.rejects(a.cycle());assert.equal(f.sends,0);assert.deepEqual(states(f),['pending','pending']);
});
test('42.5 • outstanding ready ticket blocks new session; after expiry no auto-resend',async t=>{
 const f=fixture(),lab=await final425(t,f),c=await bind425(lab.connection);await c.status();const j=await c.next();assert.equal(j.state,'ready');assert.equal((await c.status()).physicalAttempts,1);await assert.rejects(lab.rotate());await assert.rejects(c.settle(j.ticket,'accepted'));assert.equal(f.rows[0].state,'sending');assert.equal(f.rows[1].state,'pending');assert.equal(f.sends,0);
});
test('42.5 • runtime reconnect starts paused with prior signed budget and never replays resolved attempt',async t=>{
 const f=fixture(),lab=await final425(t,f);const a=createRuntime(options417(lab,f,{makeTransport:()=>({...f.transport,send:async()=>{throw Error('QA double uncertainty');}})}));t.after(()=>a.close());await a.connect(lab.connection.origin,lab.connection.activation);a.resume();await wait417(()=>a.snapshot().phase==='blocked'&&a.snapshot().counts.uncertain===1);assert.equal(a.snapshot().physicalAttempts,1);await a.close();const target=f.rows[0];target.resolution={operationId:randomUUID(),decision:'found',targetState:'uncertain',actor:'qa',at:f.now()};const fresh=await lab.rotate();const b=createRuntime(options417({connection:fresh},f));t.after(()=>b.close());await b.connect(fresh.origin,fresh.activation);assert.equal(b.snapshot().phase,'paused');assert.equal(b.snapshot().physicalAttempts,1);assert.equal(b.snapshot().counts.resolved,1);assert.equal(f.sends,0);b.resume();await wait417(()=>b.snapshot().counts.accepted===1);assert.equal(b.snapshot().physicalAttempts,2);assert.equal(target.state,'uncertain');assert.equal(f.sends,1);await b.close();
});
