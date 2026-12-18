/* ERP COMPANY — FOODMANAGER
 * @file tests/parameters.test.js
 * @module Parameters
 * @layer Tests
 * @description EN: Job parameters / PT: Parâmetros de funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.17.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { profile,changeProfile,snapshot,historyPage } from '../src/parameters/model.js';

const job={id:'a',name:'Equipe',type:'job_function',active:true,color:'#000000',position:2,
  sector:'Loja',description:'Interno',profile:'',primaryCount:1,changedBy:'private'};
const state={revision:4,entries:[job,{id:'b',type:'product_category'}]};
const input={key:profile.key,revision:4,id:'a',value:'production'};
test('30.3.1 • lista somente funções e protege os metadados',()=>{
  const data=snapshot(state,false);
  assert.deepEqual(data.items,[{id:'a',name:'Equipe',active:true,value:'',origin:'default'}]);
  assert.equal(data.history,false);
});
test('30.3.1 • sugestão não grava privilégios nem contagens',()=>{
  const {record,action}=changeProfile(state,input);
  const {changedBy,primaryCount,...fields}=job;
  assert.equal(action,'edited');
  assert.deepEqual(record,{...fields,profile:'production'});
  assert.equal(job.profile,'');
  assert.equal(changeProfile(state,{...input,value:''}),null);
});
test('30.3.1 • recusa chaves, perfis e tipos indevidos',()=>{
  for (const value of ['owner','manager','technicalAdmin',null,{},['courier'],false,5]) {
    assert.throws(()=>changeProfile(state,{...input,value}),{status:422});
  }
  assert.throws(()=>changeProfile(state,{...input,key:'access.edit'}),{status:422});
  assert.throws(()=>changeProfile(state,{...input,id:'b'}),{status:404});
});
test('30.3.1 • versão vencida e função inativa bloqueiam a alteração',()=>{
  assert.throws(()=>changeProfile(state,{...input,revision:3}),{status:409});
  assert.throws(()=>changeProfile({...state,entries:[{...job,active:false}]},input),{status:409});
});
test('30.3.1 • página conserva valor anterior na fronteira das 20 versões',()=>{
  const rows=Array.from({length:21},(_,i)=>({revision:25-i,record:{profile:i===20?'courier':''}}));
  const page=historyPage(rows);
  assert.equal(page.versions.length,20);
  assert.equal(page.nextBefore,6);
  assert.equal(page.versions.at(-1).previous,'courier');
  assert.equal(historyPage(rows.slice(20)).nextBefore,null);
});
