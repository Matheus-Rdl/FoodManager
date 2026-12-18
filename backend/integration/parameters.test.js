/* ERP COMPANY — FOODMANAGER
 * @file integration/parameters.test.js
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
import { randomUUID } from 'node:crypto';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { catalogStore } from '../src/catalogs/repository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';
import { changeProfile,profile } from '../src/parameters/model.js';
test('30.3.1 • acesso HTTP, conflito entre caminhos, histórico e restauração',async t=>{
  const {origin, accounts, code, close} = await startLab();
  t.after(close);
  const cookies = new Map();
  async function request(path, options = {}) {
    const cookie = [...cookies].map(([k,v]) => k+'='+v).join('; ');
    const response = await fetch(origin+path,{...options,headers:{...options.headers,origin,cookie}});
    for (const raw of response.headers.getSetCookie()) {
      const [k,v] = raw.split(';')[0].split('=');
      if (v) cookies.set(k,v); else cookies.delete(k);
    }
    return response;
  }
  const auth = createAuthApi(request);
  const enter = ({username,password},pin) => auth.login(username,password,pin);
  const root='/api/v1/parameters', catalog='/api/v1/catalogs';
  const post=(path,data)=>request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const data=async response=>{
    assert.equal(response.status,200);
    return (await response.json()).data;
  };
  assert.equal((await request(root)).status,401);
  await enter(accounts[0],code);
  await enter(accounts[0]);
  const value={name:'Balcão',description:'Reservado',position:1,color:'#001122',active:true,sector:'Loja',profile:''};
  const job={type:'job_function',id:null,revision:0,value};
  const {entries:[{id}]}=await data(await post(catalog,job));
  const key=profile.key, input={key,id,revision:1,value:'attendant'};
  const history={key,id,before:null};
  assert.equal((await data(await request(root))).items[0].id,id);
  for(const patch of [{unit:'other'},{company:'beta'},{value:'owner'},{key:'roles'},{actor:'x'}]){
    assert.equal((await post(root,{...input,...patch})).status,422);
  }
  const race=await Promise.all([post(root,input),post(catalog,{...job,id,revision:1,value:{...value,profile:'attendant'}})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  assert.equal((await data(await request(root))).items[0].value,'attendant');
  assert.equal((await data(await post(root,{...input,revision:2}))).revision,2);
  assert.equal((await data(await post(root,{...input,revision:2,value:''}))).revision,3);
  const current=await data(await request(catalog));
  assert.equal(current.entries[0].profile,'');
  assert.equal(current.entries[0].description,value.description);
  const page=await data(await post(root+'/history',history));
  assert.deepEqual(page.versions.map(v=>v.value),['','attendant','']);
  assert.ok(page.versions[0].actor && page.versions[0].at);
  assert.ok(!JSON.stringify(page).includes(value.description));
  assert.deepEqual((await data(await post(root+'/history',{...history,before:2}))).versions.map(v=>v.revision),[1]);
  assert.equal((await post(catalog,{...job,id,revision:3,value:{...value,active:false}})).status,200);
  assert.equal((await post(root,{...input,revision:4})).status,409);
  await auth.logout();
  await enter(accounts[5]);
  assert.equal((await request(root)).status,403);
  assert.equal((await post(root,input)).status,403);
  assert.equal((await post(root+'/history',history)).status,403);
});
test('30.3.1 • escopo de empresa e unidade, auditoria e persistência',async t=>{
  loadEnvironment();
  const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(),['alpha','beta']);
  const manager=createConnectionManager(registry);
  const company='alpha',unit='qa_'+randomUUID();
  const db=await manager.getDatabase(company);
  assert.equal(db.databaseName,'foodmanager_test_alpha');
  t.after(async()=>{
    for(const name of ['catalogs_v1','security_audit_v1']) await db.collection(name).deleteMany({company,unit});
    await manager.close();
  });
  const trail=createAudit({company,unit,store:mongoAudit(manager,company,unit)});
  const ctx={company,unit,trail,actor:randomUUID(),deviceId:randomUUID()};
  const id=randomUUID(),store=catalogStore(manager,ctx);
  const record={id,type:'job_function',name:'Equipe',sector:'Loja',profile:'',position:1,active:true,color:'#000000',description:''};
  await store.append(1,{record,action:'created'},async()=>{});
  const input={id,key:profile.key,revision:1,value:'courier'};
  await store.append(2,changeProfile(await store.load(),input),async()=>{});
  const other=createConnectionManager(registry);
  t.after(()=>other.close());
  assert.equal((await catalogStore(other,ctx).functionPage(id,null))[0].record.profile,'courier');
  for(const patch of [{unit:unit+'B'},{company:'beta'}]){
    const isolated=catalogStore(other,{...ctx,...patch});
    assert.deepEqual(await isolated.functionPage(id,null),[]);
    const state=await isolated.load();
    assert.throws(()=>changeProfile(state,{...input,revision:0}),{status:404});
  }
  const events=await db.collection('security_audit_v1').find({company,unit,event:'catalog.edited',target:id}).toArray();
  assert.deepEqual(events.map(row=>row.result).sort(),['attempt','success']);
  assert.equal(JSON.stringify(events).includes('courier'),false);
});
