/* ERP COMPANY — FOODMANAGER
 * @file tests/products.test.js
 * @module Products
 * @layer Tests
 * @description EN: Product rules and repository contracts / PT: Regras de produto e contratos do repositório
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | TEST | Price confirmation and persistence scenarios / Cenários de confirmação e persistência de preços
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Extra invariants and shared sequence tests / Testes de invariantes de acréscimos e sequência compartilhada
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | TEST | Product foundation / Fundação de produtos
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createProduct,editProduct,changeStatus,prepareFilling,protectCategory,productRights,createExtra,editExtra,changeExtraStatus,extraRights,menuRights,prepareAvailability,eligibleNextShift} from '../src/products/model.js';
import {productsStore,reserveCode,extrasStore,menuStore} from '../src/products/repository.js';
import {catalogStore} from '../src/catalogs/repository.js';
import {evaluate} from '../src/auth/authorization.js';
import {entry} from '../src/core/audit/sanitizer.js';
import {mountProducts} from '../src/products/routes.js';
import {sessionGuard} from '../src/auth/routes.js';

const root={type:'product_category',id:randomUUID(),name:'Salgados',parentId:'',active:true};
const child={...root,id:randomUUID(),name:'Tradicionais',parentId:root.id};
const drink={...root,id:randomUUID(),name:'Bebidas'};
const filling={type:'product_filling',id:randomUUID(),name:'Carne',active:true};
const state={entries:[root,child,drink],fillings:[filling],products:[]};
const value={name:'  Pastel de carne ',description:'Exemplo',categoryId:root.id,subcategoryId:child.id,
  fillingId:filling.id,kind:'prepared',beverage:null,priceCents:1400};
const edit=value=>{const {priceCents,...rest}=value;return rest;};
const allow=()=>true;
const rights=productRights(allow);

test('31.1 • nome normalizado, centavos, código e identidade permanentes',()=>{
  const p=createProduct(state,value,99);
  assert.equal(p.name,'Pastel de carne');assert.equal(p.code,99);assert.equal(p.priceCents,1400);
  assert.equal(p.active,true);assert.equal(p.saleUnit,'unit');assert.equal(p.availability,'pending');
  const next=editProduct(state,p,edit({...value,name:'Carne com queijo'}),rights);
  assert.equal(next.id,p.id);assert.equal(next.code,p.code);assert.equal(next.priceCents,p.priceCents);
});
test('31.1 • preço positivo exato; campos extras, escopo e código não confiáveis recusados',()=>{
  for(const patch of [{priceCents:0},{priceCents:-1},{priceCents:1.25},{priceCents:'1400'},{priceCents:Infinity},
    {priceCents:Number.MAX_SAFE_INTEGER+1},{id:randomUUID()},{code:1},{company:'beta'},{unit:'foreign'},
    {active:false},{availability:'available'},{name:''},{name:'x\u0000'},{description:'x'.repeat(501)}])
    assert.throws(()=>createProduct(state,{...value,...patch},1),{status:422});
  const p=createProduct(state,value,1);
  for(const patch of [{priceCents:1600},{code:9},{id:p.id},{revision:4},{createdBy:'operator'}])
    assert.throws(()=>editProduct(state,p,{...edit(value),...patch},rights),{status:422});
});
test('31.1 • categoria e subcategoria ativas, raiz e recheio do escopo',()=>{
  for(const patch of [{categoryId:child.id},{categoryId:randomUUID()},{subcategoryId:drink.id},
    {categoryId:drink.id},{fillingId:randomUUID()},{fillingId:root.id}])
    assert.throws(()=>createProduct(state,{...value,...patch},1),{status:422});
  assert.throws(()=>createProduct({...state,entries:[{...root,active:false},child]},value,1),{status:422});
  assert.throws(()=>createProduct({...state,fillings:[{...filling,active:false}]},value,1),{status:422});
  assert.equal(createProduct(state,{...value,subcategoryId:null,fillingId:null},1).fillingId,null);
});
test('31.1 • bebida exige marca, sabor e volume; classificação independe do nome da categoria',()=>{
  const v={...value,categoryId:drink.id,subcategoryId:null,fillingId:null,kind:'beverage',
    beverage:{brand:'Marca QA',flavor:'Original',volume:'350 ml'}};
  const p=createProduct({...state,entries:[root,child,{...drink,name:'Refrigerantes frios'}]},v,1);
  assert.deepEqual(p.beverage,v.beverage);
  for(const patch of [{beverage:null},{fillingId:filling.id},{beverage:{...v.beverage,volume:''}},{beverage:{...v.beverage,extra:'x'}}])
    assert.throws(()=>createProduct(state,{...v,...patch},1),{status:422});
  assert.throws(()=>createProduct(state,{...value,beverage:v.beverage},1),{status:422});
  assert.equal(createProduct(state,{...value,kind:'other',fillingId:null},1).kind,'other');
});
test('31.1 • vetos independentes para edição e classificação',()=>{
  const p=createProduct(state,value,1);
  assert.throws(()=>editProduct(state,p,edit({...value,name:'Novo'}),{...rights,edit:false}),{status:403});
  assert.throws(()=>editProduct(state,p,edit({...value,subcategoryId:null}),{...rights,classify:false}),{status:403});
  assert.equal(editProduct(state,p,edit({...value,name:'Novo'}),{...rights,classify:false}).name,'Novo');
  assert.equal(editProduct(state,p,edit({...value,subcategoryId:null}),{...rights,edit:false}).subcategoryId,null);
  assert.throws(()=>editProduct(state,p,edit(value),rights),{status:409});
});
test('31.1 • inativação conserva identidade; reativação valida referências e não libera venda',()=>{
  const p=createProduct(state,value,1),off=changeStatus(state,p,false);
  assert.equal(off.code,p.code);assert.equal(off.id,p.id);assert.equal(off.priceCents,p.priceCents);
  assert.equal(off.active,false);assert.throws(()=>changeStatus(state,off,false),{status:409});
  assert.throws(()=>changeStatus({...state,fillings:[]},off,true),{status:422});
  assert.equal(changeStatus(state,off,true).availability,'pending');
});
test('31.1 • proteger categoria e recheio usados por produtos ativos',()=>{
  const p=createProduct(state,value,1),used={...state,products:[p]};
  for(const c of [root,child]) assert.throws(()=>protectCategory(used.products,{record:{...c,active:false}}),{status:409});
  assert.throws(()=>prepareFilling(used,filling.id,{name:'Carne',active:false}),{status:409});
  assert.throws(()=>prepareFilling(used,null,{name:'cÁrne',active:true}),{status:409});
  assert.throws(()=>prepareFilling(used,randomUUID(),{name:'Carne',active:true}),{status:404});
  const off={...used,products:[{...p,active:false}]};
  assert.equal(prepareFilling(off,filling.id,{name:'Carne',active:false}).action,'disabled');
  assert.doesNotThrow(()=>protectCategory(off.products,{record:{...root,active:false}}));
});
test('31.1 • matriz real: proprietário e gestor; nenhum poder implícito a outros perfis',()=>{
  const ctx=(role,denials=[])=>{const a={actor:'qa',company:'alpha',active:true,member:true,units:['unit'],
    access:[{unit:'unit',roles:[role],grants:[],custom:[],denials}]};return action=>evaluate(a,'alpha','unit',action,{company:'alpha',unit:'unit'})==='allow';};
  for(const role of ['owner','manager']) assert.ok(Object.values(productRights(ctx(role))).every(Boolean));
  for(const role of ['supervisor','reception','attendant','production','courier','technicalAdmin']) assert.ok(Object.values(productRights(ctx(role))).every(v=>!v));
  assert.equal(productRights(ctx('manager',['product.initialPrice'])).create,false);
  assert.equal(productRights(ctx('owner',['product.enable'])).enable,false);
  assert.equal(productRights(ctx('manager',['product.edit'])).classify,true);
});
test('31.1 • auditoria não expõe nome, preço, descrição ou credenciais',()=>{
  for(const event of ['product.created','product.edited','product.disabled','product.enabled','product.filling.created','product.filling.edited','product.filling.disabled','product.filling.enabled']){
    const audit=entry('alpha','qa',1,event,{actor:'owner',target:'product',historyIndex:1,name:'Secret',priceCents:1400,password:'Secret'});
    assert.equal(audit.event,event);assert.equal(audit.target,'product');assert.equal(audit.historyIndex,1);assert.ok(!JSON.stringify(audit).includes('Secret'));assert.ok(!('priceCents' in audit));
  }
});

// EN: In-memory Mongo contract double, not a real MongoDB integration test.
// PT: Dublê do contrato Mongo em memória, não teste de integração MongoDB real.
function fakeDatabase(){
  const tables=new Map();
  const path=(r,key)=>key.split('.').reduce((v,k)=>v?.[k],r);
  const match=(r,q)=>Object.entries(q).every(([k,v])=>{const a=path(r,k);return v&&typeof v==='object'?
    Object.entries(v).every(([op,x])=>op==='$gte'?a>=x:op==='$lt'?a<x:op==='$nin'?!x.includes(a):op==='$in'?x.includes(a):false):v===null?a==null:a===v;});
  const duplicate=()=>Object.assign(Error('duplicate'),{code:11000});
  const db={collection(name){if(!tables.has(name))tables.set(name,[]);const rows=tables.get(name);
    return {createIndex:async()=>{},findOne:async q=>structuredClone(rows.find(r=>match(r,q))??null),
      find(q){let data=rows.filter(r=>match(r,q));const cursor={sort(order){data.sort((a,b)=>Object.values(order)[0]*(a._id>b._id?1:a._id<b._id?-1:0));return cursor;},limit(n){data=data.slice(0,n);return cursor;},toArray:async()=>structuredClone(data),async *[Symbol.asyncIterator](){yield*structuredClone(data);}};return cursor;},
      insertOne:async doc=>{if(rows.some(r=>r._id===doc._id))throw duplicate();if(name==='catalogs_v1'&&['product','product_extra'].includes(doc.record.type)&&doc.action==='created'&&rows.some(r=>['product','product_extra'].includes(r.record.type)&&r.action==='created'&&r.company===doc.company&&(r.labUnit??null)===(doc.labUnit??null)&&r.record.code===doc.record.code))throw duplicate();rows.push(structuredClone(doc));},
      findOneAndUpdate:async(q,update)=>{const row=rows.find(r=>match(r,q));if(!row)return null;row.last+=update.$inc.last;return structuredClone(row);}};
  }};return {db,tables};
}
function fixture(){
  const alpha=fakeDatabase(),beta=fakeDatabase();const databases={alpha:alpha.db,beta:beta.db};
  const connections={getDatabase:async c=>databases[c]};const events=[];
  const trail={stage:async(doc,event,facts)=>{events.push(['stage',event,facts]);return{};},publish:async(_source,_doc)=>events.push(['publish']),record:async()=>events.push(['denied'])};
  const ctx={company:'alpha',unit:'unitA',actor:'qa',deviceId:'dev',labUnit:'lab1',allow,trail};
  return {connections,ctx,alpha,beta,events,verify:async()=>ctx};
}
async function seed(f,ctx=f.ctx){
  const store=catalogStore(f.connections,ctx);
  await store.append(1,{record:root,action:'created'},async()=>ctx);
  await store.append(2,{record:child,action:'created'},async()=>ctx);
  await store.append(3,{record:filling,action:'created'},async()=>ctx);
  return productsStore(f.connections,ctx);
}
test('31.1 • reabrir repositório, revisão única, sem produtos/recheios na projeção genérica',async()=>{
  const f=fixture(),store=await seed(f);
  const made=await store.create({revision:3,value},f.verify);const p=made.rows[0];
  assert.equal(p.code,1);assert.equal(made.revision,4);
  const general=await catalogStore(f.connections,f.ctx).load();
  assert.deepEqual(general.entries.map(e=>e.type),['product_category','product_category']);
  assert.equal(general.products.length,1);assert.equal(general.fillings.length,1);
  assert.deepEqual(await catalogStore(f.connections,f.ctx).history(p.id),[]);
  const reopened=productsStore(f.connections,f.ctx);
  assert.equal((await reopened.view(f.verify)).rows[0].id,p.id);
  assert.equal((await reopened.edit(p.id,{revision:4,value:edit({...value,name:'Carne com queijo'})},f.verify)).rows[0].priceCents,1400);
  assert.equal((await reopened.status(p.id,{revision:5,active:false},f.verify)).rows[0].active,false);
  assert.equal((await reopened.status(p.id,{revision:6,active:true},f.verify)).rows[0].active,true);
  assert.ok(f.events.some(e=>e[1]==='product.created'));assert.ok(f.events.some(e=>e[1]==='product.edited'));
});
test('31.1 • dois cadastros simultâneos e lacuna jamais reutilizada',async()=>{
  const f=fixture(),store=await seed(f);
  const results=await Promise.allSettled([store.create({revision:3,value},f.verify),store.create({revision:3,value},f.verify)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);
  const first=(await store.view(f.verify)).rows[0];
  const made=await store.create({revision:4,value:{...value,name:'Outro'}},f.verify);
  assert.equal(made.rows.at(-1).code,3);assert.ok(first.code===1||first.code===2);
});
test('31.1 • contador único por empresa, isolamento por laboratório e leitura por unidade',async()=>{
  const f=fixture(),store=await seed(f);const p=(await store.create({revision:3,value},f.verify)).rows[0];
  const ctxB={...f.ctx,unit:'unitB'},b=await seed(f,ctxB),verifyB=async()=>ctxB;
  assert.equal((await b.create({revision:3,value},verifyB)).rows[0].code,2);
  await assert.rejects(b.status(p.id,{revision:4,active:false},verifyB),{status:404});
  for(const ctx of [{...f.ctx,company:'beta'},{...f.ctx,unit:'unitC',labUnit:'lab2'}]){
    const s=await seed(f,ctx);assert.equal((await s.create({revision:3,value},async()=>ctx)).rows[0].code,1);
  }
  assert.equal((await store.view(f.verify)).rows.length,1);
});
test('31.1 • sequência cresce naturalmente 99→100, contador perdido bloqueia',async()=>{
  const f=fixture();const codes=await Promise.all(Array.from({length:100},()=>reserveCode(f.connections,f.ctx)));
  assert.deepEqual(codes.sort((a,b)=>a-b),Array.from({length:100},(_,i)=>i+1));
  const store=await seed(f);await store.create({revision:3,value},f.verify);
  f.alpha.tables.get('product_sequences_v1').splice(0);
  await assert.rejects(reserveCode(f.connections,f.ctx),{status:503});
});
test('31.1 • disputa de categoria com produto usa a mesma chave de revisão',async()=>{
  const f=fixture(),store=await seed(f);const catalogs=catalogStore(f.connections,f.ctx);
  const stale=await catalogs.load();const disabled={record:{...child,active:false},action:'disabled'};
  protectCategory(stale.products,disabled);
  const outcomes=await Promise.allSettled([store.create({revision:3,value},f.verify),catalogs.append(4,disabled,f.verify)]);
  assert.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);assert.equal(outcomes.find(r=>r.status==='rejected').reason.status,409);
  const current=await catalogs.load();
  if(current.products.length) assert.throws(()=>protectCategory(current.products,disabled),{status:409});
  else await assert.rejects(store.create({revision:4,value},f.verify),{status:422});
});
test('31.1 • falha de auditoria ou revalidação impede persistência; não reutiliza reserva',async()=>{
  const f=fixture(),store=await seed(f);const original=f.ctx.trail.stage;
  f.ctx.trail.stage=async()=>{throw Error('audit');};
  await assert.rejects(store.create({revision:3,value},f.verify),/audit/);
  f.ctx.trail.stage=original;let calls=0;
  await assert.rejects(store.create({revision:3,value},async()=>{if(++calls===2)throw Error('revoked');return f.ctx;}),/revoked/);
  assert.equal((await store.view(f.verify)).rows.length,0);
  assert.equal((await store.create({revision:3,value},f.verify)).rows[0].code,3);
});

test('31.1 • fronteira HTTP usa contexto de Produtos e revalida autoridade',async()=>{
  const f=fixture();await seed(f);const routes=new Map();
  const app=Object.fromEntries(['get','post','patch'].map(method=>[method,(path,...handlers)=>routes.set(method+' '+path,handlers)]));
  let calls=0,changed=false;const auth={productsContext:async(_token,_device,required)=>{
    assert.ok(required.every(allow));calls++;return {...f.ctx,rights:changed&&calls>=2?'revoked':'initial'};
  }};
  mountProducts(app,{auth,connections:f.connections,guard:(_req,_res,next)=>next(),handle:fn=>fn,readToken:()=>null});
  assert.deepEqual([...routes.keys()],['get /api/v1/products/menu','post /api/v1/products/menu/:id/availability','get /api/v1/products/extras','post /api/v1/products/extras','patch /api/v1/products/extras/:id','post /api/v1/products/extras/:id/status','get /api/v1/products','post /api/v1/products','patch /api/v1/products/:id',
    'post /api/v1/products/:id/status','post /api/v1/products/fillings']);
  async function invoke(route,body){
    const req={body},res={locals:{device:'fake'},status(n){this.code=n;return this;},json(v){this.payload=v;return this;}};
    const handlers=routes.get(route);async function run(i){if(i===handlers.length-1)return handlers[i](req,res);return handlers[i](req,res,error=>{if(error)throw error;return run(i+1);});}
    await run(0);return res;
  }
  await assert.rejects(invoke('post /api/v1/products',{revision:3,value,company:'beta'}),{status:422});
  assert.equal(calls,0);changed=true;
  await assert.rejects(invoke('post /api/v1/products',{revision:3,value}),{status:403});
  assert.equal((await catalogStore(f.connections,f.ctx).load()).products.length,0);
  changed=false;calls=0;
  const response=await invoke('post /api/v1/products',{revision:3,value});
  assert.equal(response.code,201);assert.equal(response.payload.data.rows.length,1);assert.ok(calls>=4);
});
test('31.1 • PATCH exige origem exata; proteção contra consultas com parâmetros preservada',()=>{
  const {guard}=sessionGuard({});const res={locals:{}};
  const req=(method,origin,url='/api/v1/products')=>({method,originalUrl:url,socket:{localPort:8080},get:key=>({Host:'127.0.0.1:8080',Origin:origin}[key])});
  for(const method of ['POST','PATCH']){
    for(const origin of [undefined,'http://localhost:8080','https://other.invalid'])assert.throws(()=>guard(req(method,origin),res,()=>{}),{status:403});
    assert.doesNotThrow(()=>guard(req(method,'http://127.0.0.1:8080'),res,()=>{}));
  }
  assert.throws(()=>guard(req('GET',undefined,'/api/v1/products?code=1'),res,()=>{}),{status:400});
});
test('31.1 • tentativa de edição vedada é auditada e não grava nova revisão',async()=>{
  const f=fixture(),store=await seed(f);const p=(await store.create({revision:3,value},f.verify)).rows[0];
  const denied={...f.ctx,allow:key=>key!=='product.classify'};
  await assert.rejects(productsStore(f.connections,denied).edit(p.id,{revision:4,value:edit({...value,subcategoryId:null})},async()=>denied),{status:403});
  assert.ok(f.events.some(e=>e[0]==='denied'));
  assert.equal((await store.view(f.verify)).revision,4);
});

const extraValue={name:' Queijo QA ',description:'Fictício',priceCents:600};
test('31.3 • extra independent, exact fields, permanent identity and price',()=>{
  const extra=createExtra(extraValue,99);assert.equal(extra.type,'product_extra');assert.equal(extra.name,'Queijo QA');assert.equal(extra.availability,'pending');
  for(const patch of [{name:' '},{name:'a\u0000b'},{description:'a'.repeat(501)},{priceCents:0},{priceCents:-1},{priceCents:1.2},{priceCents:Number.MAX_SAFE_INTEGER+1},{code:1},{company:'beta'},{categoryId:root.id}])assert.throws(()=>createExtra({...extraValue,...patch},1),{status:422});
  const next=editExtra(extra,{name:'Novo',description:''});assert.equal(next.id,extra.id);assert.equal(next.code,99);assert.equal(next.priceCents,600);
  assert.throws(()=>editExtra(extra,{name:'Novo',description:'',priceCents:1}),{status:422});assert.throws(()=>editExtra(extra,{name:extra.name,description:extra.description}),{status:409});
  const off=changeExtraStatus(extra,false);assert.equal(off.active,false);assert.equal(changeExtraStatus(off,true).availability,'pending');assert.throws(()=>changeExtraStatus(off,false),{status:409});
});
test('31.3 • independent defaults, veto and nondelegation',()=>{
  const roleAllow=(role,denials=[])=>action=>evaluate({actor:'qa',company:'alpha',active:true,member:true,units:['unit'],access:[{unit:'unit',roles:[role],grants:['product.extra.create'],custom:[],denials}]},'alpha','unit',action,{company:'alpha',unit:'unit'})==='allow';
  // EN: Test real defaults without synthetic delegation. PT: Testar padrões reais sem delegação sintética.
  for(const role of ['owner','manager'])assert.ok(Object.values(extraRights(roleAllow(role))).every(Boolean));
  for(const role of ['supervisor','reception','attendant','production','courier','technicalAdmin'])assert.ok(Object.values(extraRights(roleAllow(role))).every(v=>!v));
  for(const key of ['product.read','product.extra.read'])assert.ok(Object.values(extraRights(roleAllow('owner',[key]))).every(v=>!v));
  for(const [action,right] of [['create','create'],['initialPrice','create'],['edit','edit'],['disable','disable'],['enable','enable']])assert.equal(extraRights(roleAllow('manager',['product.extra.'+action]))[right],false);
});
test('31.3 • product → extra → product, same revision, distinct projections and audit',async()=>{
  const f=fixture(),products=await seed(f),extras=extrasStore(f.connections,f.ctx);
  const p=(await products.create({revision:3,value},f.verify)).rows[0];
  const e=(await extras.create({revision:4,value:extraValue},f.verify)).rows[0];
  const p2=(await products.create({revision:5,value},f.verify)).rows.at(-1);
  assert.deepEqual([p.code,e.code,p2.code],[1,2,3]);assert.equal((await products.view(f.verify)).rows.length,2);
  const general=await catalogStore(f.connections,f.ctx).load();assert.equal(general.extras.length,1);assert.equal(general.entries.length,2);
  assert.deepEqual(await catalogStore(f.connections,f.ctx).history(e.id),[]);
  const reopened=extrasStore(f.connections,f.ctx);
  const edited=(await reopened.edit(e.id,{revision:6,value:{name:'Novo QA',description:''}},f.verify)).rows[0];assert.equal(edited.code,e.code);assert.equal(edited.priceCents,600);
  assert.equal((await reopened.status(e.id,{revision:7,active:false},f.verify)).rows[0].active,false);
  assert.equal((await reopened.status(e.id,{revision:8,active:true},f.verify)).rows[0].availability,'pending');
  await assert.rejects(products.status(e.id,{revision:9,active:false},f.verify),{status:404});await assert.rejects(reopened.status(p.id,{revision:9,active:false},f.verify),{status:404});
  for(const event of ['created','edited','disabled','enabled']){assert.ok(f.events.some(e=>e[1]==='product.extra.'+event));const a=entry('alpha','qa',1,'product.extra.'+event,{actor:'owner',target:e.id,name:'Secret',priceCents:600});assert.equal(a.event,'product.extra.'+event);assert.ok(!JSON.stringify(a).includes('Secret'));assert.ok(!('priceCents' in a));}
});
test('31.3 • cross-type concurrency, isolation, 99→100 and counter corruption',async()=>{
  const f=fixture(),products=await seed(f),extras=extrasStore(f.connections,f.ctx);
  const other={...f.ctx,unit:'unitB'},otherStore=await seed(f,other),otherExtra=extrasStore(f.connections,other);
  for(let i=0;i<98;i++)await reserveCode(f.connections,f.ctx);
  const [a,b]=await Promise.all([products.create({revision:3,value},f.verify),otherExtra.create({revision:3,value:extraValue},async()=>other)]);
  assert.deepEqual([a.rows[0].code,b.rows[0].code].sort((x,y)=>x-y),[99,100]);
  assert.equal((await otherStore.view(async()=>other)).rows.length,0);assert.equal((await extras.view(f.verify)).rows.length,0);
  const race=await Promise.allSettled([products.create({revision:4,value},f.verify),extras.create({revision:4,value:extraValue},f.verify)]);
  assert.equal(race.filter(r=>r.status==='fulfilled').length,1);assert.equal(race.find(r=>r.status==='rejected').reason.status,409);
  const counter=f.alpha.tables.get('product_sequences_v1')[0];for(const bad of [0,1.5,Number.MAX_SAFE_INTEGER]){counter.last=bad;await assert.rejects(reserveCode(f.connections,f.ctx),{status:503});assert.equal(counter.last,bad);}
  f.alpha.tables.get('product_sequences_v1').splice(0);await assert.rejects(reserveCode(f.connections,other),{status:503});
  const isolated={...f.ctx,labUnit:'lab2',unit:'unitC'};assert.equal((await extrasStore(f.connections,isolated).create({revision:0,value:extraValue},async()=>isolated)).rows[0].code,1);
});
test('31.3 • permission revoked before append and index failure block write',async()=>{
  const f=fixture(),extras=extrasStore(f.connections,f.ctx);let checks=0;
  await assert.rejects(extras.create({revision:0,value:extraValue},async()=>++checks===1?f.ctx:{...f.ctx,allow:k=>k!=='product.extra.create'}),{status:403});
  assert.equal((await extras.view(f.verify)).rows.length,0);
  const before=f.ctx.trail.stage;f.ctx.trail.stage=async()=>{throw Error('audit');};await assert.rejects(extras.create({revision:0,value:extraValue},f.verify),/audit/);f.ctx.trail.stage=before;
  assert.equal((await extras.create({revision:0,value:extraValue},f.verify)).rows[0].code,3);
  const broken=fixture(),original=broken.alpha.db.collection;broken.alpha.db.collection=n=>{const c=original(n);return n==='catalogs_v1'?{...c,createIndex:async(_k,o)=>{if(o.name==='commercial_initial_code')throw Error('unsupported');}}:c;};
  await assert.rejects(extrasStore(broken.connections,broken.ctx).create({revision:0,value:extraValue},broken.verify),{status:503});assert.equal((await extrasStore(broken.connections,broken.ctx).view(broken.verify)).rows.length,0);
});


test('32.1 • atomic price-only and mixed edits, durable previous price and immutable identity',async()=>{
  const f=fixture(),store=await seed(f),p=(await store.create({revision:3,value},f.verify)).rows[0];
  const next=await store.edit(p.id,{revision:4,value:{...edit({...value,name:'Novo QA'}),priceChange:{previousCents:1400,newCents:1600}}},f.verify);
  assert.equal(next.revision,5);assert.equal(next.rows[0].name,'Novo QA');assert.equal(next.rows[0].priceCents,1600);assert.equal(next.rows[0].code,p.code);
  const docs=f.alpha.tables.get('catalogs_v1');assert.equal(docs.length,5);assert.equal(docs[3].record.priceCents,1400);assert.equal(docs[4].action,'priceChanged');assert.deepEqual(docs[4].priceChange,{previousCents:1400,newCents:1600});assert.equal(docs[4].actor,f.ctx.actor);assert.equal(docs[4].record.id,p.id);
  assert.equal((await productsStore(f.connections,f.ctx).view(f.verify)).rows[0].priceCents,1600);assert.equal((await catalogStore(f.connections,f.ctx).history(p.id)).length,0);
  assert.ok(f.events.some(e=>e[1]==='product.priceChanged'));
});
test('32.1 • strict confirmation and no-op, stale revision/price, untrusted fields rejected',async()=>{
  const f=fixture(),store=await seed(f),p=(await store.create({revision:3,value},f.verify)).rows[0];
  for(const priceChange of [{previousCents:1400,newCents:0},{previousCents:1400,newCents:1.1},{previousCents:1400,newCents:Infinity},{previousCents:1400,newCents:1600,actor:'other'},{newCents:1600},null])await assert.rejects(store.edit(p.id,{revision:4,value:{priceChange}},f.verify),{status:422});
  for(const priceChange of [{previousCents:1300,newCents:1600},{previousCents:1400,newCents:1400}])await assert.rejects(store.edit(p.id,{revision:4,value:{priceChange}},f.verify),{status:409});
  await assert.rejects(store.edit(p.id,{revision:3,value:{priceChange:{previousCents:1400,newCents:1600}}},f.verify),{status:409});
  await assert.rejects(store.edit(p.id,{revision:4,value:{priceChange:{previousCents:1400,newCents:1600},code:2}},f.verify),{status:422});
  assert.equal((await store.view(f.verify)).revision,4);
});
test('32.1 • price right independent, veto and revalidation prevent mixed partial writes',async()=>{
  const f=fixture(),store=await seed(f),p=(await store.create({revision:3,value},f.verify)).rows[0];
  const change={priceChange:{previousCents:1400,newCents:1600}},denied={...f.ctx,allow:k=>k!=='product.price'};
  await assert.rejects(productsStore(f.connections,denied).edit(p.id,{revision:4,value:change},async()=>denied),{status:403});
  const onlyPrice={...f.ctx,allow:k=>['product.read','product.price'].includes(k)};
  await assert.rejects(productsStore(f.connections,onlyPrice).edit(p.id,{revision:4,value:{...edit({...value,name:'Vedado'}),...change}},async()=>onlyPrice),{status:403});
  await assert.rejects(store.edit(p.id,{revision:4,value:change},async()=>denied),{status:403});
  assert.equal((await store.view(f.verify)).revision,4);
  assert.equal((await productsStore(f.connections,onlyPrice).edit(p.id,{revision:4,value:change},async()=>onlyPrice)).rows[0].priceCents,1600);
});
test('32.1 • extras isolated, concurrent price revisions and no sequence allocation',async()=>{
  const f=fixture(),products=await seed(f),extras=extrasStore(f.connections,f.ctx),p=(await products.create({revision:3,value},f.verify)).rows[0],e=(await extras.create({revision:4,value:extraValue},f.verify)).rows[0];
  const priceChange={previousCents:600,newCents:750};
  const denied={...f.ctx,allow:k=>k!=='product.extra.price'};
  await assert.rejects(extrasStore(f.connections,denied).edit(e.id,{revision:5,value:{priceChange}},async()=>denied),{status:403});
  await assert.rejects(extras.edit(p.id,{revision:5,value:{priceChange}},f.verify),{status:404});
  const results=await Promise.allSettled([extras.edit(e.id,{revision:5,value:{priceChange}},f.verify),products.edit(p.id,{revision:5,value:{priceChange:{previousCents:1400,newCents:1550}}},f.verify)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);assert.equal(results.find(x=>x.status==='rejected').reason.status,409);
  assert.equal(f.alpha.tables.get('product_sequences_v1')[0].last,2);assert.equal((await extras.view(f.verify)).revision,6);
});
test('32.1 • explicit matrix rights and sanitized technical audit',()=>{
  for(const role of ['owner','manager','supervisor','reception']){
    const allowFor=(denials=[])=>k=>evaluate({actor:'qa',company:'alpha',active:true,member:true,units:['unit'],access:[{unit:'unit',roles:[role],grants:['product.price','product.extra.price'],custom:[],denials}]},'alpha','unit',k,{company:'alpha',unit:'unit'})==='allow';
    const expected=['owner','manager'].includes(role);assert.equal(productRights(allowFor()).price,expected);assert.equal(extraRights(allowFor()).price,expected);assert.equal(productRights(allowFor(['product.price'])).price,false);assert.equal(extraRights(allowFor(['product.extra.price'])).price,false);
  }
  for(const event of ['product.priceChanged','product.extra.priceChanged']){const audit=entry('alpha','qa',1,event,{actor:'owner',target:'product',historyIndex:1,previousCents:1400,newCents:1600});assert.equal(audit.event,event);assert.equal(audit.historyIndex,1);assert.ok(!('previousCents' in audit)&&!('newCents' in audit));}
});

test('32.1 • price mutation fails closed when audit staging fails',async()=>{
  const f=fixture(),store=await seed(f),p=(await store.create({revision:3,value},f.verify)).rows[0];
  f.ctx.trail.stage=async()=>{throw Error('audit unavailable');};
  await assert.rejects(store.edit(p.id,{revision:4,value:{priceChange:{previousCents:1400,newCents:1600}}},f.verify),/audit unavailable/);
  const current=await store.view(f.verify);assert.equal(current.revision,4);assert.equal(current.rows[0].priceCents,1400);
});

test('32.2 • explicit menu rights, independent extra rights and veto',()=>{
  const ctx=(role,denials=[])=>key=>evaluate({actor:'qa',company:'alpha',active:true,member:true,units:['u'],access:[{unit:'u',roles:[role],grants:[],denials,custom:[]}]},'alpha','u',key,{company:'alpha',unit:'u'})==='allow';
  assert.deepEqual(menuRights(ctx('reception')),{read:true,disable:true,enable:true,extraDisable:false,extraEnable:false});
  assert.deepEqual(menuRights(ctx('attendant')),{read:true,disable:false,enable:false,extraDisable:false,extraEnable:false});
  assert.ok(menuRights(ctx('manager')).extraDisable);assert.ok(!menuRights(ctx('production')).read);
  assert.ok(!menuRights(ctx('reception',['product.availability.enable'])).enable);assert.ok(!menuRights(ctx('owner',['menu.read'])).read);
});
test('32.2 • availability transitions, no implicit release, no-op and exact target rights',()=>{
  const p=createProduct(state,value,1),r=menuRights(allow),at=100;
  assert.equal(p.availability,'pending');const change=prepareAvailability(p,'available',r,at);
  assert.deepEqual(change.availabilityChange,{previous:'pending',next:'available'});assert.equal(change.record.priceCents,p.priceCents);assert.equal(change.record.code,p.code);
  const off=prepareAvailability(change.record,'next',r,101).record;
  assert.equal(prepareAvailability(off,'manual',r,102).record.availability,'manual');
  assert.throws(()=>prepareAvailability(off,'next',r,102),{status:409});assert.throws(()=>prepareAvailability(off,'pending',r,102),{status:422});
  assert.throws(()=>prepareAvailability(off,'available',{...r,enable:false},102),{status:403});
  const disabled=changeStatus(state,off,false);assert.equal(disabled.availability,'pending');assert.equal(changeStatus(state,disabled,true).availability,'pending');assert.throws(()=>prepareAvailability(disabled,'available',r,103),{status:404});
  assert.throws(()=>prepareAvailability(createExtra({name:'QA',description:'',priceCents:600},2),'available',{...r,extraEnable:false},103),{status:403});
});
test('32.2 • menu projection, persistence, shared revision and immutable price/code',async()=>{
  const f=fixture(),products=await seed(f),extras=extrasStore(f.connections,f.ctx),p=(await products.create({revision:3,value},f.verify)).rows[0];
  const e=(await extras.create({revision:4,value:{name:'Extra',description:'private',priceCents:600}},f.verify)).rows[0];
  const menu=menuStore(f.connections,f.ctx),initial=await menu.view(f.verify);assert.equal(initial.rows.length,2);assert.ok(initial.rows.every(x=>!('description' in x)&&!('updatedBy' in x)&&x.availability==='pending'));
  const first=await menu.availability(p.id,{revision:5,kind:'product',availability:'available'},f.verify);assert.equal(first.rows[0].availability,'available');assert.equal(first.rows[0].priceCents,1400);
  await assert.rejects(menu.availability(e.id,{revision:5,kind:'extra',availability:'next'},f.verify),{status:409});
  await assert.rejects(menu.availability(e.id,{revision:6,kind:'product',availability:'manual'},f.verify),{status:404});
  await menu.availability(e.id,{revision:6,kind:'extra',availability:'manual'},f.verify);
  const reopened=await menuStore(f.connections,f.ctx).view(f.verify);assert.equal(reopened.revision,7);assert.equal(reopened.rows[1].availability,'manual');
  const event=f.alpha.tables.get('catalogs_v1').at(-1);assert.deepEqual(event.availabilityChange,{previous:'pending',next:'manual'});assert.equal(event.actor,'qa');assert.equal(event.record.code,2);assert.equal(event.record.priceCents,600);
  assert.ok(f.events.some(e=>e[1]==='product.extra.availabilityChanged'));
  await products.status(p.id,{revision:7,active:false},f.verify);assert.equal((await menu.view(f.verify)).rows.length,1);await products.status(p.id,{revision:8,active:true},f.verify);assert.equal((await menu.view(f.verify)).rows[0].availability,'pending');
  const other={...f.ctx,unit:'other'};assert.equal((await menuStore(f.connections,other).view(async()=>other)).rows.length,0);
});
test('32.2 • shared price race, revoked right and audit failure never partially write',async()=>{
  const f=fixture(),products=await seed(f),p=(await products.create({revision:3,value},f.verify)).rows[0],menu=menuStore(f.connections,f.ctx);
  const input={revision:4,kind:'product',availability:'available'};
  const denied={...f.ctx,allow:k=>k!=='product.availability.enable'};await assert.rejects(menu.availability(p.id,input,async()=>denied),{status:403});
  const stage=f.ctx.trail.stage;f.ctx.trail.stage=async()=>{throw Error('audit unavailable')};await assert.rejects(menu.availability(p.id,input,f.verify),/audit unavailable/);f.ctx.trail.stage=stage;
  assert.equal((await menu.view(f.verify)).revision,4);
  const race=await Promise.allSettled([menu.availability(p.id,input,f.verify),products.edit(p.id,{revision:4,value:{priceChange:{previousCents:1400,newCents:1500}}},f.verify)]);
  assert.equal(race.filter(x=>x.status==='fulfilled').length,1);assert.equal(race.find(x=>x.status==='rejected').reason.status,409);
});
test('32.2 • future trusted shift contract excludes same/earlier opening, repeated ID, pending/manual/inactive',()=>{
  const scope={company:'alpha',unit:'u',labUnit:'lab'},event={...scope,id:randomUUID(),openedAt:200};
  const p={id:randomUUID(),active:true,availability:'next',availabilityAt:100};
  const other=[{...p,id:randomUUID(),availabilityAt:200},{...p,id:randomUUID(),availabilityAt:201},{...p,id:randomUUID(),availability:'manual'},{...p,id:randomUUID(),availability:'pending'},{...p,id:randomUUID(),active:false}];
  assert.deepEqual(eligibleNextShift([p,...other],event,scope),[p.id]);
  assert.deepEqual(eligibleNextShift([{...p,availability:'available'},...other],event,scope),[]);
  assert.deepEqual(eligibleNextShift([{...p,availabilityAt:201}],event,scope),[]);
  assert.throws(()=>eligibleNextShift([p],{...event,unit:'foreign'},scope),{status:422});
});