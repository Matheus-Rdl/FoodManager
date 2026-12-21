/* ERP COMPANY — FOODMANAGER
 * @file tests/individualHistory.test.mjs
 * @module People
 * @layer Test
 * @description EN: History filter and navigation tests / PT: Testes de filtros e navegação do histórico
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | TEST | Individual history / Histórico individual
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {canReadHistory,validProfileTab,profileTabs} from '../src/features/people/model.js'
import {historyPayload,emptyHistoryFilters,eventTitle,snapshotFields} from '../src/features/people/historyModel.js'
test('30.5.5 • commercial history stays hidden even with legacy permission',()=>{assert.equal(validProfileTab('historico'),true);assert.equal(validProfileTab('agendamentos'),false);assert.equal(Object.hasOwn(profileTabs,'historico'),false);assert.equal(canReadHistory({access:{history:true}},{shared:false}),false);for(const invalid of [undefined,null,1,'true',false])assert.equal(canReadHistory({access:{history:invalid}},{shared:false}),false);assert.equal(canReadHistory({access:{history:true}},{shared:true}),false)})
test('30.5.5 • dates inclusive to end day and explicit export request',()=>{const payload=historyPayload('p',{...emptyHistoryFilters(),from:'2026-12-21',to:'2026-12-21',type:'terminate',actor:' operator '},null,true);assert.equal(payload.from,new Date(2026,11,21).getTime());assert.equal(payload.to,new Date(2026,11,22).getTime());assert.equal(payload.actor,'operator');assert.equal(payload.export,true);assert.equal(payload.type,'terminate');assert.equal(payload.cursor,null)})
test('30.5.5 • invalid dates, inverted range and operator injection rejected',()=>{for(const patch of [{from:'2026-02-30'},{from:'2026-12-22',to:'2026-12-21'},{actor:'$ne'},{to:'bad'}])assert.throws(()=>historyPayload('p',{...emptyHistoryFilters(),...patch}))})
test('30.5.5 • snapshot only lists approved fields and displays missing records honestly',()=>{assert.deepEqual(snapshotFields(null),[]);const rows=snapshotFields({status:'terminated',terminationDate:'2026-12-21',functions:['Caixa'],notes:'PRIVATE',cpf:'PRIVATE'});assert.deepEqual(rows,[['Funções','Caixa'],['Situação','Encerrado'],['Data de encerramento','21/12/2026']]);assert.ok(!JSON.stringify(rows).includes('PRIVATE'));assert.equal(eventTitle({type:'terminate'}),'Encerramento de vínculo');assert.equal(eventTitle({type:'__proto__'}),'Evento registrado')})
