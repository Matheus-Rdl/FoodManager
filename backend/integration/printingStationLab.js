/* ERP COMPANY — FOODMANAGER
 * @file integration/printingStationLab.js
 * @module Printing
 * @layer Tests
 * @description EN: Explicit local QZ lab / PT: Laboratório QZ local explícito
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Synthetic lab; no automatic worker
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FIX | Encrypted PKI and safe diagnostics / PKI criptografada e diagnóstico seguro
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Local QZ station lab / Laboratório de estação QZ
 */
import {createServer} from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
import {loadEnvironment} from '../src/config/environment.js';
import {readCompanyRegistry} from '../src/core/tenancy/registry.js';
import {createConnectionManager} from '../src/core/database/connections.js';
import {createStationIdentity,createStationController,printerName} from '../src/printing/stationService.js';
import {capturePrintEvent,makePrintJobs} from '../src/printing/queueModel.js';
import {printQueueStore} from '../src/printing/queueRepository.js';
import {createPrintQueue} from '../src/printing/queueService.js';
import {renderReceipt} from '../src/printing/escpos.js';
import {loadLabSigner} from './printingStationPki.js';
const host='127.0.0.1';
const html=`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>FoodManager - Estação QA40</title><h1>Estação de impressão — QA40</h1><p>Somente dados fictícios. Destino: ${printerName}. Um envio manual por sessão.</p><label>Código de ativação <input id="code" type="password" autocomplete="off"></label><button id="activate">Ativar</button><button id="send" disabled>Enviar UMA via de produção fictícia</button><button id="revoke" disabled>Revogar estação</button><pre id="status">Aguardando ativação.</pre><script src="/qz.js"></script><script src="/station.js"></script></html>`;
// EN: Signature callback receives a hash; capture its exact original JSON through the documented hashing hook.
// PT: Callback recebe hash; capturar JSON original pelo hook documentado de hash.
const client=`let token=null, raw=null;const $=id=>document.getElementById(id),status=$('status');
async function post(path,body){const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json','X-Station-Token':token||''},body:JSON.stringify(body),cache:'no-store'});if(!r.ok)throw Error('Operação recusada: '+r.status);return r.json();}
qz.security.setCertificatePromise((resolve,reject)=>fetch('/cert',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Certificado indisponível');return r.text()}).then(resolve,reject),{rejectOnFailure:true});
qz.security.setSignatureAlgorithm('SHA512');
qz.api.setSha256Type(async message=>{raw=message;const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(message));return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');});
qz.security.setSignaturePromise(digest=>(resolve,reject)=>{const message=raw;raw=null;if(!message)return reject(Error('Sem mensagem autorizada'));crypto.subtle.digest('SHA-256',new TextEncoder().encode(message)).then(b=>{if(Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')!==digest)throw Error('Hash divergente');return post('/sign',{raw:message});}).then(x=>resolve(x.signature),reject);});
$('activate').onclick=async()=>{try{const x=await post('/activate',{code:$('code').value});token=x.token;$('code').value='';$('activate').disabled=true;$('send').disabled=false;$('revoke').disabled=false;status.textContent='Estação ativa.';}catch{status.textContent='Ativação recusada.';}};
$('revoke').onclick=async()=>{try{await post('/revoke',{});token=null;$('send').disabled=true;$('revoke').disabled=true;status.textContent='Estação revogada.';}catch{status.textContent='Revogação não confirmada; encerre o servidor.';}};
$('send').onclick=async()=>{$('send').disabled=true;let prepared=false;try{if(!qz.websocket.isActive())await qz.websocket.connect({host:'localhost.qz.io',usingSecure:true,port:{secure:[8181],insecure:[]},retries:0});const version=await qz.api.getVersion();if(!/^2\\.[2-9]\\./.test(version))throw Error('Versão QZ não homologada');const t=await post('/prepare',{});prepared=true;if(Date.now()>=t.expires)throw Error('Tarefa expirada');const p=t.params;const config={getPrinter:()=>p.printer,getOptions:()=>p.options};await qz.print(config,p.data,false);const result=await post('/settle',{outcome:'accepted'});status.textContent='QZ aceitou: '+result.state+'. Confira papel e corte. Não repetir.';}catch{if(prepared){try{await post('/settle',{outcome:'uncertain'});}catch{}}status.textContent='Envio não confirmado. Não repetir; confira papel e fila.';}finally{if(qz.websocket.isActive())try{await qz.websocket.disconnect();}catch{}}};`;
async function body(req){let n=0;const chunks=[];for await(const c of req){n+=c.length;if(n>450000)throw Error('Limite');chunks.push(c);}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
let phase='TERMINAL';
async function main(){
  if(!process.stdin.isTTY||!process.stdout.isTTY||process.argv.length!==4)throw Error('Informe diretório da PKI de laboratório e caminho qz-tray.js; terminal interativo obrigatório.');
  const [dir,js]=process.argv.slice(2);const {cert,signer}=await loadLabSigner(dir,{onPhase:p=>{phase=p;}});
  console.log('QA40: cadeia local, validade e correspondência da chave verificadas.');
  phase='QZ_BIBLIOTECA';
  const qz=await readFile(js);if(qz.length>2*1024*1024)throw Error('Biblioteca inválida');
  phase='MONGO_REGISTRO';loadEnvironment();const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);if([...registry.ids].sort().join(',')!=='alpha,beta')throw Error('Registro de testes obrigatório');
  const connections=createConnectionManager(registry);let server,identity,timer;
  try{phase='MONGO_CONEXAO';const db=await connections.getDatabase('alpha');if(db.databaseName!=='foodmanager_test_alpha')throw Error('Banco de testes obrigatório');
    phase='FILA_SINTETICA';const unit='lab_'+randomBytes(12).toString('hex'),scope={company:'alpha',unit,labUnit:unit};identity=createStationIdentity({scope});
    const store=printQueueStore(connections,scope),queue=createPrintQueue({storeFor:()=>store,authorize:identity.authorize});
    const row={...scope,id:randomUUID(),number:27,date:'2026-12-28',shift:'qa40',mode:'dineIn',customerName:'Exemplo QA',note:'',totalCents:1200,lines:[{id:'qa',productId:'qa',code:'001',name:'Pastel de carne',productKind:'prepared',qty:1,baseCents:1200,extras:[],lineCents:1200}]};
    const event=capturePrintEvent(row,{event:'original',revision:0,at:Date.now(),actor:'qa40'});const job=makePrintJobs(row,event)[0];await store.put(job,async()=>{});
    const render=j=>{if(j.id!==job._id||j.via!=='kitchen'||j.event!=='original')throw Error('Tarefa não pertence à prova');return renderReceipt({...j.payload.snapshot,businessName:'Pastelaria Dois Irmãos',number:j.payload.number,displayDate:'28/12/2026 · QA40'},{via:'kitchen'});};
    const controller=createStationController({identity,queue,store,render,signer});
    phase='HTTP_LOCAL';server=createServer(async(req,res)=>{const origin='http://'+host+':'+server.address().port;res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self' wss://localhost.qz.io:8181; frame-ancestors 'none'; base-uri 'none'");const send=(n,x,type='application/json; charset=utf-8')=>{res.writeHead(n,{'Content-Type':type});res.end(type.startsWith('application/json')?JSON.stringify(x):x);};try{if(req.headers.host!==origin.slice(7))return send(403,{});if(req.method==='GET'){if(req.url==='/')return send(200,html,'text/html; charset=utf-8');if(req.url==='/station.js')return send(200,client,'application/javascript; charset=utf-8');if(req.url==='/qz.js')return send(200,qz,'application/javascript');if(req.url==='/cert')return send(200,cert,'text/plain; charset=utf-8');return send(404,{});}if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403,{});const b=await body(req),token=req.headers['x-station-token'];if(req.url==='/activate'&&Object.keys(b).join()==='code')return send(200,{token:identity.activate(b.code)});if(req.url==='/prepare'&&Object.keys(b).length===0)return send(200,await controller.prepare(token));if(req.url==='/sign'&&Object.keys(b).join()==='raw')return send(200,{signature:await controller.signature(token,b.raw)});if(req.url==='/settle'&&Object.keys(b).join()==='outcome'){const r=await controller.settle(token,b.outcome);console.log('QA40:',r.via,r.state);return send(200,r);}if(req.url==='/revoke'&&Object.keys(b).length===0){controller.revoke(token);return send(200,{});}return send(404,{});}catch{return send(403,{error:'Operação recusada'});}});
    server.requestTimeout=15000;server.listen(0,host);await once(server,'listening');console.log('QA40 — http://'+host+':'+server.address().port+'\nUnidade sintética: '+unit+'\nCódigo único (não compartilhar): '+identity.activation+'\nCtrl+C encerra e revoga. Nenhum envio automático.');
    const stop=async()=>{identity.revoke();clearTimeout(timer);server.closeAllConnections();await new Promise(r=>server.close(r));await connections.close();};process.once('SIGINT',()=>stop().catch(()=>{process.exitCode=1;}));process.once('SIGTERM',()=>stop().catch(()=>{process.exitCode=1;}));timer=setTimeout(()=>stop().catch(()=>{process.exitCode=1;}),15*60*1000);timer.unref();
  }catch(e){identity?.revoke();server?.close();clearTimeout(timer);await connections.close();throw e;}
}
const diagnostics={TERMINAL:'Use terminal interativo e os dois caminhos previstos.',PKI_ARQUIVOS:'Confira digital-certificate.txt e root-ca.crt na pasta da PKI.',PKI_CADEIA:'Cadeia local inválida ou certificado fora da validade. Não altere a confiança.',PKI_CHAVE:'Não foi possível abrir ou validar a chave. Confira a senha local, arquivo e correspondência; não compartilhe a senha.',QZ_BIBLIOTECA:'Biblioteca QZ local indisponível ou inválida.',MONGO_REGISTRO:'Registro do ambiente sintético inválido.',MONGO_CONEXAO:'Conexão ou banco de testes indisponível.',FILA_SINTETICA:'Não foi possível preparar a tarefa fictícia.',HTTP_LOCAL:'Não foi possível iniciar o servidor local.'};
main().catch(()=>{console.error('QA40 não iniciado ['+phase+']. '+diagnostics[phase]);process.exitCode=1;});
