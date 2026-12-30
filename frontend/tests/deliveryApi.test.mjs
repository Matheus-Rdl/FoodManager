/* ERP COMPANY — FOODMANAGER
 * @file tests/deliveryApi.test.mjs
 * @module Delivery
 * @layer Tests
 * @description EN: Persistent client contract / PT: Contrato de cliente persistente
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | API tests / Testes de API
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {createDeliveryApi,validateDelivery,deliveryError} from '../src/features/delivery/deliveryApi.js'
const snapshot=()=>({regionRevision:0,minimumRevision:0,regions:[],minimum:{enabled:false,cents:0},history:[],rights:{read:true,create:true,edit:true,status:true,define:true,fee:true,minimum:true}})
test('43.3 • contrato aceita estado vazio, sem exemplos',()=>assert.deepEqual(validateDelivery(snapshot()).regions,[]))
test('43.3 • rejeita escopo sem leitura, centavos inválidos, revisão e duplicidade de IDs',()=>{
  const r={id:randomUUID(),name:'QA',sub:'',active:true,feeCents:500},s=snapshot();for(const v of [{...s,rights:{...s.rights,read:false}},{...s,minimumRevision:-1},{...s,minimum:{enabled:true,cents:0}},{...s,regions:[r,r]},{...s,regions:[{...r,feeCents:1.1}]},{...s,history:[{type:'minimum'}]}])assert.throws(()=>validateDelivery(v))
})
test('43.3 • API mesma origem, sem escopo arbitrário nem repetição automática',async()=>{
  const calls=[];const api=createDeliveryApi(async(url,opts)=>{calls.push([url,opts]);return {status:200,json:async()=>({success:true,data:snapshot()})}});await api.read();await api.save({id:null,revision:0,value:{name:'QA',sub:'',feeCents:0,active:true},confirmDuplicate:false,confirmFee:false});await api.minimum({revision:0,value:{enabled:true,cents:100}});assert.deepEqual(calls.map(c=>c[0]),['/api/v1/delivery/regions','/api/v1/delivery/regions','/api/v1/delivery/regions/minimum']);for(const [,o] of calls){assert.equal(o.credentials,'same-origin');assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store')}assert.equal(JSON.parse(calls[1][1].body).revision,0)
})
test('43.3 • falha ou conflito exige consulta, não repete nem simula',async()=>{let calls=0;const api=createDeliveryApi(async()=>{calls++;return {status:409}});await assert.rejects(()=>api.save({}),{status:409});assert.equal(calls,1);assert.match(deliveryError({status:409},true),/Atualize/);assert.match(deliveryError({},true),/não confirmado/);assert.match(deliveryError({status:403}),/recusado/);assert.match(deliveryError({status:401}),/Sessão/)} )
