/* ERP COMPANY — FOODMANAGER
 * @file integration/catalogs.test.js
 * @module Catalogs
 * @layer Tests
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.18.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.18.2 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-24 | 0.18.1 | Matheus Rodrigues | TEST | Scoped catalog selectors and exact delegation assertions / Seletores de catálogo com escopo e verificação exata da delegação
 * @history 2026-12-22 | 0.18.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { catalogStore } from '../src/catalogs/repository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';

test('29.1 • cadastro HTTP, concorrência, veto, escopo e revogação', async t => {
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
  const read = () => request('/api/v1/catalogs');
  const post = (data, path = '') => request('/api/v1/catalogs'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await read()).status,401);
  await enter(accounts[0],code);
  await enter(accounts[0]);
  const body=async()=>(await (await read()).json()).data;
  assert.equal((await body()).revision,0);
  const value={name:'Bebidas',description:'',active:true,color:'#a83f28',position:1,parentId:'',expenseId:''};
  const draft={type:'product_category',id:null,revision:0,value};
  assert.equal((await post({...draft,unit:'outra'})).status,422);
  const race=await Promise.all([post(draft),post(draft)]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const [entry]=(await body()).entries;
  assert.ok(entry.id && entry.changedBy);
  assert.equal((await post({...draft,revision:1})).status,409);
  assert.equal((await post({...draft,revision:1,id:entry.id,value:{...value,name:'Bebidas frias'}})).status,200);
  assert.equal((await body()).entries[0].name,'Bebidas frias');
  await auth.logout();
  assert.equal((await post(draft)).status,401);
  await enter(accounts.at(-1));
  assert.deepEqual((await body()).rights,['job_function']);
  assert.equal((await body()).entries.length,0);
  assert.equal((await post(draft)).status,403);
  await auth.logout();
  await enter(accounts[5]);
  assert.equal((await read()).status,403);
  assert.equal((await post(draft)).status,403);
});
test('29.1 • isolamento entre empresas e unidades, reabertura e trilha',async t=>{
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
  const record={id:randomUUID(),name:'Auxiliar',type:'job_function',active:true,actions:['order.delivery']};
  await catalogStore(manager,ctx).append(1,{record,action:'created'},async()=>{});
  const page=await catalogStore(manager,ctx).history(record.id,null,true);
  assert.deepEqual(page[0].record.actions,['order.delivery']);
  for(const patch of [{company:'beta'},{unit:unit+'B'}]) {
    const isolated=catalogStore(manager,{...ctx,...patch});
    assert.equal((await isolated.load()).revision,0);
    assert.deepEqual(await isolated.history(record.id,null,true),[]);
  }
  const row=await db.collection('security_audit_v1').findOne({company,unit,event:'catalog.created',result:'success'});
  assert.equal(row.target,record.id);
  assert.equal(JSON.stringify(row).includes('Auxiliar'),false);
  const probe=spawnSync(process.execPath,['--input-type=module','-e',`
    import {readCompanyRegistry} from './src/core/tenancy/registry.js';
    import {createConnectionManager} from './src/core/database/connections.js';
    import {catalogStore} from './src/catalogs/repository.js';
    const manager=createConnectionManager(readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY));
    const {entries}=await catalogStore(manager,{company:'alpha',unit:process.argv[1]}).load();
    await manager.close();
    if(entries[0]?.id!==process.argv[2] || entries[0]?.actions?.[0]!=='order.delivery')process.exitCode=1;
  `,unit,record.id],{timeout:15000,cwd:new URL('../',import.meta.url)});
  assert.equal(probe.status,0);
});

test('29.2 • pagamentos e terminais por HTTP, versões, concorrência e acesso', async t => {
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
  const read = () => request('/api/v1/catalogs');
  const post = (data, path = '') => request('/api/v1/catalogs'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await read()).status,401);
  await enter(accounts[0],code);
  await enter(accounts[0]);
  const get=async kind=>(await (await request('/api/v1/catalogs/'+kind)).json()).data;
  const pix={name:'Pix',active:true,method:'pix',position:2,channels:['delivery']};
  const pay={id:null,revision:0,value:pix};
  const device={id:null,revision:0,value:{name:'Balcão',operator:'Exemplo',code:'MQ-01',
    active:true,accepted:['debit'],uses:['counter'],model:'',serial:'',notes:''}};
  assert.equal((await post({...pay,unit:'outra'},'/payments')).status,422);
  assert.equal((await post({...pay,value:{...pix,method:'credit',channels:[]}},'/payments')).status,422);
  const race=await Promise.all([post(pay,'/payments'),post(pay,'/payments')]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const {entries:[{id}]}=await get('payments');
  assert.equal((await post({id,revision:1,value:{...pix,active:false}},'/payments')).status,200);
  assert.equal((await post({id,revision:2,value:pix},'/payments')).status,200);
  const history=await (await post({id},'/payments/history')).json();
  assert.deepEqual(history.data.map(r=>r.action),['enabled','disabled','created']);
  assert.equal((await post(device,'/terminals')).status,200);
  const terminal=(await get('terminals')).entries[0];
  assert.ok(terminal.changedBy && terminal.id!==id);
  assert.equal((await post({...device,revision:1},'/terminals')).status,409);
  assert.equal((await post({...device,revision:1,id},'/terminals')).status,422);
  assert.equal((await (await post({id},'/terminals/history')).json()).data.length,0);
  assert.equal((await get('payments')).entries.length,1);
  assert.equal((await (await read()).json()).data.revision,0);
  await auth.logout();
  assert.equal((await post(pay,'/payments')).status,401);
  await enter(accounts[3]);
  assert.equal((await get('payments')).entries[0].id,id);
  assert.equal((await get('terminals')).entries[0].code,'MQ-01');
  await auth.logout();
  await enter(accounts[5]);
  for(const kind of ['/payments','/terminals']) {
    assert.equal((await request('/api/v1/catalogs'+kind)).status,403);
    assert.equal((await post(pay,kind)).status,403);
    assert.equal((await post({id},kind+'/history')).status,403);
  }
});
test('30.3.4 • conjuntos, revisão, acesso restrito, prévia e histórico',async t=>{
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
  const read = () => request('/api/v1/catalogs');
  const post = (data, path = '') => request('/api/v1/catalogs'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await read()).status,401);
  await enter(accounts[0],code);
  await enter(accounts[0]);
  const body=async()=>(await (await read()).json()).data;
  const options=(await body()).jobOptions;
  // EN: Check the approved explicit delegation set, not only the count.
  // PT: Conferir o conjunto aprovado de delegação, não apenas a contagem.
  const expectedEditable = [
    'staff.create','order.dineIn','order.takeaway','order.delivery','delivery.region.read',
    'order.current','order.financial','payment.view','payment.receive','payment.mixed','payment.pix','payment.correct',
    'order.edit','order.cancelAwaiting','order.cancelPreparing','order.reprint','order.printRecover','order.ready','order.complete',
    'cash.open','cash.request','cash.read','sales.total',
    'menu.read','menu.availability.read','product.availability.disable','product.availability.enable',
  ].sort();
  assert.deepEqual(options.choices.map(c=>c.key).sort(),expectedEditable);
  assert.deepEqual(options.choices.filter(c=>c.editable===true).map(c=>c.key).sort(),expectedEditable);
  const value={name:'A',sector:'Loja',color:'#112233',position:1,active:true,description:'',actions:['staff.create','order.dineIn']};
  const input={id:null,type:'job_function',revision:0,value};
  assert.equal((await post({...input,value:{...value,actions:['access.edit']}})).status,422);
  const race=await Promise.all([post(input),post(input)]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const id=(await body()).entries[0].id;
  assert.equal((await post({...input,revision:1,value:{...value,name:'B',actions:['order.dineIn','order.delivery']}})).status,200);
  const second=(await body()).entries[1].id;
  const view=async(ids)=>post({ids},'/jobs/preview');
  const history=()=>post({id,before:null},'/jobs/history');
  assert.equal((await view([randomUUID()])).status,422);
  assert.equal((await view([id,id])).status,422);
  assert.deepEqual((await (await view([id,second])).json()).data.actions,['staff.create','order.dineIn','order.delivery']);
  assert.equal((await post({...input,id,revision:2,value:{...value,actions:[]}})).status,200);
  assert.deepEqual((await (await view([id,second])).json()).data.actions,['order.dineIn','order.delivery']);
  const versions=(await (await history()).json()).data.versions;
  assert.deepEqual(versions[0].removed,value.actions);
  assert.ok(versions[0].actor && versions[0].at);
  assert.equal((await body()).revision,3);
  await auth.logout();
  await enter(accounts[5]);
  assert.equal((await view([id])).status,403);
  assert.equal((await history()).status,403);
  assert.equal((await post({...input,id,revision:3})).status,403);
});
