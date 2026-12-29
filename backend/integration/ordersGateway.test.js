/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersGateway.test.js
 * @module Orders QA
 * @layer Tests
 * @description EN: Restricted gateway policy tests / PT: Testes da política de ponte restrita
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated financial regression / Regressão financeira integrada
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | TLS, origin and route guards / Guardas TLS, origem e rotas
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {parseOrdersGatewayOptions,gatewayPolicy} from './ordersGateway.js';
const options={host:'192.168.50.10',tablet:'192.168.50.55',port:8085};const origin='https://'+options.host+':8085';
const net={wifi:[{family:'IPv4',internal:false,address:options.host,netmask:'255.255.255.0'}]};
const args=['--host',options.host,'--tablet',options.tablet];
const req=(url='/vendas',method='GET',headers={},socket={})=>({url,method,headers:{host:options.host+':8085',...(method==='POST'?{origin,'sec-fetch-site':'same-origin','content-type':'application/json','content-length':'2'}:{}),...headers},socket:{remoteAddress:options.tablet,encrypted:true,...socket}});
test('36.3 • LAN requires explicit trusted TLS material and same private subnet',()=>{assert.equal(parseOrdersGatewayOptions([],net),null);assert.throws(()=>parseOrdersGatewayOptions(args,net));assert.deepEqual(parseOrdersGatewayOptions([...args,'--cert','outside.pem','--key','outside.key'],net),{...options,certPath:'outside.pem',keyPath:'outside.key'});assert.throws(()=>parseOrdersGatewayOptions(['--host','0.0.0.0','--tablet',options.tablet,'--cert','a','--key','b'],net));});
test('36.3 • reject plaintext, foreign host/client/origin and forged forwarding',()=>{for(const r of [req('/vendas','GET',{}, {encrypted:false}),req('/vendas','GET',{}, {remoteAddress:'192.168.50.9'}),req('/vendas','GET',{host:'example.org'}),req('/api/v1/orders/confirm','POST',{origin:'http://'+options.host+':8085'}),req('/api/v1/orders/confirm','POST',{origin:undefined}),req('/api/v1/orders/current/0','GET',{'sec-fetch-site':'cross-site'}),req('/vendas','GET',{'x-forwarded-for':options.tablet}),req('/vendas','GET',{forwarded:'for=example.org'})])assert.equal(gatewayPolicy(r,options),403);});
test('36.3 • only necessary lab API and assets, no admin, production, query or arbitrary files',()=>{for(const path of ['/','/vendas','/foodmanager.svg','/assets/index-X.js','/api/v1/auth/session','/api/v1/auth/pages/sales','/api/v1/orders/current/0','/api/v1/orders/confirmation/'+randomUUID(),'/api/v1/pdv/workspaces/'+randomUUID()])assert.equal(gatewayPolicy(req(path),options),200,path);for(const path of ['/api/v1/orders/confirm','/api/v1/auth/login','/api/v1/auth/devices/request','/api/v1/orders/'+randomUUID()+'/commands'])assert.equal(gatewayPolicy(req(path,'POST'),options),200,path);for(const path of ['/.env','/package.json','/api/v1/settings','/api/v1/auth/audit','/api/v1/cash/open','/api/v1/orders/current/0?unit=x','/assets/../secret.js','/%2e%2e/package.json'])assert.equal(gatewayPolicy(req(path),options),404,path);assert.equal(gatewayPolicy(req('/api/v1/cash/open','POST'),options),404);assert.equal(gatewayPolicy(req('/api/v1/auth/devices/approve','POST'),options),404);assert.equal(gatewayPolicy(req('/api/v1/orders/current/0','DELETE'),options),405);});
test('36.3 • bounded JSON bodies and no transfer encoding',()=>{assert.equal(gatewayPolicy(req('/api/v1/orders/confirm','POST',{'content-length':'65537'}),options),413);assert.equal(gatewayPolicy(req('/api/v1/orders/confirm','POST',{'transfer-encoding':'chunked'}),options),413);assert.equal(gatewayPolicy(req('/api/v1/orders/confirm','POST',{'content-type':'text/plain'}),options),415);assert.equal(gatewayPolicy(req('/api/v1/orders/current/0','GET',{'content-length':'10'}),options),400);});
test('37.5 • allow only exact financial endpoints under existing TLS guard',()=>{const id=randomUUID();for(const path of ['/api/v1/orders/'+id+'/financial','/api/v1/orders/'+id+'/payment-options','/api/v1/cash/receipts/current'])assert.equal(gatewayPolicy(req(path),options),200,path);for(const path of ['/api/v1/orders/'+id+'/financial','/api/v1/orders/'+id+'/financial/preview'])assert.equal(gatewayPolicy(req(path,'POST'),options),200,path);for(const path of ['/api/v1/catalogs/payments','/api/v1/orders/'+id+'/financial/extra','/api/v1/orders/'+id+'/payment-options?mode=dineIn'])assert.equal(gatewayPolicy(req(path),options),404,path);});

test('42.3 • exact manual-print endpoint under TLS guard only',()=>{const id=randomUUID(),path='/api/v1/orders/'+id+'/printing';assert.equal(gatewayPolicy(req(path),options),200);assert.equal(gatewayPolicy(req(path,'POST'),options),200);assert.equal(gatewayPolicy(req(path,'POST',{origin:undefined}),options),403);assert.equal(gatewayPolicy(req(path+'/recover','POST'),options),404);assert.equal(gatewayPolicy(req(path+'?unit=other'),options),404);});

test('42.4 • only exact authenticated recovery POST under TLS guard',()=>{const path='/api/v1/orders/'+randomUUID()+'/printing/recovery';assert.equal(gatewayPolicy(req(path,'POST'),options),200);assert.equal(gatewayPolicy(req(path),options),404);assert.equal(gatewayPolicy(req(path,'POST',{origin:undefined}),options),403);assert.equal(gatewayPolicy(req(path+'/extra','POST'),options),404);});
