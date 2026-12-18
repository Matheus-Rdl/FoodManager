/* ERP COMPANY — FOODMANAGER
 * @file tests/catalogs.test.js
 * @module Catalogs
 * @layer Tests
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.13.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare,catalogRights } from '../src/catalogs/model.js';
import { catalogStore } from '../src/catalogs/repository.js';

const type='expense_category';
const value={name:'Café da manhã',description:'',active:true,color:'#123abc',position:1,parentId:'',expenseId:''};
const draft={id:null,type,value};
const root=prepare([],draft).record;
const child=prepare([root],{...draft,value:{...value,name:'Frutas',parentId:root.id}}).record;
test('29.1 • normalização por tipo e nível',()=>{
  assert.throws(()=>prepare([root],{...draft,value:{...value,name:'  CAFE  DA MANHA '}}),{status:409});
  assert.ok(prepare([root],{...draft,type:'income_category'}).record.id);
  assert.ok(prepare([root,child],{...draft,value:{...value,name:'Frutas'}}).record.id);
});
test('29.1 • sem terceiro nível, pai inativo ou troca de grupo',()=>{
  for(const parent of [child,{...root,active:false},{...root,type:'income_category'}]){
    assert.throws(()=>prepare([parent],{...draft,value:{...value,parentId:parent.id}}),{status:422});
  }
  assert.throws(()=>prepare([root],{...draft,id:root.id,type:'income_category'}),{status:422});
});
test('29.1 • bloquear pendências e preservar ID durante o ciclo',()=>{
  const off={...draft,id:root.id,value:{...value,active:false}};
  assert.throws(()=>prepare([root,child],off),{status:409});
  const disabled=prepare([root],off);
  assert.equal(disabled.action,'disabled');
  const enabled=prepare([disabled.record],{...draft,id:root.id});
  assert.equal(enabled.action,'enabled');
  assert.equal(enabled.record.id,root.id);
});
test('29.1 • compra se vincula somente a despesa ativa e protege sua referência',()=>{
  const buy={...draft,type:'purchase_category',value:{...value,expenseId:root.id}};
  const link=prepare([root],buy).record;
  assert.throws(()=>prepare([root,link],{...draft,id:root.id,value:{...value,active:false}}),{status:409});
  assert.throws(()=>prepare([{...root,active:false}],buy),{status:422});
  assert.throws(()=>prepare([],buy),{status:422});
});
test('29.1 • nome da função não delega autoridade e campos adicionais são recusados',()=>{
  const job={id:null,type:'job_function',value:{name:'Administrador',profile:'',sector:'Loja',description:'',position:1,color:'#a83f28',active:true}};
  const record=prepare([],job).record;
  assert.equal(record.profile,'');
  for(const patch of [{profile:'owner'},{profile:'technicalAdmin'},{roles:[]},{name:'   '},{color:'red'},{position:0}]){
    assert.throws(()=>prepare([],{...job,value:{...job.value,...patch}}),{status:422});
  }
  assert.throws(()=>prepare([record],{...job,value:{...job.value,name:'administrador'}}),{status:409});
});
test('29.1 • vetos de funções e de produtos',()=>{
  const rights=catalogRights({categories:true,allow:key=>!['catalog.functions','catalog.product.edit'].includes(key)});
  assert.deepEqual(rights,['income_category','expense_category','purchase_category']);
});
test('29.1 • interromper gravação se falhar auditoria ou revalidação',async()=>{
  let writes=0;
  const connections={getDatabase:async()=>({collection:()=>({insertOne:async()=>writes++})})};
  const trail={stage:async()=>{throw Error('audit')}};
  const store=catalogStore(connections,{company:'alpha',unit:'m',trail});
  await assert.rejects(store.append(1,prepare([],draft),async()=>{}),/audit/);
  trail.stage=async()=>({});
  await assert.rejects(store.append(1,prepare([],draft),async()=>{throw Error('denied')}),/denied/);
  assert.equal(writes,0);
});
