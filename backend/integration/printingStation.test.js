/* ERP COMPANY — FOODMANAGER
 * @file integration/printingStation.test.js
 * @module Printing
 * @layer Tests
 * @description EN: Real synthetic MongoDB station contract / PT: Contrato de estação com MongoDB sintético real
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test only; no QZ or physical printing
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Station and persistent reservation / Estação e reserva persistente
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID,generateKeyPairSync,createHash,sign,verify} from 'node:crypto';
import {loadEnvironment} from '../src/config/environment.js';
import {readCompanyRegistry} from '../src/core/tenancy/registry.js';
import {createConnectionManager} from '../src/core/database/connections.js';
import {createStationIdentity,createStationController} from '../src/printing/stationService.js';
import {createPrintQueue} from '../src/printing/queueService.js';
import {printQueueStore,queueCollection} from '../src/printing/queueRepository.js';
import {capturePrintEvent,makePrintJobs} from '../src/printing/queueModel.js';
import {renderReceipt} from '../src/printing/escpos.js';
import {sample} from './printingFixtures.js';
const digest=raw=>createHash('sha256').update(raw).digest('hex');
test('40 • real MongoDB: scoped identity, exclusive signature, acceptance and revocation without transport',{timeout:30000},async()=>{
  loadEnvironment();const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);assert.equal([...registry.ids].sort().join(','),'alpha,beta');
  const connections=createConnectionManager(registry);let db;const unit='lab_'+randomBytes(12).toString('hex'),scope={company:'alpha',unit,labUnit:unit};
  try{db=await connections.getDatabase('alpha');assert.equal(db.databaseName,'foodmanager_test_alpha');
    const store=printQueueStore(connections,scope),identity=createStationIdentity({scope}),token=identity.activate(identity.activation);
    const queue=createPrintQueue({storeFor:()=>store,authorize:identity.authorize});
    const row={...scope,id:randomUUID(),number:27,date:'2026-12-28',shift:'qa40',mode:'dineIn',customerName:'QA',note:'',totalCents:1200,lines:[{id:'qa',productId:'qa',code:'001',name:'Pastel',productKind:'prepared',qty:1,baseCents:1200,extras:[],lineCents:1200}]};
    const intent=capturePrintEvent(row,{event:'original',revision:0,at:Date.now(),actor:'qa40'});const job=makePrintJobs(row,intent)[0];await store.put(job,async()=>{});
    const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});const signer={signMessage:raw=>sign('RSA-SHA512',Buffer.from(digest(raw)),privateKey).toString('base64')};
    const controller=createStationController({identity,queue,store,render:j=>{assert.equal(j.id,job._id);return renderReceipt(sample,{via:'kitchen'});},signer});
    const ticket=await controller.prepare(token);assert.equal((await store.get(job._id)).state,'sending');const raw=JSON.stringify({call:'print',params:ticket.params,timestamp:Date.now()});
    await assert.rejects(controller.signature(token,raw.replace('"copies":1','"copies":2')));
    const results=await Promise.allSettled([controller.signature(token,raw),controller.signature(token,raw)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.ok(verify('RSA-SHA512',Buffer.from(digest(raw)),publicKey,Buffer.from(results.find(r=>r.status==='fulfilled').value,'base64')));
    await controller.settle(token,'accepted');assert.equal((await store.get(job._id)).state,'accepted');controller.revoke(token);await assert.rejects(controller.prepare(token));
    assert.deepEqual((await store.get(job._id)).history.map(x=>x.state),['pending','reserved','sending','accepted']);
  }finally{try{if(db?.databaseName==='foodmanager_test_alpha')await db.collection(queueCollection).deleteMany(scope);}finally{await connections.close();}}
});
