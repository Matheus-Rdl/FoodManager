/* ERP COMPANY — FOODMANAGER
 * @file tests/agentStatus.test.js
 * @module Printing QA
 * @layer Tests
 * @description EN: Loopback agent authentication and data boundaries / PT: Autenticação e limites de dados do agente local
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Synthetic HTTP tests; no hardware or MongoDB
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Local agent boundary / Limite do agente local
 */
import test from 'node:test';import assert from 'node:assert/strict';
import {startAgentStatusServer} from '../src/printing/agentStatusServer.js';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),labUnit:'lab_'+'a'.repeat(24)};
const boot=async(t,options={})=>{const api=await startAgentStatusServer({scope,inspect:async()=>[{state:'pending',payload:'secret'},{state:'accepted',token:'secret'},{state:'uncertain'}],...options});t.after(()=>api.close());return api;};
const activate=(api,code)=>fetch(api.origin+'/v1/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code})});
test('41.5 • separate real HTTP loopback client; counts only; no payload or dispatch',async t=>{const api=await boot(t),client=createAgentStatusClient(api.origin);await client.activate(api.activation);const status=await client.status();assert.equal(status.counts.pending,1);assert.equal(status.counts.accepted,1);assert.equal(status.counts.uncertain,1);assert.equal(status.dispatchEnabled,false);assert.ok(!JSON.stringify(status).includes('secret'));assert.equal(api.activation,null);});
test('41.5 • invalid scope and non-loopback addresses rejected',async()=>{await assert.rejects(startAgentStatusServer({scope:{...scope,company:'beta'},inspect:async()=>[]}));for(const url of ['https://127.0.0.1:12','http://localhost:80','http://192.168.1.1:80','http://127.0.0.1:65536','http://127.0.0.1:80/path','http://127.0.0.1:80@evil.test'])assert.throws(()=>createAgentStatusClient(url));});
test('41.5 • unauthenticated and incorrect activation rejected',async t=>{const api=await boot(t);assert.equal((await fetch(api.origin+'/v1/status')).status,403);assert.equal((await activate(api,'a'.repeat(32))).status,403);const client=createAgentStatusClient(api.origin);await client.activate(api.activation);assert.equal((await client.status()).company,'alpha');});
test('41.5 • code is one-time even with concurrent requests',async t=>{const api=await boot(t),code=api.activation;const results=await Promise.all([activate(api,code),activate(api,code)]);assert.equal(results.filter(r=>r.status===200).length,1);assert.ok(results.some(r=>[403,409].includes(r.status)));assert.equal((await activate(api,code)).status,403);});
test('41.5 • five failed attempts lock activation',async t=>{const api=await boot(t);for(let i=0;i<5;i++)assert.equal((await activate(api,'z'.repeat(32))).status,403);assert.equal((await activate(api,api.activation)).status,403);});
test('41.5 • browser origin, wrong host and arbitrary routes denied',async t=>{const api=await boot(t),code=api.activation;assert.equal((await fetch(api.origin+'/v1/activate',{method:'POST',headers:{Origin:'https://example.test','Content-Type':'application/json'},body:JSON.stringify({code})})).status,403);assert.equal((await fetch(api.origin+'/v1/status',{headers:{Host:'other.test'}})).status,403);assert.equal((await fetch(api.origin+'/v1/send',{method:'POST'})).status,404);const client=createAgentStatusClient(api.origin);await client.activate(code);});
test('41.5 • expiry and close revoke credentials',async t=>{let clock=1000;const api=await boot(t,{now:()=>clock,lifetime:1000});const client=createAgentStatusClient(api.origin);await client.activate(api.activation);clock=2000;await assert.rejects(client.status());await api.close();await assert.rejects(client.status());});
test('41.5 • expired session during inspection cannot read response',async t=>{let clock=1000,release,entered;const started=new Promise(r=>{entered=r;});const api=await boot(t,{now:()=>clock,lifetime:1000,inspect:async()=>{entered();await new Promise(r=>{release=r;});return [{state:'pending'}];}});const client=createAgentStatusClient(api.origin);await client.activate(api.activation);const p=client.status();await started;clock=2000;release();await assert.rejects(p);});
test('41.5 • invalid or excessive rows and malformed body fail closed',async t=>{const api=await boot(t,{inspect:async()=>Array.from({length:1001},()=>({state:'pending'}))});const response=await fetch(api.origin+'/v1/activate',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:api.activation,other:'x'})});assert.equal(response.status,403);const client=createAgentStatusClient(api.origin);await client.activate(api.activation);await assert.rejects(client.status());});
test('41.5 • client does not follow redirects or forward pairing code',async t=>{const {createServer}=await import('node:http');let requests=0;const server=createServer((req,res)=>{requests++;req.resume();res.writeHead(302,{Location:'/unexpected'});res.end();});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));const client=createAgentStatusClient('http://127.0.0.1:'+server.address().port);await assert.rejects(client.activate('x'.repeat(32)));assert.equal(requests,1);});
test('41.5 • concurrent client calls cannot issue two requests',async t=>{const api=await boot(t),client=createAgentStatusClient(api.origin),code=api.activation;const results=await Promise.allSettled([client.activate(code),client.activate(code)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal((await client.status()).dispatchEnabled,false);});
test('41.5 • status rejects unexpected state without exposing raw rows',async t=>{const api=await boot(t,{inspect:async()=>[{state:'not-a-state',payload:'sensitive'}]});const r=await activate(api,api.activation),{token}=await r.json();const s=await fetch(api.origin+'/v1/status',{headers:{Authorization:'Bearer '+token}});assert.equal(s.status,503);assert.deepEqual(await s.json(),{error:'unavailable'});});
