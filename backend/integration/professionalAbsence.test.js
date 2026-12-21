/* ERP COMPANY — FOODMANAGER
 * @file integration/professionalAbsence.test.js
 * @module People
 * @layer Tests
 * @description EN: Isolated MongoDB and HTTP absence scenario / PT: Cenário de ausências com MongoDB e HTTP isolados
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 0.19.0 | ERP Company | TEST | Isolated HTTP scenario / Cenário HTTP isolado
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {startLab} from './lab27.js';
import {createAuthApi} from '../../frontend/src/features/auth/services/authApi.js';

test('30.5.2 • HTTP and isolated database absence without access suspension',async t=>{
  const {origin,accounts,code,close}=await startLab();t.after(close);
  const cookies=new Map();
  async function request(path,options={}){
    const cookie=[...cookies].map(([k,v])=>k+'='+v).join('; ');
    const response=await fetch(origin+path,{...options,headers:{...options.headers,origin,cookie}});
    for(const raw of response.headers.getSetCookie()){
      const [k,v]=raw.split(';')[0].split('=');if(v)cookies.set(k,v);else cookies.delete(k);
    }
    return response;
  }
  const auth=createAuthApi(request);
  const post=(path,body)=>request('/api/v1/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=async response=>{assert.equal(response.status,200);return (await response.json()).data;};
  await auth.login(accounts[0].username,accounts[0].password,code);
  await auth.login(accounts[0].username,accounts[0].password);
  const {id}=await data(await post('people',{id:null,revision:0,value:{name:'Teste de ausência',phone:'11900000000'}}));
  await data(await post('catalogs',{id:null,type:'job_function',revision:0,value:{name:'Teste',active:true,description:'',color:'#123456',position:1,sector:'Teste'}}));
  const catalog=await data(await request('/api/v1/catalogs'));
  await data(await post('people/assign',{id,revision:catalog.revision,value:{kind:'CLT',start:'2020-01-01',jobIds:[catalog.entries[0].id]}}));
  const work=async()=>data(await post('people/work',{id}));
  let w=await work();const day=w.lifecycle.today;
  const change=(revision,command)=>post('people/lifecycle',{id,revision,command});
  const absence={type:'startAbsence',status:'vacation',start:day,expectedReturn:day,suspendAccess:false};
  assert.equal(w.lifecycle.actions.startAbsence,true);assert.equal(w.lifecycle.actions.terminate,false);
  assert.equal((await change(w.revision,{...absence,suspendAccess:true})).status,409);
  await data(await change(w.revision,absence));assert.equal((await change(w.revision,absence)).status,409);
  w=await work();assert.equal(w.lifecycle.status,'vacation');assert.equal(w.lifecycle.returnDue,true);
  const directory=await data(await request('/api/v1/people'));assert.equal(directory.rows.find(r=>r.id===id).professionalStatus,'vacation');
  await data(await change(w.revision,{type:'changeExpectedReturn',expectedReturn:'2099-12-31'}));
  w=await work();assert.equal(w.lifecycle.absence.expectedReturn,'2099-12-31');
  await data(await change(w.revision,{type:'returnFromAbsence',date:day}));
  w=await work();assert.equal(w.lifecycle.status,'active');assert.deepEqual(w.history,[]);
  await auth.logout();assert.equal((await change(w.revision,absence)).status,401);
});
