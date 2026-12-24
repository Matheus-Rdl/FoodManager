/* ERP COMPANY — FOODMANAGER
 * @file integration/pdvTabletLab.test.js
 * @module PDV QA
 * @layer Test
 * @description EN: Tablet server isolation tests / PT: Testes de isolamento do servidor tablet
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Tablet server isolation tests / Testes de isolamento do servidor tablet
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {request} from 'node:http'
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {parseOptions,loadAssets,createTabletServer} from './pdvTabletLab.js'
const net={wifi:[{family:'IPv4',internal:false,address:'192.168.50.10',netmask:'255.255.255.0'}]}
const args=['--host','192.168.50.10','--tablet','192.168.50.55']
test('R49 validates explicit local host, tablet and subnet',()=>{assert.deepEqual(parseOptions(args,net),{host:args[1],tablet:args[3],port:8085});assert.equal(parseOptions([...args,'--port','8090'],net).port,8090);for(const ip of ['0.0.0.0','127.0.0.1','100.64.0.1','8.8.8.8','192.168.51.55','192.168.50.0','192.168.50.255',args[1]])assert.throws(()=>parseOptions([...args.slice(0,3),ip],net));assert.throws(()=>parseOptions(args,{}));assert.throws(()=>parseOptions([...args,'--port','80'],net));assert.throws(()=>parseOptions([...args,'--host',args[1]],net))})
test('R49 loads only the isolated entry and JS/CSS assets, rejects unexpected files',async()=>{const dir=await mkdtemp(join(tmpdir(),'pdv-test-'));try{await mkdir(join(dir,'assets'));await writeFile(join(dir,'pdv-tablet.html'),'<html>QA</html>');await writeFile(join(dir,'assets','main-123.js'),'void 0');await writeFile(join(dir,'assets','main-123.css'),'body{}');await writeFile(join(dir,'.env'),'NEVER SERVE');const assets=await loadAssets(dir);assert.deepEqual([...assets.keys()].sort(),['/','/assets/main-123.css','/assets/main-123.js']);await writeFile(join(dir,'assets','secret.map'),'secret');await assert.rejects(loadAssets(dir))}finally{await rm(dir,{recursive:true,force:true})}})
test('R49 HTTP: exact client and host, GET/HEAD only, no API or arbitrary paths, CSP and shutdown',async()=>{const assets=new Map([['/',{type:'text/html',body:Buffer.from('QA')}],['/assets/main.js',{type:'text/javascript',body:Buffer.from('void 0')}]]);const s=createTabletServer({host:'127.0.0.1',tablet:'127.0.0.3',port:0},assets);await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(0,'127.0.0.1',resolve)});const port=s.address().port;const get=(path='/',method='GET',headers={},localAddress='127.0.0.1')=>new Promise((resolve,reject)=>{const req=request({hostname:'127.0.0.1',port,path,method,localAddress,headers:{host:`127.0.0.1:${port}`,...headers}},res=>{let body='';res.on('data',c=>body+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}))});req.on('error',reject);req.end()});try{const ok=await get();assert.equal(ok.status,200);assert.equal(ok.body,'QA');assert.match(ok.headers['content-security-policy'],/connect-src 'none'/);assert.equal(ok.headers['cache-control'],'no-store');assert.equal((await get('/','HEAD')).body,'');assert.equal((await get('/assets/main.js')).status,200);assert.equal((await get('/','GET',{},'127.0.0.3')).status,200);assert.equal((await get('/','GET',{'x-forwarded-for':'127.0.0.3'},'127.0.0.2')).status,403);assert.equal((await get('/','GET',{host:'evil.invalid'})).status,403);assert.equal((await get('/','POST')).status,405);for(const path of ['/api/v1/session','/.env','/../package.json','/%2e%2e/package.json','/assets/main.js?x=1','/index.html'])assert.equal((await get(path)).status,404)}finally{await new Promise(resolve=>s.close(resolve))}await assert.rejects(get())})
