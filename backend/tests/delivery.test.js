/* ERP COMPANY — FOODMANAGER
 * @file tests/delivery.test.js
 * @module Delivery
 * @layer Tests
 * @description EN: Domain, stream and access regression / PT: Domínio, sequência e regressão de acesso
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Delivery tests / Testes de Delivery
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {actions,regionChange,minimumChange,initialMinimum,regionValue,rightsOf} from '../src/delivery/model.js';
import {deliveryStore,collections} from '../src/delivery/repository.js';
import {mountDelivery} from '../src/delivery/routes.js';
import {evaluate,allowedPages} from '../src/auth/authorization.js';
import {permission} from '../src/auth/permissions.js';
import {entry} from '../src/core/audit/sanitizer.js';
const allowed={allow:()=>true};
const region={name:'Bairro QA',sub:'Rua QA',feeCents:725,active:true};
const draft={id:null,revision:0,value:region,confirmDuplicate:false,confirmFee:false};
const empty=()=>({revision:0,regions:[]});
const fails=(fn,status)=>assert.throws(fn,{status});
const rejects=(fn,status)=>assert.rejects(fn,{status});
const first=()=>regionChange(empty(),draft,allowed);
const snap=old=>({revision:1,regions:[old.to]});
const patch=(old,value,flags={})=>({...draft,id:old.id,revision:1,value:{...region,...value},...flags});
const veto=key=>({allow:a=>a!==actions[key]});
test('43.3 • permissões usam IDs aprovados e não concedem acesso individual',()=>{
  const ids={create:196,edit:197,status:198,define:199,fee:200,read:201,minimum:207};
  for(const [k,v] of Object.entries(ids)){assert.equal(permission(actions[k]).id,v);if(k==='read'){assert.equal(permission(actions[k]).delegate,true);assert.equal(permission(actions[k]).jobOnly,true)}else assert.notEqual(permission(actions[k]).delegate,true)}
  for(const role of ['owner','manager','supervisor','reception','attendant','production','courier','technicalAdmin']){
    const company='alpha',unit='u',account={actor:'a',company,units:[unit],active:true,member:true,access:[{unit,roles:[role],grants:Object.values(actions),denials:[],custom:[Object.values(actions)]}]};
    const read=['owner','manager','supervisor','reception'].includes(role),write=['owner','manager'].includes(role);
    assert.equal(allowedPages(account,company,unit).includes('delivery-admin'),read);
    for(const [k,a] of Object.entries(actions))assert.equal(evaluate(account,company,unit,a,{company,unit}), (k==='read'?read:write)?'allow':'deny');
    assert.equal(evaluate(account,company,unit,actions.read,{company,unit:'other'}),'deny');
    const managed={...account,managedAccount:true,access:[{unit,roles:[],grants:[actions.read],denials:[],custom:[]}]};assert.equal(evaluate(managed,company,unit,actions.read,{company,unit}),'allow');assert.equal(evaluate(managed,company,unit,actions.create,{company,unit}),'deny');
  }
});
test('43.3 • tipos estritos e nenhuma chave de escopo ou de auditoria na entrada',()=>{
  for(const value of [{...region,feeCents:1.5},{...region,feeCents:'725'},{...region,feeCents:-1},{...region,feeCents:1e9},{...region,active:1},{...region,name:' '},{...region,name:'a\u0000b'},{...region,sub:'x'.repeat(121)},{...region,company:'beta'}])assert.equal(regionValue(value),false);
  fails(()=>regionChange(empty(),{...draft,unit:'other'},allowed),422);
  fails(()=>regionChange(empty(),{...draft,id:'invalid'},allowed),422);
});
test('43.3 • taxa zero, normalização, UUID e criação sem mutação',()=>{
  const input={...draft,value:{...region,name:'  Região   Sul ',feeCents:0}};const change=regionChange(empty(),input,allowed);
  assert.equal(change.to.name,'Região Sul');assert.equal(change.to.feeCents,0);assert.equal(change.id,change.to.id);assert.equal(change.from,null);assert.equal(change.type,'create');assert.equal(input.value.name,'  Região   Sul ');
});
test('43.3 • criação exige leitura, cadastro, taxa inicial e situação inativa independente',()=>{
  for(const k of ['read','create','define'])fails(()=>regionChange(empty(),draft,veto(k)),403);
  fails(()=>regionChange(empty(),{...draft,value:{...region,active:false}},veto('status')),403);
});
test('43.3 • edição separa mudança de nome, valor e situação',()=>{
  const old=first();for(const [k,value] of [['edit',{name:'Outro'}],['fee',{feeCents:100}],['status',{active:false}]])fails(()=>regionChange(snap(old),patch(old,value,{confirmFee:true}),veto(k)),403);
  fails(()=>regionChange(snap(old),patch(old,{}),{allow:a=>a===actions.read}),403);
  assert.equal(regionChange(snap(old),patch(old,{}),allowed),null);
});
test('43.3 • duplicidade normalizada exige confirmação, preserva identidade',()=>{
  const old=first(),input={...draft,revision:1,value:{...region,name:' bairro   QA '}};
  fails(()=>regionChange(snap(old),input,allowed),422);const c=regionChange(snap(old),{...input,confirmDuplicate:true},allowed);assert.notEqual(c.id,old.id);
});
test('43.3 • taxa confirmada, inativação e reativação preservam antes/depois',()=>{
  const old=first();fails(()=>regionChange(snap(old),patch(old,{feeCents:900}),allowed),422);
  const change=regionChange(snap(old),patch(old,{feeCents:900,active:false},{confirmFee:true}),allowed);assert.equal(change.from.feeCents,725);assert.equal(change.to.feeCents,900);assert.equal(change.to.active,false);assert.equal(change.id,old.id);
  const next=regionChange({revision:2,regions:[change.to]}, {...patch(old,{feeCents:900,active:true}),revision:2},allowed);assert.equal(next.id,old.id);assert.equal(next.from.active,false);
});
test('43.3 • revisão antiga e identificador inexistente não gravam',()=>{
  fails(()=>regionChange({revision:2,regions:[]},draft,allowed),409);fails(()=>regionChange(empty(),{...draft,id:randomUUID()},allowed),404);
});
test('43.3 • mínimo opcional usa centavos e exige autorização e revisão',()=>{
  const s={revision:0,minimum:initialMinimum()},input={revision:0,value:{enabled:true,cents:3000}};
  fails(()=>minimumChange(s,input,veto('minimum')),403);fails(()=>minimumChange(s,{...input,revision:1},allowed),409);fails(()=>minimumChange(s,{...input,value:{enabled:true,cents:0}},allowed),422);
  const c=minimumChange(s,input,allowed);assert.deepEqual(c.to,{enabled:true,cents:3000});assert.deepEqual(minimumChange({revision:1,minimum:c.to},{revision:1,value:{enabled:false,cents:0}},allowed).to,{enabled:false,cents:3000});assert.equal(minimumChange(s,{revision:0,value:{enabled:false,cents:100}},allowed),null);
});
// EN: In-memory test double enforces the Mongo _id constraint, never claims real Mongo execution.
// PT: Dublê em memória aplica unicidade _id; não comprova execução Mongo real.
function fixture(){
  const dbs=new Map(),published=[],staged=[];
  const map=(company,collection)=>{const k=JSON.stringify([company,collection]);if(!dbs.has(k))dbs.set(k,new Map());return dbs.get(k)};
  const connections={getDatabase:async company=>({collection:name=>({find(filter){const rows=[...map(company,name).values()].filter(r=>r.company===filter.company&&r.labUnit===filter.labUnit&&(!filter.unit||r.unit===filter.unit)&&r._id>=filter._id.$gte&&r._id<filter._id.$lt).sort((a,b)=>a._id.localeCompare(b._id));return {sort(){return this},async *[Symbol.asyncIterator](){yield*structuredClone(rows)}}},async insertOne(doc,options){assert.deepEqual(options.writeConcern,{w:'majority',j:true});const m=map(company,name);if(m.has(doc._id))throw Object.assign(Error('duplicate'),{code:11000});m.set(doc._id,structuredClone(doc))}})})};
  const ctx={company:'alpha',unit:'u',actor:'a',operator:'owner-qa',deviceId:'d',labUnit:null,allow:()=>true,trail:{async stage(doc,event,facts,critical){assert.equal(critical,true);const row=entry(doc.company,doc.unit,doc.at,event,facts);(doc.auditPending??=[]).push(row);staged.push(row);return row},async publish(source,doc,row){published.push({source,doc,row})},async record(){}}};
  return {connections,ctx,map,published,staged};
}
test('43.3 • histórico atômico, reabertura, conflito de revisão e auditoria',async()=>{
  const f=fixture(),s=deliveryStore(f.connections,f.ctx,'regions'),a=first(),b=first();
  const result=await Promise.allSettled([s.append(1,a,async()=>{}),s.append(1,b,async()=>{})]);assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(result.find(r=>r.status==='rejected').reason.status,409);
  const load=await deliveryStore(f.connections,f.ctx,'regions').load();assert.equal(load.revision,1);assert.equal(load.regions.length,1);assert.equal(load.history[0].actor,'a');assert.equal(load.history[0].operator,'owner-qa');assert.equal(f.published.length,1);assert.equal(f.staged.length,2);
  const row=load.regions[0],c=regionChange(load,{...draft,id:row.id,revision:1,value:{...region,feeCents:900},confirmFee:true},allowed);await s.append(2,c,async()=>{});const next=await s.load();assert.equal(next.history[0].from.feeCents,725);assert.equal(next.history[0].to.feeCents,900);
});
test('43.3 • falha de auditoria ou revogação imediatamente antes de gravar bloqueiam escrita',async()=>{
  const f=fixture(),s=deliveryStore(f.connections,f.ctx,'regions');await rejects(()=>s.append(1,first(),async()=>{throw Object.assign(Error(),{status:403})}),403);assert.equal((await s.load()).revision,0);
  const blocked=deliveryStore(f.connections,{...f.ctx,trail:{...f.ctx.trail,stage:async()=>{throw Object.assign(Error(),{status:503})}}},'regions');await rejects(()=>blocked.append(1,first(),async()=>{}),503);assert.equal((await s.load()).revision,0);
});
test('43.3 • isolamento de empresa, unidade e laboratório; mínimo é por empresa',async()=>{
  const f=fixture(),s=deliveryStore(f.connections,f.ctx,'regions'),m=deliveryStore(f.connections,f.ctx,'minimum');await s.append(1,first(),async()=>{});await m.append(1,minimumChange(await m.load(),{revision:0,value:{enabled:true,cents:3500}},allowed),async()=>{});
  for(const patch of [{unit:'other'},{company:'beta'},{labUnit:'lab'}])assert.equal((await deliveryStore(f.connections,{...f.ctx,...patch},'regions').load()).revision,0);
  assert.equal((await deliveryStore(f.connections,{...f.ctx,unit:'other'},'minimum').load()).minimum.cents,3500);
  for(const patch of [{company:'beta'},{labUnit:'lab'}])assert.deepEqual((await deliveryStore(f.connections,{...f.ctx,...patch},'minimum').load()).minimum,initialMinimum());
});
test('43.3 • sequência corrompida falha fechada, sem projetar estado parcial',async()=>{
  const f=fixture(),s=deliveryStore(f.connections,f.ctx,'regions');await s.append(1,first(),async()=>{});const map=f.map('alpha',collections.regions);map.values().next().value.revision=2;await rejects(()=>s.load(),503);
});
test('43.3 • histórico mantém eventos e limita somente projeção a 100',async()=>{
  const f=fixture(),s=deliveryStore(f.connections,f.ctx,'regions');for(let i=0;i<101;i++){const data=await s.load();const c=regionChange(data,{...draft,revision:i,value:{...region,name:'Região '+i}},allowed);await s.append(i+1,c,async()=>{})}const view=await s.load();assert.equal(view.regions.length,101);assert.equal(view.history.length,100);assert.equal(f.map('alpha',collections.regions).size,101);assert.equal(view.history[0].revision,101);
});
test('43.3 • contrato HTTP utiliza escopo de sessão e projeção de histórico restrita',async()=>{
  const f=fixture(),routes=new Map();const app={get:(p,...handlers)=>routes.set('GET '+p,handlers),post:(p,...handlers)=>routes.set('POST '+p,handlers)};
  let ctx=f.ctx;const auth={async deliveryContext(_t,_d,required){if(!required.every(a=>ctx.allow(a)))throw Object.assign(Error(),{status:403});return ctx}};
  mountDelivery(app,{connections:f.connections,auth,guard:(_q,_r,next)=>next(),handle:fn=>fn,readToken:()=>''});
  async function call(method,path,body){let out;const req={body},res={locals:{device:'d'},status(){return this},json(payload){out=payload;return payload}};for(const handler of routes.get(method+' /api/v1/delivery/regions'+path)){if(handler.length===3)await new Promise((resolve,reject)=>handler(req,res,e=>e?reject(e):resolve()));else await handler(req,res)}return out.data}
  assert.equal((await call('GET','')).regionRevision,0);assert.equal((await call('POST','',draft)).history.length,1);
  ctx={...f.ctx,allow:a=>a===actions.read};const view=await call('GET','');assert.equal(view.regions.length,1);assert.deepEqual(view.history,[]);assert.equal(view.rights.create,false);await rejects(()=>call('POST','',{...draft,revision:1}),403);await rejects(()=>call('POST','/minimum',{revision:0,value:{enabled:true,cents:300}}),403);await rejects(()=>call('POST','',{...draft,revision:1,company:'beta'}),422);
});
