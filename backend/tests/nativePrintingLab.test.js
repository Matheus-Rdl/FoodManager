/* ERP COMPANY — FOODMANAGER
 * @file tests/nativePrintingLab.test.js
 * @module Printing QA
 * @layer Test
 * @description EN: Physical lab controls / PT: Controles do laboratório físico
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Simulated transport; no paper
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Bound physical activation / Delimita ativação física
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {parsePrintingLabArgs,boundedPhysicalTransport,physicalConfirmation,physicalBudget,summarizePhysicalJobs} from '../integration/nativePrintingLab.js';
const opts={confirmation:physicalConfirmation,platform:'win32'};
function transport(send){let calls=0;return {get calls(){return calls;},probe:async()=>true,send:async request=>{calls++;return send?send(request):{state:'accepted',jobId:calls};}};}
test('41.4 • explicit mutually exclusive modes preserve normal and simulated labs',()=>{assert.deepEqual(parsePrintingLabArgs([]),{mode:'off',gateway:[]});assert.deepEqual(parsePrintingLabArgs(['--printing-native','--host','x']),{mode:'native',gateway:['--host','x']});assert.equal(parsePrintingLabArgs(['--printing-simulated']).mode,'simulated');assert.throws(()=>parsePrintingLabArgs(['--printing-native','--printing-simulated']));assert.throws(()=>parsePrintingLabArgs(['--host','x','--printing-native']));});
test('41.4 • physical lab fails closed without exact confirmation and Windows',()=>{const t=transport();assert.throws(()=>boundedPhysicalTransport(t,{...opts,confirmation:'sim'}));assert.throws(()=>boundedPhysicalTransport(t,{...opts,platform:'linux'}));assert.equal(t.calls,0);});
test('41.4 • probe sends nothing; six attempts hard limit',async()=>{const t=transport(),b=boundedPhysicalTransport(t,opts);assert.equal(await b.probe(),true);assert.equal(t.calls,0);for(let i=0;i<physicalBudget;i++)await b.send({id:String(i)});assert.equal(b.accepted,6);assert.equal(b.attempts,6);assert.equal(b.exhausted,true);assert.equal(await b.probe(),false);await assert.rejects(b.send({id:'extra'}));assert.equal(t.calls,6);});
test('41.4 • same identity cannot invoke transport twice',async()=>{const t=transport(),b=boundedPhysicalTransport(t,opts);await b.send({id:'a'});await assert.rejects(b.send({id:'a'}));assert.equal(t.calls,1);});
test('41.4 • lost or invalid response ends session without retry',async()=>{for(const action of [()=>{throw Error('lost');},()=>({state:'accepted',jobId:0})]){const t=transport(action),b=boundedPhysicalTransport(t,opts);await assert.rejects(b.send({id:'a'}));assert.equal(b.attempts,1);assert.equal(b.accepted,0);assert.equal(await b.probe(),false);await assert.rejects(b.send({id:'b'}));assert.equal(t.calls,1);}});
test('41.4 • stop and overlapping dispatch block new invocation',async()=>{let finish;const t=transport(()=>new Promise(r=>{finish=r;})),b=boundedPhysicalTransport(t,opts),p=b.send({id:'a'});await assert.rejects(b.send({id:'b'}));b.stop();finish({state:'accepted',jobId:1});await p;assert.equal(await b.probe(),false);await assert.rejects(b.send({id:'c'}));assert.equal(t.calls,1);});
test('41.4 • evidence summary counts persisted states, not physical paper',()=>{const a={event:'original',via:'kitchen',state:'accepted',payload:'secret'};assert.deepEqual(summarizePhysicalJobs([a,a,{event:'cancel',via:'kitchen',state:'pending'}]),{'original:kitchen:accepted':2,'cancel:kitchen:pending':1});assert.throws(()=>summarizePhysicalJobs([{...a,state:'printed'}]));});
