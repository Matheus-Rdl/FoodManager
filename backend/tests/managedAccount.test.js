/* ERP COMPANY — FOODMANAGER
 * @file tests/managedAccount.test.js
 * @module Authentication
 * @layer Tests
 * @description EN: Managed account and job change regression / PT: Regressão de contas gerenciadas e mudança de função
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-19
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | TEST | Account policy and resolver / Política de contas e resolvedor
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { managedBinding, canManageProfessionalAccount, withPersonAccess } from '../src/auth/managedAccount.js';
import { createJobRightsResolver } from '../src/people/jobRightsResolver.js';
import { workStore } from '../src/people/work.js';
import { peopleStore } from '../src/people/repository.js';
import { createAuth } from '../src/auth/service.js';
import { hashPassword } from '../src/auth/password.js';

const scope={company:'alpha',unit:'loja',labUnit:'lab-test'};
const id=randomUUID(), operator=randomUUID(), primary=randomUUID(), extra=randomUUID();
const grants=['order.dineIn'], added=['order.delivery'];
const binding={unit:scope.unit,roles:[],grants,denials:[],custom:[]};
const managed={_id:'employee',actor:id,company:scope.company,units:[scope.unit],access:[binding],active:true,member:true,managedAccount:true};
const trail={async record(){},async stage(){},async publish(){}};
const context={...scope,actor:operator,deviceId:'fixture',allow:()=>true,manageJobs:true,trail};
const jobs=[{id:primary,type:'job_function',name:'Atendente',active:true,actions:grants},
  {id:extra,type:'job_function',name:'Entrega',active:true,actions:added}];
const assignment={id,type:'assignment',primary,extra:[extra],kind:'CLT',start:'2026-12-18',manager:null,snapshot:{}};

// EN: Strict in-memory fixture checks query scopes; no real database access.
// PT: A memória verifica os escopos das consultas; nenhum acesso ao banco real.
function database({account=managed,active=true,entries=jobs,link=assignment}={}) {
  const rows=[...entries,...(link?[link]:[])].map((record,i)=>({record:structuredClone(record),revision:i+1}));
  const writes=[];
  const person={_id:id,active,unit:scope.unit,revision:1,code:1,value:{name:'Pessoa fictícia'}};
  const catalog={find(filter){
    assert.equal(filter.company,scope.company); assert.equal(filter.unit,scope.unit); assert.equal(filter.labUnit,scope.labUnit);
    return {sort(){return structuredClone(rows);}};
  },async distinct(){return ['CLT'];},async insertOne(doc){writes.push(doc);rows.push(doc);}};
  const people={async findOne(filter){
    assert.equal(filter.company,scope.company);assert.equal(filter.labUnit,scope.labUnit);assert.equal(filter._id,id);
    if(typeof filter.unit==='string')assert.equal(filter.unit,scope.unit);
    if(filter.active===true&&!active)return null;
    return structuredClone(person);
  },async createIndexes(){}};
  const accounts={find(filter){assert.equal(filter.company,scope.company);assert.equal(filter.actor,id);
    return {async toArray(){return account?[structuredClone(account)]:[];}};}};
  const db={collection(name){return {people_v1:people,catalogs_v1:catalog,auth_accounts_v1:accounts,
    people_fields_v1:{async createIndex(){}},unit_settings_v1:{async findOne(filter){assert.equal(filter.company,scope.company);assert.equal(filter.unit,scope.unit);assert.equal(filter.group,'regional');return null;}}}[name];}};
  return {db,writes,connections:{async getDatabase(company){assert.equal(company,scope.company);return db;}}};
}
const resolve=fixture=>createJobRightsResolver(fixture.connections,scope)({...scope,actor:id});

test('30.5 • vínculos anteriores mantêm concessões até revisão autorizada',async()=>{
  assert.deepEqual(await resolve(database()),grants);
  assert.deepEqual(await resolve(database({link:{...assignment,primary:extra,extra:[primary]}})),added);
});
test('30.4.2 • sem pessoa ativa, vínculo ou função ativa não concede direitos profissionais',async()=>{
  for(const fixture of [database({active:false}),database({link:null}),database({entries:[{...jobs[0],active:false},jobs[1]]})])
    assert.deepEqual(await resolve(fixture),[]);
});
test('30.4.2 • resolvedor recusa escopo e permissões inválidos',async()=>{
  const resolver=createJobRightsResolver(database().connections,scope);
  for(const patch of [{company:'beta'},{unit:'other'},{labUnit:null},{actor:'invalid'}])
    await assert.rejects(resolver({...scope,actor:id,...patch}),{status:403});
  for(const actions of [['access.edit'],['order.dineIn','order.dineIn'],{}])
    await assert.rejects(resolve(database({entries:[{...jobs[0],actions},jobs[1]]})),{status:503});
});
test('30.4.2 • autoridade considera direitos atuais e não concessões antigas',()=>{
  const ctx={...context,allow:key=>key==='order.delivery'};
  assert.ok(managedBinding(managed,ctx));
  assert.equal(canManageProfessionalAccount(managed,ctx,id,added),true);
  assert.equal(canManageProfessionalAccount(managed,ctx,id,grants),false);
  for(const a of [{...managed,managedAccount:undefined},{...managed,units:['loja','other']},
    {...managed,access:[{...binding,roles:['manager']}]},{...managed,company:'beta'},{...managed,member:false}])
    assert.equal(canManageProfessionalAccount(a,ctx,id,added),false);
  assert.equal(canManageProfessionalAccount(managed,{...ctx,actor:id},id,added),false);
  assert.equal(canManageProfessionalAccount(managed,{...ctx,manageJobs:false},id,added),false);
});
test('30.4.2 • situação da conta usa o mesmo conjunto atual e não permite redefinição comercial',async()=>{
  const fixture=database({link:{...assignment,primary:extra,extra:[primary]}});
  const ctx={...context,allow:key=>key!=='order.dineIn'};
  const store=await peopleStore(fixture.connections,ctx);
  const result=await store.accountStatus(id);
  assert.equal(result.account.manageable,true);
  assert.equal(result.account.actions.suspend,true);
  assert.equal(result.account.actions.resetPassword,false);
  const denied=await peopleStore(fixture.connections,{...ctx,allow:key=>key!=='order.delivery'});
  assert.equal((await denied.accountStatus(id)).account.manageable,false);
});

const access={link:true,edit:true,full:true,multiple:true,fields:true};
const promotion={id,revision:3,value:{kind:'CLT',start:'2026-12-18',primary:extra,extra:[primary],manager:null}};
test('30.4.2 • mudança de função gerenciada ativa ou suspensa, sem gravar conta',async()=>{
  for(const active of [true,false]){
    const fixture=database({account:{...managed,active}});
    const store=workStore(fixture.connections,context,fixture.db,access);
    assert.deepEqual(await store.save(promotion,async()=>context),{id,revision:4});
    assert.equal(fixture.writes.length,1);
    assert.equal(fixture.writes[0].record.primary,extra);
    assert.deepEqual(await resolve(fixture),added);
  }
});
test('30.4.2 • mudança não concede acesso fora da delegação nem modifica conta antiga',async()=>{
  for(const ctx of [{...context,manageJobs:false},{...context,actor:id},
      {...context,allow:key=>key!=='order.delivery'},{...context,allow:key=>key!=='order.dineIn'}]){
    const fixture=database();
    await assert.rejects(workStore(fixture.connections,ctx,fixture.db,access).save(promotion,async()=>ctx),{status:403});
    assert.equal(fixture.writes.length,0);
  }
  const fixture=database({account:{...managed,managedAccount:undefined}});
  await assert.rejects(workStore(fixture.connections,context,fixture.db,access).save(promotion,async()=>context),{status:409});
  assert.equal(fixture.writes.length,0);
});
test('30.4.2 • vínculo sem conta continua independente do gerenciamento de acessos',async()=>{
  const fixture=database({account:null});
  const ctx={...context,manageJobs:false};
  await workStore(fixture.connections,ctx,fixture.db,access).save(promotion,async()=>ctx);
  assert.equal(fixture.writes.length,1);
});
test('30.4.2 • revalidação impede gravação se autoridade mudar durante a edição',async()=>{
  const fixture=database();let calls=0;
  const verify=async()=>++calls===1?context:{...context,allow:key=>key!=='order.delivery'};
  await assert.rejects(workStore(fixture.connections,context,fixture.db,access).save(promotion,verify),{status:403});
  assert.equal(fixture.writes.length,0);
});
test('30.4.2 • fila serializa a mesma pessoa e libera mesmo após falha',async()=>{
  const sequence=[];let unlock;
  const gate=new Promise(resolve=>{unlock=resolve;});
  const first=withPersonAccess(scope.company,id,async()=>{sequence.push('first');await gate;throw Error('fixture');});
  const failure=assert.rejects(first,/fixture/);
  const second=withPersonAccess(scope.company,id,async()=>{sequence.push('second');});
  await withPersonAccess(scope.company,operator,async()=>{sequence.push('other');});
  assert.deepEqual(sequence,['first','other']);
  unlock();await failure;await second;
  assert.deepEqual(sequence,['first','other','second']);
});

// EN: Test the actual authentication service using fictional accounts in memory.
// PT: Testar o serviço de autenticação real com contas fictícias em memória.
async function authFixture() {
  const password='Fixture!123'+randomUUID();
  const passwordHash=await hashPassword(password);
  const records=new Map([['owner',{_id:'owner',actor:operator,company:scope.company,units:[scope.unit],
    access:[{unit:scope.unit,roles:['owner'],grants:[],denials:['order.dineIn'],custom:[]}],
    active:true,member:true,revision:randomUUID(),sessions:[],failures:[],passwordHash}],
    ['employee',{...structuredClone(managed),revision:randomUUID(),sessions:[],failures:[],passwordHash}]]);
  let actions=added;
  const accounts={async byName(name){return structuredClone(records.get(name));},
    async byToken(hash){return structuredClone([...records.values()].find(a=>a.sessions.some(s=>s.hash===hash)));},
    async byActor(actor){return structuredClone([...records.values()].filter(a=>a.actor===actor));},
    async save(record,revision){if(records.get(record._id)?.revision!==revision)return false;records.set(record._id,structuredClone(record));return true;}};
  const auth=createAuth({...scope,accounts,trail,devices:{async check(_device,_session,_touch,browser){if(browser)browser.id='fixture';return 'generation';}},
    resolveJobRights:async()=>actions,write(){}});
  const target=async(_ctx,targetId,action)=>({id:targetId,company:scope.company,unit:scope.unit,username:'employee',action});
  const {token}=await auth.login({username:'owner',password});
  return {auth,password,token,target,records,setActions:next=>{actions=next;}};
}
test('30.4.2 • serviço recusa reset comercial mesmo se adaptador aceitar e não altera credenciais',async()=>{
  const f=await authFixture();const before=structuredClone(f.records.get('employee'));
  await assert.rejects(f.auth.manageAccount(f.token,undefined,{id,action:'resetPassword'},f.target),{status:403});
  assert.deepEqual(f.records.get('employee'),before);
});
test('30.4.2 • serviço usa direitos atuais, revoga sessões, reativa e encerra sem restaurar credenciais',async()=>{
  const f=await authFixture();const employee=await f.auth.login({username:'employee',password:f.password});
  const manage=action=>f.auth.manageAccount(f.token,undefined,{id,action},f.target);
  assert.equal(await f.auth.authorize(employee.token,'order.delivery',scope),'allow');
  f.setActions(grants);await assert.rejects(manage('suspend'),{status:403});
  f.setActions(added);await manage('suspend');
  await assert.rejects(f.auth.session(employee.token),{status:401});
  await manage('reactivate');await assert.rejects(f.auth.session(employee.token),{status:401});
  const again=await f.auth.login({username:'employee',password:f.password});
  await manage('revokeSessions');await assert.rejects(f.auth.session(again.token),{status:401});
  await manage('terminate');
  const record=f.records.get('employee');assert.equal(record.member,false);assert.equal(record.active,false);
  assert.equal(record.passwordHash,undefined);assert.deepEqual(record.sessions,[]);
});

test('30.5 • revisar, somar, retirar funções e manter credenciais intactas',async()=>{
  const f=database({entries:[jobs[0],{...jobs[1],actions:[...added,...grants]}]});
  const store=workStore(f.connections,context,f.db,access);
  const save=(revision,jobIds)=>store.save({id,revision,value:{kind:'CLT',start:'2026-12-18',jobIds}},async()=>context);
  assert.equal((await store.view(id)).review,true);
  await save(3,[extra,primary]);
  assert.equal((await store.view(id)).review,false);
  assert.deepEqual(await resolve(f),[...added,...grants].sort());
  assert.deepEqual((await store.accountJob(id)).jobs.map(j=>j.id).sort(),[primary,extra].sort());
  await save(4,[primary]);
  assert.deepEqual(await resolve(f),grants);
  await save(5,[]);
  assert.deepEqual(await resolve(f),[]);
  await assert.rejects(store.accountJob(id),{status:422});
  assert.equal(f.writes.length,3);
  assert.equal(f.writes[0].record.type,'assignment');
});
test('30.5 • negar autoatribuição, delegação insuficiente e seleção duplicada',async()=>{
  const value={kind:'CLT',start:'2026-12-18',jobIds:[primary,extra]};
  for (const [ctx,flags,payload,status] of [
    [{...context,actor:id},access,value,403],
    [{...context,allow:key=>key!=='order.delivery'},access,value,403],
    [context,{...access,multiple:false},value,403],
    [context,access,{...value,jobIds:[primary,primary]},422],
    [context,access,{...value,jobIds:[randomUUID()]},422],
    [context,access,{...value,grants:['access.edit']},422],
  ]) {
    const f=database();
    await assert.rejects(workStore(f.connections,ctx,f.db,flags).save({id,revision:3,value:payload},async()=>ctx),{status});
    assert.equal(f.writes.length,0);
  }
});
test('30.5 • ordem indiferente, funções inativas ignoradas e falha fechada',async()=>{
  const link={...assignment,cumulative:true};
  assert.deepEqual(await resolve(database({link})),[...added,...grants].sort());
  assert.deepEqual(await resolve(database({link:{...link,primary:extra,extra:[primary]}})),[...added,...grants].sort());
  assert.deepEqual(await resolve(database({link,entries:[{...jobs[0],active:false},jobs[1]]})),added);
  await assert.rejects(resolve(database({link,entries:[jobs[0],{...jobs[1],actions:['access.edit']}]})),{status:503});
  await assert.rejects(resolve(database({link:{...link,extra:[primary]}})),{status:503});
});
test('30.5 • veto prevalece na soma e retirada vale na sessão corrente',async()=>{
  const f=await authFixture();
  f.records.get('employee').access[0].denials=['order.delivery'];
  f.setActions([...grants,...added]);
  const {token}=await f.auth.login({username:'employee',password:f.password});
  assert.equal(await f.auth.authorize(token,'order.delivery',scope),'deny');
  assert.equal(await f.auth.authorize(token,'order.dineIn',scope),'allow');
  f.setActions([]);
  assert.equal(await f.auth.authorize(token,'order.dineIn',scope),'deny');
});
