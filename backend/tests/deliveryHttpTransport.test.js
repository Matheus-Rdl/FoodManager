/* ERP COMPANY — FOODMANAGER
 * @file tests/deliveryHttpTransport.test.js
 * @module Delivery
 * @layer Tests
 * @description EN: Local TCP restart transport regression / PT: Regressão de transporte TCP após reinício local
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | TEST | Fresh sockets and no replay / Conexões novas e sem repetição
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {deliveryHttpClient} from '../integration/deliveryHttpTransport.js';
const region='/api/v1/delivery/regions',login='/api/v1/auth/login',logout='/api/v1/auth/logout';
async function listen(handler,port=0){const server=createServer(handler);server.listen(port,'127.0.0.1');await once(server,'listening');return server}
async function close(server){if(!server.listening)return;await new Promise((resolve,reject)=>{server.close(err=>err?reject(err):resolve());server.closeAllConnections()})}
const originOf=s=>'http://127.0.0.1:'+s.address().port;

test('43.3 HTTP transport • sockets independentes, cookies e reinício na mesma porta',{timeout:10000},async t=>{
  const sockets=new Set(),received=[];
  let generation=1;
  const handler=(req,res)=>{
    sockets.add(req.socket);const chunks=[];
    req.on('data',c=>chunks.push(c));req.on('end',()=>{
      received.push({connection:req.headers.connection,cookie:req.headers.cookie,origin:req.headers.origin,body:Buffer.concat(chunks).toString()});
      if(req.url===login)res.setHeader('Set-Cookie',['qa_session=token=fixture; Path=/; HttpOnly','qa_device=fixture; Path=/']);
      if(req.url===logout){res.setHeader('Set-Cookie','qa_session=; Max-Age=0; Path=/');res.writeHead(204);return res.end()}
      res.setHeader('Content-Type','application/json');res.end(JSON.stringify({generation}));
    });
  };
  let server=await listen(handler);t.after(()=>close(server));const origin=originOf(server),port=server.address().port,request=deliveryHttpClient(origin);
  assert.equal((await request(login,{method:'POST',headers:{'Content-Type':'application/json'},body:'{"sample":true}'})).status,200);
  const responses=await Promise.all([request(region),request(region)]);assert.deepEqual(await Promise.all(responses.map(r=>r.json())),[{generation:1},{generation:1}]);
  await close(server);generation=2;server=await listen(handler,port);
  assert.deepEqual(await (await request(region)).json(),{generation:2});
  const ended=await request(logout,{method:'POST'});assert.equal(ended.status,204);assert.equal((await ended.arrayBuffer()).byteLength,0);
  await request(region);
  assert.equal(sockets.size,6);assert.equal(received.length,6);assert.ok(received.every(r=>r.connection==='close'&&r.origin===origin));
  assert.equal(received[0].body,'{"sample":true}');assert.equal(received[3].cookie,'qa_session=token=fixture; qa_device=fixture');assert.equal(received[5].cookie,'qa_device=fixture');
});

test('43.3 HTTP transport • falha de gravação sem repetição, diagnóstico sem corpo',{timeout:10000},async t=>{
  let calls=0;const messages=[];
  const server=await listen((req,res)=>{req.resume();req.on('end',()=>{calls++;res.destroy()})});t.after(()=>close(server));
  const request=deliveryHttpClient(originOf(server),{diagnostic:m=>messages.push(m)});
  await assert.rejects(request(region,{method:'POST',body:'fixture-secret'}),/HTTP #1 POST \/api\/v1\/delivery\/regions: transport failed/);
  assert.equal(calls,1);assert.equal(messages.length,1);assert.ok(!messages[0].includes('fixture-secret'));
});

test('43.3 HTTP transport • recusa destino externo, rota e redirecionamento',{timeout:10000},async t=>{
  let calls=0;const server=await listen((_req,res)=>{calls++;res.writeHead(302,{Location:'/api/v1/delivery/regions'});res.end()});t.after(()=>close(server));
  const request=deliveryHttpClient(originOf(server));assert.throws(()=>deliveryHttpClient('http://example.test:8080'),/loopback/);
  await assert.rejects(request('http://example.test/api/v1/delivery/regions'),/route refused/);
  await assert.rejects(request(region,{method:'DELETE'}),/method refused/);
  await assert.rejects(request(region),/REDIRECT/);assert.equal(calls,1);
});

test('43.3 HTTP transport • interrupção de resposta não é confundida com sucesso',{timeout:10000},async t=>{
  const server=await listen((_req,res)=>{res.writeHead(200,{'Content-Length':100});res.write('partial',()=>res.destroy())});t.after(()=>close(server));
  await assert.rejects(deliveryHttpClient(originOf(server))(region),/transport failed/);
});

test('43.3 HTTP transport • preserva respostas de autorização e conflito',{timeout:10000},async t=>{
  const codes=[401,403,409,422];let calls=0;
  const server=await listen((_req,res)=>{const status=codes[calls++];res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({status}))});t.after(()=>close(server));
  const request=deliveryHttpClient(originOf(server));
  for(const expected of codes){const response=await request(region);assert.equal(response.status,expected);assert.equal(response.headers.get('cache-control'),'no-store');assert.deepEqual(await response.json(),{status:expected})}
  assert.equal(calls,codes.length);
});
