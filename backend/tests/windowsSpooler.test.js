/* ERP COMPANY — FOODMANAGER
 * @file tests/windowsSpooler.test.js
 * @module Printing
 * @layer Tests
 * @description EN: Native process contract without hardware / PT: Contrato de processo nativo sem hardware
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Simulated Windows process
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Native adapter / Adaptador nativo
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createWindowsSpooler} from '../src/printing/windowsSpooler.js';
const bytes=Buffer.from([27,64,65,29,86,1]),request={id:'qa-job',bytes,deadline:11000};
function fake(output='FM41_ACCEPTED 123',code=0,stderr=''){
  const calls=[];const spawnProcess=(exe,args,opts)=>{const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();child.kill=()=>true;const call={exe,args,opts,input:[]};calls.push(call);child.stdin.on('data',c=>call.input.push(c));child.stdin.on('end',()=>{child.stdout.write(output);if(stderr)child.stderr.write(stderr);child.emit('close',code);});return child;};return {calls,spawnProcess};
}
function adapter(mock,enableDispatch=false){return createWindowsSpooler({platform:'win32',systemRoot:'C:\\Windows',spawnProcess:mock.spawnProcess,enableDispatch,now:()=>1000});}
test('41 native • platform guard',()=>assert.throws(()=>createWindowsSpooler({platform:'linux',systemRoot:'C:\\Windows'})));
test('41 native • default dispatch blocked; probe sends no bytes',async()=>{const m=fake('FM41_READY'),a=adapter(m);await assert.rejects(a.send(request));assert.equal(await a.probe(),true);assert.equal(m.calls.length,1);assert.equal(m.calls[0].input.length,0);assert.equal(m.calls[0].opts.shell,false);assert.equal(m.calls[0].opts.env.FOODMANAGER_DB_REGISTRY,undefined);assert.ok(m.calls[0].args.includes('Probe'));});
test('41 native • fixed executable, raw stdin and bounded accepted receipt',async()=>{const m=fake(),a=adapter(m,true);assert.deepEqual(await a.send(request),{state:'accepted',jobId:123});assert.equal(m.calls[0].exe,'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe');assert.deepEqual(Buffer.concat(m.calls[0].input),bytes);assert.ok(!m.calls[0].args.includes(request.id));assert.ok(!m.calls[0].args.includes('-ExecutionPolicy'));});
test('41 native • invalid bytes and expired deadline blocked before spawn',async()=>{const m=fake(),a=adapter(m,true);await assert.rejects(a.send({...request,bytes:Buffer.from('bad')}));await assert.rejects(a.send({...request,deadline:1000}));assert.equal(m.calls.length,0);});
test('41 native • error code, stderr, malformed receipt and oversized output rejected',async()=>{for(const m of [fake('FM41_ACCEPTED 1',1),fake('FM41_ACCEPTED 1',0,'error'),fake('FM41_ACCEPTED 0'),fake('FM41_ACCEPTED 4294967296'),fake('x'.repeat(513))])await assert.rejects(adapter(m,true).send(request));});
test('41 native • concurrent calls do not spawn twice',async()=>{const m=fake(),a=adapter(m,true);const first=a.send(request);await assert.rejects(a.send(request));await first;assert.equal(m.calls.length,1);});
