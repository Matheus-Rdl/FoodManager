/* ERP COMPANY — FOODMANAGER
 * @file tests/qaLabFixtures.test.js
 * @module QA
 * @layer Tests
 * @description EN: Lab contract checks / PT: Verificações de contrato do laboratório
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-22 | 0.19.2 | Matheus Rodrigues | DOCS | Record existing fixture metadata / Registrar metadados da fixture existente
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { labOrigin, createLabApi, loginLabOwner, seedQaTeam } from '../integration/qaLabFixtures.js';
const origin='http://127.0.0.1:45678';
const owner={username:'owner_lab',password:'fictional-test-only'};
const scope={username:owner.username,company:'alpha',unit:'lab_'+'a'.repeat(24)};
const response=(code,data)=>({status:()=>code,json:async()=>({success:true,data}),dispose:async()=>{}});
test('lab only accepts exact ephemeral loopback origin',()=>{
  assert.equal(labOrigin(origin),origin);
  for(const value of ['https://127.0.0.1:45678','http://localhost:45678','http://example.invalid:45678','http://127.0.0.1','http://127.0.0.1:45678/path','http://user@127.0.0.1:45678'])assert.throws(()=>labOrigin(value));
});
test('API uses one origin, rejects redirects and never forwards query credentials',async()=>{
  const calls=[];const api=createLabApi({fetch:async(url,options)=>{calls.push({url,options});return response(200,{ok:true});}},origin);
  assert.deepEqual(await api.post('/api/v1/auth/login',{username:'fictional',password:'fictional'}),{ok:true});
  assert.equal(calls[0].url,origin+'/api/v1/auth/login');assert.equal(calls[0].options.maxRedirects,0);assert.equal(calls[0].options.headers.Origin,origin);
  for(const p of ['https://example.invalid','/api/v1/../secret','/api/v1/auth/login?password=x'])await assert.rejects(api.get(p));
  assert.equal(calls.length,1);
});
test('activation failure and foreign session fail closed before seeding',async()=>{
  const api={assertAnonymous:async()=>{},post:async()=>({state:'pending'}),get:async()=>{throw new Error('unexpected');}};
  await assert.rejects(loginLabOwner(api,owner,'synthetic'),/Ativação/);
  api.post=async p=>p.endsWith('activate')?{state:'authorized'}:{...scope,company:'other'};
  await assert.rejects(loginLabOwner(api,owner,'synthetic'),/Sessão/);
});
test('owner must be anonymous first, activate, login and verify server session',async()=>{
  const calls=[];const api={assertAnonymous:async()=>calls.push('anonymous'),post:async p=>{calls.push(p);return p.endsWith('activate')?{state:'authorized'}:scope;},get:async p=>{calls.push(p);return scope;}};
  assert.deepEqual(await loginLabOwner(api,owner,'synthetic'),scope);
  assert.deepEqual(calls,['anonymous','/api/v1/auth/devices/activate','/api/v1/auth/login','/api/v1/auth/session']);
});
test('fixture creates five people, two functions, genuine first access and restores owner',async()=>{
  const calls=[],entries=[];let persons=0;let current=scope;
  const api={get:async p=>p.endsWith('catalogs')?{revision:entries.length,entries}:p.endsWith('session')?current:{access:{read:true,link:true,manageAccount:true,history:false}},logout:async()=>{calls.push(['logout']);current=null;},post:async(p,b)=>{
    calls.push([p,b]);
    if(p.endsWith('catalogs')){entries.push({id:'j'+entries.length,name:b.value.name});return {};}
    if(p.endsWith('/people'))return {id:'p'+ ++persons};
    if(p.endsWith('/work'))return {revision:1,lifecycle:{today:'2026-12-21'},value:{jobIds:['j1','j2']},history:[]};
    if(p.endsWith('/account/create'))return {username:b.username,password:'fictional-temporary'};
    if(p.endsWith('/login'))return b.username===owner.username?(current=scope):{mustChangePassword:true};
    if(p.endsWith('/password/first'))return {username:calls.find(x=>x[0].endsWith('/account/create'))[1].username,unit:scope.unit};
    if(p.endsWith('/history'))assert.fail('commercial history must not be queried');
    return {};
  }};
  assert.deepEqual(await seedQaTeam(api,owner,scope),{count:5,active:'p1'});
  assert.equal(persons,5);assert.equal(entries.length,2);
  assert.equal(calls.filter(x=>x[0]==='logout').length,2);
  assert.equal(calls.filter(x=>x[1]?.command?.type==='terminate').length,2);
  assert.equal(calls.filter(x=>x[1]?.command?.type==='rehire').length,1);
  assert.equal(current,scope);
});
test('denied directory prevents all fixture writes',async()=>{
  await assert.rejects(seedQaTeam({get:async()=>({access:{history:false}}),post:async()=>assert.fail('write')},owner,scope),/equipe/);
});
