/* ERP COMPANY — FOODMANAGER
 * @file tests/printingStation.test.js
 * @module Printing
 * @layer Tests
 * @description EN: Restricted station and signature contracts / PT: Contratos de estação e assinatura restrita
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic test
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | TEST | Encrypted key and hidden input / Chave criptografada e entrada oculta
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Station contracts / Contratos da estação
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,createPrivateKey,createPublicKey,sign,verify} from 'node:crypto';
import {createStationIdentity,createStationController,printerName,qzParams} from '../src/printing/stationService.js';
import {renderReceipt} from '../src/printing/escpos.js';
import {sample} from '../integration/printingFixtures.js';
import {PassThrough} from 'node:stream';
import {readHiddenPassword,withLabKey} from '../integration/printingStationPki.js';
const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),labUnit:'lab_'+'a'.repeat(24)};
const bytes=renderReceipt(sample,{via:'kitchen'});
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const hash=s=>createHash('sha256').update(s).digest('hex');
function fixture(){let time=10000,signs=0,job=null,block=null;const now=()=>time,identity=createStationIdentity({scope,now}),code=identity.activation,token=identity.activate(code);const queue={reserve:async()=>({id:'job',token:'lease'}),start:async()=>{job={id:'job',state:'sending',station:identity.station,token:'lease',leaseUntil:time+30000};return job;},settle:async(c,s,id,t,outcome)=>{assert.equal(await identity.authorize(c,'settle',s),true);assert.equal(t,'lease');job.state=outcome;return {state:outcome};}};const store={get:async()=>{if(block)await block;return job;}};const signer={signMessage(raw){signs++;return sign('RSA-SHA512',Buffer.from(hash(raw)),privateKey).toString('base64');}};const controller=createStationController({identity,queue,store,render:()=>bytes,signer,now});return {identity,token,code,controller,now,advance:n=>{time+=n;},get job(){return job;},get signs(){return signs;},block:p=>{block=p;}};}
const message=(t,params=t.params,timestamp=10000)=>JSON.stringify({call:'print',params,timestamp});
test('40 • local identity single activation, wrong secret, scope and action gate',async()=>{const f=fixture();assert.throws(()=>f.identity.activate(f.code));assert.throws(()=>f.identity.authenticate('wrong'));assert.equal(await f.identity.authorize(scope,'reserve',f.identity.station),true);assert.equal(await f.identity.authorize({...scope,unit:'other'},'reserve',f.identity.station),false);assert.equal(await f.identity.authorize(scope,'cancelPending',f.identity.station),false);assert.equal(await f.identity.authorize(scope,'reserve','other'),false);assert.throws(()=>createStationIdentity({scope:{...scope,company:'beta'}}));});
test('40 • only exact raw bytes and printer; one copy and signature verifies',async()=>{const f=fixture(),t=await f.controller.prepare(f.token);assert.equal(t.params.printer.name,printerName);assert.equal(t.params.options.copies,1);assert.deepEqual(Buffer.from(t.params.data[0].data,'base64'),bytes);const raw=message(t),sig=await f.controller.signature(f.token,raw);assert.ok(verify('RSA-SHA512',Buffer.from(hash(raw)),publicKey,Buffer.from(sig,'base64')));assert.equal((await f.controller.settle(f.token,'accepted')).state,'accepted');assert.equal(f.signs,1);});
test('40 • reject altered bytes, extra keys, printer/file, copies, and arbitrary calls',async()=>{const f=fixture(),t=await f.controller.prepare(f.token);for(const raw of [message(t,{...t.params,printer:{name:'other'}}),message(t,{...t.params,printer:{file:'x'}}),message(t,{...t.params,options:{...t.params.options,copies:2}}),message(t,{...t.params,data:[{...t.params.data[0],data:'YQ=='}]}),message(t,{...t.params,extra:true}),JSON.stringify({call:'printers.find',params:t.params,timestamp:10000}),'not json',message(t,t.params,1),message(t)+' '])await assert.rejects(f.controller.signature(f.token,raw));assert.equal(f.signs,0);await f.controller.signature(f.token,message(t));assert.equal(f.signs,1);});
test('40 • concurrent and repeated signature requests only one issued',async()=>{const f=fixture(),t=await f.controller.prepare(f.token);const results=await Promise.allSettled([f.controller.signature(f.token,message(t)),f.controller.signature(f.token,message(t))]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);await assert.rejects(f.controller.signature(f.token,message(t)));await assert.rejects(f.controller.prepare(f.token));});
test('40 • revoked while reading job blocks signature',async()=>{const f=fixture(),t=await f.controller.prepare(f.token);let release;f.block(new Promise(r=>{release=r;}));const p=f.controller.signature(f.token,message(t));f.controller.revoke(f.token);release();await assert.rejects(p);assert.equal(f.signs,0);});
test('40 • expired credential, ticket and lease fail closed',async()=>{const f=fixture(),t=await f.controller.prepare(f.token);f.advance(21000);await assert.rejects(f.controller.signature(f.token,message(t,t.params,f.now())));f.advance(900000);assert.throws(()=>f.identity.authenticate(f.token));const g=fixture(),u=await g.controller.prepare(g.token);g.job.leaseUntil=1;await assert.rejects(g.controller.signature(g.token,message(u)));});
test('40 • changed persistent state or lease cannot sign',async()=>{const f=fixture(),t=await f.controller.prepare(f.token);f.job.token='changed';await assert.rejects(f.controller.signature(f.token,message(t)));f.job.token='lease';f.job.state='uncertain';await assert.rejects(f.controller.signature(f.token,message(t)));assert.equal(f.signs,0);});
test('40 • no accepted without signature; uncertainty terminal; no automatic reprepare',async()=>{const f=fixture();await f.controller.prepare(f.token);await assert.rejects(f.controller.settle(f.token,'accepted'));assert.equal((await f.controller.settle(f.token,'uncertain')).state,'uncertain');await assert.rejects(f.controller.prepare(f.token));});
test('40 • malformed or excessive raster input refused',()=>{assert.throws(()=>qzParams(Buffer.alloc(0),'job'));assert.throws(()=>qzParams(Buffer.alloc(262145),'job'));assert.throws(()=>qzParams('abc','job'));});

const protectedPem=()=>Buffer.from(privateKey.export({type:'pkcs8',format:'pem',cipher:'aes-256-cbc',passphrase:'synthetic-test-only'}));
test('40 • encrypted PKCS8 key opens with local passphrase; buffers wiped',async()=>{const pem=protectedPem(),secret=Buffer.from('synthetic-test-only');const unlocked=await withLabKey(pem,async()=>secret,createPrivateKey);assert.deepEqual(createPublicKey(unlocked).export({type:'spki',format:'der'}),publicKey.export({type:'spki',format:'der'}));assert.ok(pem.every(b=>b===0));assert.ok(secret.every(b=>b===0));});
test('40 • wrong passphrase and cancellation fail closed; buffers wiped',async()=>{const pem=protectedPem(),secret=Buffer.from('wrong');await assert.rejects(withLabKey(pem,async()=>secret,createPrivateKey));assert.ok(pem.every(b=>b===0));assert.ok(secret.every(b=>b===0));const cancelled=protectedPem();await assert.rejects(withLabKey(cancelled,async()=>{throw Error('Cancelled');},()=>assert.fail('No key may be opened')));assert.ok(cancelled.every(b=>b===0));});
test('40 • existing unencrypted laboratory key does not request a password',async()=>{const pem=Buffer.from(privateKey.export({type:'pkcs8',format:'pem'}));const unlocked=await withLabKey(pem,()=>assert.fail('Unexpected prompt'),createPrivateKey);assert.equal(unlocked.asymmetricKeyType,'rsa');assert.ok(pem.every(b=>b===0));});
function fakeTerminal(){const input=new PassThrough(),output=new PassThrough();input.isTTY=output.isTTY=true;input.isRaw=false;input.setRawMode=v=>{input.isRaw=v;return input;};let text='';output.on('data',c=>{text+=c.toString();});return {input,output,get text(){return text;}};}
test('40 • hidden terminal input returns password without echo and restores raw mode',async()=>{const tty=fakeTerminal(),pending=readHiddenPassword(tty);tty.input.write('senha-teste\r');const secret=await pending;assert.equal(secret.toString(),'senha-teste');assert.ok(!tty.text.includes('senha-teste'));assert.equal(tty.input.isRaw,false);secret.fill(0);});
test('40 • hidden input rejects cancellation, empty input and noninteractive sessions',async()=>{const tty=fakeTerminal(),pending=readHiddenPassword(tty);tty.input.write('\x03');await assert.rejects(pending);assert.equal(tty.input.isRaw,false);const empty=fakeTerminal(),p=readHiddenPassword(empty);empty.input.write('\r');await assert.rejects(p);assert.equal(empty.input.isRaw,false);await assert.rejects(readHiddenPassword({input:new PassThrough(),output:new PassThrough()}));});
