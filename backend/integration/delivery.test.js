/* ERP COMPANY — FOODMANAGER
 * @file integration/delivery.test.js
 * @module Delivery
 * @layer Tests
 * @description EN: Synthetic HTTP and real MongoDB tests / PT: Testes HTTP sintéticos e MongoDB real
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope 43.3 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FIX | Fresh HTTP sockets after restart / Conexões HTTP novas após reinício
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Persistent delivery integration / Integração persistente de Delivery
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startLab} from './lab27.js';
import {deliveryHttpClient} from './deliveryHttpTransport.js';
import {createAuthApi} from '../../frontend/src/features/auth/services/authApi.js';
import {loadEnvironment} from '../src/config/environment.js';
import {readCompanyRegistry} from '../src/core/tenancy/registry.js';
import {createConnectionManager} from '../src/core/database/connections.js';
import {createAudit} from '../src/core/audit/service.js';
import {mongoAudit} from '../src/core/audit/repository.js';
import {deliveryStore,collections} from '../src/delivery/repository.js';
import {regionChange,minimumChange} from '../src/delivery/model.js';
const root='/api/v1/delivery/regions',region={name:'Bairro QA',sub:'Rua QA',feeCents:725,active:true};
const draft={id:null,revision:0,value:region,confirmDuplicate:false,confirmFee:false};
test('43.3 • HTTP real: autenticação, concorrência, persistência após reinício e acesso somente leitura',{timeout:180000},async t=>{
  const lab=await startLab(null,{cashQa:true});t.after(lab.close);
  const request=deliveryHttpClient(lab.origin,{diagnostic:message=>t.diagnostic(message)});
  const auth=createAuthApi(request),read=()=>request(root),post=(body,path='')=>request(root+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),status=async(p,expected)=>{const response=await p;assert.equal(response.status,expected);await response.arrayBuffer()},view=async()=>{const response=await read();assert.equal(response.status,200);return (await response.json()).data};
  await status(read(),401);await status(post(draft),401);
  const login=async i=>{const a=lab.accounts[i];assert.ok((await auth.login(a.username,a.password)).operator)};
  const owner=lab.accounts[0];await auth.login(owner.username,owner.password,lab.code);await login(0);
  assert.deepEqual((await view()).regions,[]);await status(post({...draft,company:'beta'}),422);await status(post({...draft,value:{...region,unit:'x'}}),422);
  const results=await Promise.all([post(draft),post(draft)]);assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);await Promise.all(results.map(r=>r.arrayBuffer()));
  const v=await view(),id=v.regions[0].id;assert.equal(v.regionRevision,1);assert.equal(v.history[0].actor,owner.actor);assert.equal(v.history[0].operator,owner.username);
  await status(post({...draft,revision:1,value:{...region,name:' bairro qa '}}),422);
  const edit={...draft,id,revision:1,value:{...region,feeCents:900,active:false}};
  await status(post(edit),422);await status(post({...edit,confirmFee:true}),200);await status(post({...edit,confirmFee:true}),409);
  await status(post({revision:0,value:{enabled:true,cents:0}},'/minimum'),422);await status(post({revision:0,value:{enabled:true,cents:3500}},'/minimum'),200);
  t.diagnostic('43.3 • restarting isolated HTTP server; next requests use fresh sockets');await lab.cashQa.restartHttp();const after=await view();assert.equal(after.regions[0].feeCents,900);assert.equal(after.regions[0].active,false);assert.equal(after.minimum.cents,3500);assert.equal(after.history.length,3);assert.equal(after.history.find(h=>h.type==='edit').from.feeCents,725);
  await auth.logout();for(const i of [4,8]){await login(i);const r=await view();assert.equal(r.rights.read,true);assert.equal(r.rights.create,false);assert.deepEqual(r.history,[]);await status(post({...draft,revision:2}),403);await status(post({revision:1,value:{enabled:false,cents:0}},'/minimum'),403);await auth.logout()}
  for(const i of [5,6,7]){await login(i);await status(read(),403);await auth.logout()}
});
test('43.3 • MongoDB real: _id único, escopos, histórico e auditoria recuperável',{timeout:120000},async t=>{
  loadEnvironment();const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);assert.deepEqual([...registry.ids].sort(),['alpha','beta']);
  const connections=createConnectionManager(registry),labUnit='qa_'+randomUUID(),unit=labUnit,company='alpha',actor=randomUUID(),deviceId=randomUUID();let alpha,beta;
  t.after(async()=>{try{for(const [db,c] of [[alpha,'alpha'],[beta,'beta']])if(db&&db.databaseName==='foodmanager_test_'+c){for(const name of Object.values(collections))await db.collection(name).deleteMany({company:c,labUnit});for(const name of ['security_audit_v1','security_pending_v1'])await db.collection(name).deleteMany({company:c,unit:{$in:[unit,unit+'b']}})}}finally{await connections.close()}});
  alpha=await connections.getDatabase('alpha');beta=await connections.getDatabase('beta');assert.equal(alpha.databaseName,'foodmanager_test_alpha');assert.equal(beta.databaseName,'foodmanager_test_beta');
  const realTrail=createAudit({company,unit,store:mongoAudit(connections,company,unit)}),ctx={company,unit,labUnit,actor,deviceId,allow:()=>true,trail:realTrail};
  const store=deliveryStore(connections,ctx,'regions');const changes=[regionChange(await store.load(),draft,ctx),regionChange(await store.load(),draft,ctx)];
  const race=await Promise.allSettled(changes.map(c=>store.append(1,c,async()=>{})));assert.equal(race.filter(r=>r.status==='fulfilled').length,1);assert.equal(race.find(r=>r.status==='rejected').reason.status,409);
  const before=await store.load(),record=before.regions[0];const delayed=deliveryStore(connections,{...ctx,trail:{...realTrail,publish:async()=>{}}},'regions');await delayed.append(2,regionChange(before,{...draft,id:record.id,revision:1,value:{...region,feeCents:1000},confirmFee:true},ctx),async()=>{});
  assert.equal(await alpha.collection(collections.regions).countDocuments({company,unit,labUnit,'auditPending.0':{$exists:true}}),1);await realTrail.recover();assert.equal(await alpha.collection(collections.regions).countDocuments({company,unit,labUnit,'auditPending.0':{$exists:true}}),0);assert.equal(await alpha.collection('security_audit_v1').countDocuments({company,unit,event:'delivery.region.edited',result:'success'}),1);
  assert.equal((await deliveryStore(connections,ctx,'regions').load()).history[0].from.feeCents,725);
  const min=deliveryStore(connections,ctx,'minimum');await min.append(1,minimumChange(await min.load(),{revision:0,value:{enabled:true,cents:3500}},ctx),async()=>{});
  assert.equal((await deliveryStore(connections,{...ctx,unit:unit+'b'},'regions').load()).revision,0);assert.equal((await deliveryStore(connections,{...ctx,unit:unit+'b'},'minimum').load()).minimum.cents,3500);
  for(const scope of [{company:'beta'},{labUnit:labUnit+'other'}])for(const kind of ['regions','minimum'])assert.equal((await deliveryStore(connections,{...ctx,...scope},kind).load()).revision,0);
});
