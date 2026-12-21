/* ERP COMPANY — FOODMANAGER
 * @file integration/people.test.js
 * @module People
 * @layer Tests
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | TEST | Scoped history integration / Integração de histórico por escopo
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';
test('30.1–30.2 • vínculo, contagens, concorrência, cadastro sem login, CPF concorrente, edição e privacidade', async t => {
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
  const read = () => request('/api/v1/people');
  const post = (data, path = '') => request('/api/v1/people'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  assert.equal((await read()).status,401);
  await enter(accounts[0],code);
  await enter(accounts[0]);
  const value={name:'Pessoa fictícia',phone:'11900000000',cpf:'529.982.247-25'};
  const input={value,id:null,revision:0};
  const settings=await (await read()).json();
  assert.ok(settings.data.access.full);
  assert.equal((await post({...input,unit:'beta'})).status,422);
  const field=await (await post({label:'Uniforme'},'/fields')).json();
  assert.equal((await post({label:'uniforme'},'/fields')).status,409);
  value.custom={[field.data.id]:'M'};
  const results=await Promise.all([post(input),post(input)]);
  assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
  const {id,code:number}=(await results.find(r=>r.ok).json()).data;
  assert.equal(number,1);
  const detail=async()=> (await (await post({id},'/detail')).json()).data;
  assert.equal((await detail()).value.custom[field.data.id],'M');
  const list=await (await read()).json();
  assert.ok(!JSON.stringify(list).includes('52998224725'));
  assert.equal((await (await post({cpf:value.cpf},'/search')).json()).data.rows.length,1);
  const many=await Promise.all(Array.from({length:4},(_,n)=>post({...input,value:{name:'Teste '+n,phone:value.phone}})));
  assert.ok(many.every(r=>r.ok));
  const codes=(await (await read()).json()).data.rows.map(r=>r.code);
  assert.deepEqual(codes,[1,2,3,4,5]);
  const catalog=async()=> (await (await request('/api/v1/catalogs')).json()).data;
  const job=(revision,name,key=null)=>request('/api/v1/catalogs',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id:key,type:'job_function',revision,value:{name,active:!key,description:'',color:'#123456',
      position:1,sector:'Teste'}})});
  const retired='/api/v1/parameters';
  assert.equal((await request(retired)).status,404);
  for(const path of [retired,retired+'/history']){
    assert.equal((await request(path,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,404);
  }
  assert.equal((await job(0,'Caixa')).status,200);
  assert.equal(Object.hasOwn((await catalog()).entries[0],'profile'),false);
  assert.equal((await job(1,'Produção')).status,200);
  const [first,second]=(await catalog()).entries.map(e=>e.id);
  const assignment={id,revision:2,value:{kind:'CLT',start:'2026-12-18',primary:first,extra:[second],manager:null}};
  const link=data=>post(data,'/assign');
  const pair=await Promise.all([link(assignment),link(assignment)]);
  assert.deepEqual(pair.map(r=>r.status).sort(),[200,409]);
  assert.equal((await job(3,'Produção',second)).status,409);
  assert.equal((await job(3,'Caixa',first)).status,409);
  const promoted={...assignment,revision:3,value:{...assignment.value,primary:second,extra:[]}};
  assert.equal((await link(promoted)).status,200);
  assert.equal((await link(promoted)).status,409);
  const newJob=await job(4,'Entrega');
  assert.equal(newJob.status,200);
  const third=(await catalog()).entries[2].id;
  await auth.logout();
  await enter(accounts[4]);
  assert.equal((await link({...promoted,revision:5,value:{...promoted.value,extra:[third]}})).status,403);
  await auth.logout();
  await enter(accounts[0]);
  const work=async()=> (await (await post({id},'/work')).json()).data;
  assert.deepEqual((await work()).history.map(e=>e.primary),['Produção','Caixa']);
  // EN: Scoped consolidated history and redacted details. PT: Histórico consolidado por escopo e detalhes protegidos.
  const historyInput={id,actor:null,from:null,to:null,type:'all',cursor:null,export:false};
  const history=await (await post(historyInput,'/history')).json();
  assert.ok(history.data.rows.some(e=>e.type==='person.created'));
  const editEvent=history.data.rows.find(e=>e.type==='bond.edited');
  assert.deepEqual(editEvent.before.functions,['Caixa','Produção']);
  assert.deepEqual(editEvent.after.functions,['Produção']);
  assert.ok(!JSON.stringify(history).includes('52998224725'));
  const filtered=await (await post({...historyInput,type:'bond.edited',export:true},'/history')).json();
  assert.equal(filtered.data.rows.length,1);
  assert.equal(filtered.data.rows[0].type,'bond.edited');
  assert.equal((await post({...historyInput,actor:{$ne:null}},'/history')).status,422);

  const race=await Promise.all([job(5,'Caixa',first),link({...assignment,revision:5})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
  const result=await catalog();
  assert.equal(result.entries[0].primaryCount,Number(result.entries[0].active));
  assert.equal(result.entries[1].extraCount,Number(result.entries[0].active));
  assert.equal(result.revision,6);
  assert.ok(!JSON.stringify(result).includes(id));
  await auth.logout();
  await enter(accounts[4]);
  assert.equal((await post(historyInput,'/history')).status,403);
  assert.equal((await link({...assignment,revision:6,value:{...promoted.value,extra:[first]}})).status,
    result.entries[0].active?403:422);
  assert.equal((await request('/api/v1/settings')).status,403);
  assert.equal((await detail()).value.cpf,undefined);
  assert.equal((await post({cpf:value.cpf},'/search')).status,403);
  assert.equal((await post({...input,id,revision:1})).status,422);
  const update={id,revision:1,value:{name:'Editada',phone:value.phone}};
  assert.equal((await post(update)).status,200);
  assert.equal((await post(update)).status,409);
  await auth.logout();
  await enter(accounts[5]);
  assert.equal((await post({id},'/work')).status,403);
  assert.equal((await link(assignment)).status,403);
  assert.equal((await read()).status,403);
  assert.equal((await post({id},'/detail')).status,403);
  assert.equal((await post(input)).status,403);
  await auth.logout();
  await enter(accounts[9]);
  assert.equal((await (await read()).json()).data.rows.length,0);
  assert.equal((await post({id},'/detail')).status,403);
  assert.equal((await post({id:null,revision:0,value:update.value})).status,200);
  await auth.logout();
  await enter(accounts[3]);
  const current=await detail();
  assert.equal(current.value.name,'Editada');
  assert.equal(current.value.cpf,'52998224725');
  assert.equal(current.revision,2);
});

import { peopleStore } from '../src/people/repository.js';
test('30.1–30.2 • funções por unidade, código e CPF por empresa, leitura por unidade e recuperação de auditoria',async t=>{
  loadEnvironment();
  const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  const manager=createConnectionManager(registry);
  const labUnit='qa_'+randomUUID(), unit=labUnit;
  const ctx=(company,branch=unit)=>({company,unit:branch,labUnit,actor:randomUUID(),deviceId:randomUUID(),
    allow:()=>true,trail:createAudit({company,unit:branch,store:mongoAudit(manager,company,branch)})});
  t.after(async()=>{
    for (const company of ['alpha','beta']) {
      const db=await manager.getDatabase(company);
      await db.collection('catalogs_v1').deleteMany({company,labUnit});
      await db.collection('people_v1').deleteMany({company,labUnit});
      await db.collection('security_audit_v1').deleteMany({company,unit:{$in:[unit,unit+'b']}});
    }
    await manager.close();
  });
  const own=ctx('alpha'), other=ctx('alpha',unit+'b');
  const a=await peopleStore(manager,own), b=await peopleStore(manager,other), c=await peopleStore(manager,ctx('beta'));
  const input={id:null,revision:0,value:{name:'Teste',phone:'11999999999',cpf:'52998224725'}};
  const verify=async()=>{};
  const original=own.trail.publish;
  own.trail.publish=async()=>{};
  const row=await a.save(input,verify);
  own.trail.publish=original;
  await own.trail.recover();
  const db=await manager.getDatabase('alpha');
  const stored=await db.collection('people_v1').findOne({_id:row.id});
  assert.deepEqual(stored.auditPending,[]);
  assert.ok(await db.collection('security_audit_v1').findOne({target:row.id,result:'success'}));
  assert.equal((await b.directory()).rows.length,0);
  await assert.rejects(b.read(row.id),{status:404});
  await assert.rejects(b.save(input,verify),{status:409});
  assert.equal((await c.save(input,verify)).code,1);
  const empty={...input,value:{...input.value,cpf:''}};
  assert.equal((await b.save(empty,verify)).code,2);
  await assert.rejects(a.save(empty,async()=>{throw Error('revoked')}),/revoked/);
  assert.equal((await a.directory()).rows.length,1);
  const {catalogStore}=await import('../src/catalogs/repository.js');
  const primary=randomUUID();
  const change={record:{id:primary,type:'job_function',active:true,name:'Entrega'},action:'created'};
  await catalogStore(manager,other).append(1,change,verify);
  const link={id:row.id,revision:1,value:{primary,extra:[],kind:'Parceiro',start:'2026-01-10',manager:null}};
  await assert.rejects(b.work.save(link,verify),{status:404});
  await assert.rejects(b.work.source(1),{status:403});
  const shared=await peopleStore(manager,{...other,sources:[unit]});
  assert.equal((await shared.work.source(1)).id,row.id);
  const accounts=db.collection('auth_accounts_v1');
  assert.equal(await accounts.countDocuments({actor:row.id}),0);
  await shared.work.save(link,verify);
  assert.equal(await accounts.countDocuments({actor:row.id}),0);
  assert.equal((await b.read(row.id)).value.cpf,undefined);
  const historyInput={id:row.id,actor:null,from:null,to:null,type:'all',cursor:null,export:false};
  await assert.rejects(b.history(historyInput),{status:404});
  await assert.rejects(c.history(historyInput),{status:404});
  assert.ok((await a.history(historyInput)).rows.every(e=>e.source==='audit'));
  assert.equal((await b.directory()).rows.length,2);
  assert.equal((await a.work.view(row.id)).value,null);
  assert.ok((await a.work.view(row.id)).kinds.includes('Parceiro'));
  await assert.rejects(c.work.view(row.id),{status:404});
  await catalogStore(manager,own).append(1,{...change,record:{...change.record,id:randomUUID()}},verify);
  await assert.rejects(a.work.save(link,verify),{status:422});
  const job=(await a.work.view(row.id)).jobs[0];
  await a.work.save({...link,value:{...link.value,primary:job.id}},verify);
  assert.equal((await b.work.view(row.id)).value.jobIds[0],primary);
  assert.equal((await a.work.view(row.id)).value.jobIds[0],job.id);
});
