/* ERP COMPANY — FOODMANAGER
 * @file tests/jobRights.test.mjs
 * @module Catalogs
 * @layer Tests
 * @description EN: Job permission sets / PT: Conjuntos de permissões por função
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 1.1.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { groupsFor,selectActions,summary } from '../src/features/settings/services/jobRights.js'
const choices=[
  {key:'a',group:'Pedidos',label:'Salão',menu:'PDV',editable:true},
  {key:'b',group:'Pedidos',label:'Viagem',menu:'PDV',editable:true},
  {key:'c',group:'Caixa',label:'Total',menu:null,editable:false},
]
test('30.3.4 • pesquisar grupo e ação sem acentos',()=>{
  assert.equal(groupsFor(choices,'salao')[0][1].length,1)
  assert.equal(groupsFor(choices,'PEDIDOS')[0][1].length,2)
  assert.deepEqual(groupsFor(choices,'vazio'),[])
})
test('30.3.4 • seleção em grupo respeita restrições e preserva os demais itens',()=>{
  assert.deepEqual(selectActions(choices,['b'],['a','c'],true),['a','b'])
  assert.deepEqual(selectActions(choices,['a','c'],['a','b','c'],false),['c'])
})
test('30.3.4 • prévia deduplica menus e não libera tela com uma ação isolada de caixa',()=>{
  assert.deepEqual(summary(choices,['a','c'],['a','b']),{added:['Viagem'],removed:['Total'],menus:['PDV']})
  assert.deepEqual(summary(choices,[],['c']).menus,[])
})

test('32.2 • menu preview requires both read permissions',()=>{
 const options=[{key:'menu.read',label:'Cardápio',menu:null},{key:'menu.availability.read',label:'Disponibilidade',menu:null},{key:'product.availability.enable',label:'Liberar',menu:null}];
 assert.deepEqual(summary(options,[],['menu.read']).menus,[]);assert.deepEqual(summary(options,[],['product.availability.enable']).menus,[]);
 assert.deepEqual(summary(options,[],['menu.read','menu.availability.read']).menus,['Produtos']);
});