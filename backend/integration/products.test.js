/* ERP COMPANY — FOODMANAGER
 * @file integration/products.test.js
 * @module Products
 * @layer Tests
 * @description EN: Isolated HTTP and MongoDB product integration / PT: Integração de produtos HTTP e MongoDB isolado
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
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Cross-type HTTP and MongoDB cases / Cenários HTTP e MongoDB entre tipos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | TEST | Product foundation / Fundação de produtos
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {startLab} from './lab27.js';
import {createAuthApi} from '../../frontend/src/features/auth/services/authApi.js';
import {loadEnvironment} from '../src/config/environment.js';
import {readCompanyRegistry} from '../src/core/tenancy/registry.js';
import {createConnectionManager} from '../src/core/database/connections.js';
import {catalogStore} from '../src/catalogs/repository.js';
import {productsStore,reserveCode,extrasStore} from '../src/products/repository.js';
import {createAudit} from '../src/core/audit/service.js';
import {mongoAudit} from '../src/core/audit/repository.js';

const root='/api/v1/products';
const categoryValue={name:'Salgados QA',description:'',active:true,color:'#013e34',position:1,parentId:'',expenseId:''};
const value=(categoryId,fillingId=null)=>({name:'Pastel QA',description:'Exemplo fictício',kind:'prepared',categoryId,subcategoryId:null,fillingId,beverage:null,priceCents:1400});
const edit=v=>{const {priceCents,...rest}=v;return rest;};

test('31.1 • HTTP real: CRUD sem exclusão, referências, preço, concorrência, veto de perfil e origem',async t=>{
  const {origin,accounts,code,close}=await startLab();t.after(close);
  const cookies=new Map();
  async function request(path,options={}){
    const cookie=[...cookies].map(([k,v])=>k+'='+v).join('; ');
    const response=await fetch(origin+path,{...options,headers:{origin,cookie,...options.headers}});
    for(const raw of response.headers.getSetCookie()){
      const [k,v]=raw.split(';')[0].split('=');if(v)cookies.set(k,v);else cookies.delete(k);
    }return response;
  }
  const auth=createAuthApi(request);
  const post=(path,data,method='POST')=>request(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const data=async response=>(await response.json()).data;
  const get=async()=>data(await request(root));
  const login=a=>auth.login(a.username,a.password);
  assert.equal((await request(root)).status,401);
  assert.equal((await auth.login(accounts[0].username,accounts[0].password,code)).activated,true);
  assert.ok((await login(accounts[0])).operator);
  assert.equal((await get()).rows.length,0);
  const catDraft={id:null,type:'product_category',revision:0,value:categoryValue};
  const catResponse=await post('/api/v1/catalogs',catDraft);assert.equal(catResponse.status,200);
  const category=(await data(catResponse)).entries.find(x=>x.type==='product_category');
  assert.equal((await post(root+'/fillings',{revision:1,id:null,value:{name:'Carne QA',active:true}})).status,200);
  const filling=(await get()).fillings[0];const v=value(category.id,filling.id);
  assert.equal((await post(root,{revision:2,value:{...v,priceCents:1.1}})).status,422);
  assert.equal((await post(root,{revision:2,value:{...v,code:1}})).status,422);
  const race=await Promise.all([post(root,{revision:2,value:v}),post(root,{revision:2,value:v})]);
  assert.deepEqual(race.map(r=>r.status).sort(),[201,409]);
  let view=await get();const p=view.rows[0];assert.equal(view.rows.length,1);assert.ok(p.code===1||p.code===2);
  assert.equal((await post('/api/v1/catalogs',{...catDraft,id:category.id,revision:view.revision,value:{...categoryValue,active:false}})).status,409);
  assert.equal((await post(root+'/fillings',{revision:view.revision,id:filling.id,value:{name:filling.name,active:false}})).status,409);
  assert.equal((await post(root+'/'+p.id,{revision:view.revision,value:{...edit(v),priceCents:1600}},'PATCH')).status,422);
  const patch={revision:view.revision,value:edit({...v,name:'Pastel editado QA'})};
  assert.equal((await post(root+'/'+p.id,patch,'PATCH')).status,200);
  view=await get();assert.equal(view.rows[0].code,p.code);assert.equal(view.rows[0].priceCents,1400);
  const priceChange={previousCents:1400,newCents:1600};
  assert.equal((await post(root+'/'+p.id,{revision:view.revision,value:{priceChange:{...priceChange,previousCents:1300}}},'PATCH')).status,409);
  assert.equal((await post(root+'/'+p.id,{revision:view.revision,value:{priceChange}},'PATCH')).status,200);
  view=await get();assert.equal(view.rows[0].priceCents,1600);assert.equal(view.rows[0].code,p.code);
  const noOrigin=await fetch(origin+root+'/'+p.id,{method:'PATCH',headers:{cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),'Content-Type':'application/json'},body:JSON.stringify({revision:view.revision,value:edit(v)})});
  assert.equal(noOrigin.status,403);
  assert.equal((await post(root+'/'+p.id+'/status',{revision:view.revision,active:false})).status,200);
  view=await get();assert.equal(view.rows[0].active,false);
  assert.equal((await post('/api/v1/catalogs',{...catDraft,id:category.id,revision:view.revision,value:{...categoryValue,active:false}})).status,200);
  view=await get();assert.equal((await post(root+'/'+p.id+'/status',{revision:view.revision,active:true})).status,422);
  assert.equal((await post('/api/v1/catalogs',{...catDraft,id:category.id,revision:view.revision})).status,200);
  view=await get();assert.equal((await post(root+'/'+p.id+'/status',{revision:view.revision,active:true})).status,200);
  assert.equal((await request(root+'/'+p.id,{method:'DELETE'})).status,404);
  const catalog=await data(await request('/api/v1/catalogs'));
  assert.ok(catalog.entries.every(x=>!['product','product_filling'].includes(x.type)));
  // EN: Race an actual category disable against a new product on the same revision.
  // PT: Disputar uma inativação real de categoria com um produto na mesma revisão.
  const second=await post('/api/v1/catalogs',{...catDraft,revision:catalog.revision,value:{...categoryValue,name:'Categoria concorrente QA'}});
  assert.equal(second.status,200);
  const secondView=await data(second), secondCategory=secondView.entries.find(x=>x.name==='Categoria concorrente QA');
  const competing=await Promise.all([post(root,{revision:secondView.revision,value:value(secondCategory.id)}),
    post('/api/v1/catalogs',{...catDraft,id:secondCategory.id,revision:secondView.revision,value:{...categoryValue,name:'Categoria concorrente QA',active:false}})]);
  assert.equal(competing.filter(r=>r.status===409).length,1);
  assert.equal(competing.filter(r=>[200,201].includes(r.status)).length,1);
  const final=await get();
  if(final.rows.some(r=>r.categoryId===secondCategory.id))assert.equal(final.categories.find(x=>x.id===secondCategory.id).active,true);
  else assert.equal(final.categories.find(x=>x.id===secondCategory.id).active,false);
  // EN: Exercise the distinct extra HTTP contract using the same revision.
  // PT: Exercitar o contrato HTTP próprio de acréscimos com a mesma revisão.
  const extraPath=root+'/extras', extraDraft={name:'Queijo QA',description:'',priceCents:600};
  let extras=await data(await request(extraPath));assert.equal(extras.rows.length,0);assert.equal(extras.revision,final.revision);
  assert.equal((await post(extraPath,{revision:extras.revision,value:{...extraDraft,code:1}})).status,422);
  const extraResponse=await post(extraPath,{revision:extras.revision,value:extraDraft});assert.equal(extraResponse.status,201);
  extras=await data(extraResponse);const extra=extras.rows[0];assert.ok(extra.code>Math.max(...final.rows.map(p=>p.code)));assert.equal(extra.availability,'pending');
  assert.equal((await post(extraPath+'/'+p.id,{revision:extras.revision,value:{name:'Inválido',description:''}},'PATCH')).status,404);
  assert.equal((await post(extraPath+'/'+extra.id,{revision:extras.revision,value:{name:'Novo',description:'',priceCents:1}},'PATCH')).status,422);
  const changed=await post(extraPath+'/'+extra.id,{revision:extras.revision,value:{name:'Queijo editado QA',description:''}},'PATCH');assert.equal(changed.status,200);extras=await data(changed);assert.equal(extras.rows[0].priceCents,600);
  const changedPrice=await post(extraPath+'/'+extra.id,{revision:extras.revision,value:{name:'Queijo reajustado QA',description:'',priceChange:{previousCents:600,newCents:750}}},'PATCH');assert.equal(changedPrice.status,200);extras=await data(changedPrice);assert.equal(extras.rows[0].priceCents,750);assert.equal(extras.rows[0].name,'Queijo reajustado QA');
  for(const active of [false,true]){const r=await post(extraPath+'/'+extra.id+'/status',{revision:extras.revision,active});assert.equal(r.status,200);extras=await data(r);assert.equal(extras.rows[0].active,active);assert.equal(extras.rows[0].code,extra.code);}
  assert.equal((await request(extraPath+'/'+extra.id,{method:'DELETE'})).status,404);
  assert.ok(!(await get()).rows.some(r=>r.id===extra.id));
  assert.ok(!(await data(await request('/api/v1/catalogs'))).entries.some(r=>r.id===extra.id));
  // EN: Availability is independent of administrative activity. PT: Disponibilidade independente da situação administrativa.
  const menuPath=root+'/menu';let menu=await data(await request(menuPath));
  assert.equal(menu.rows.find(r=>r.id===p.id).availability,'pending');
  const changeMenu=(id,kind,availability,revision=menu.revision)=>post(menuPath+'/'+id+'/availability',{revision,kind,availability});
  assert.equal((await changeMenu(p.id,'product','available')).status,200);menu=await data(await request(menuPath));
  assert.equal(menu.rows.find(r=>r.id===p.id).priceCents,1600);assert.equal(menu.rows.find(r=>r.id===p.id).availability,'available');
  assert.equal((await changeMenu(extra.id,'extra','manual',menu.revision-1)).status,409);
  assert.equal((await changeMenu(extra.id,'extra','manual')).status,200);menu=await data(await request(menuPath));
  assert.equal(menu.rows.find(r=>r.id===extra.id).priceCents,750);assert.equal(menu.rows.find(r=>r.id===extra.id).availability,'manual');
  assert.ok(menu.rows.every(r=>!('updatedBy' in r)&&!('description' in r)));
  await auth.logout();assert.ok((await login(accounts[8])).operator);
  assert.equal((await request(menuPath)).status,200);menu=await data(await request(menuPath));
  assert.equal((await changeMenu(extra.id,'extra','available')).status,403);
  assert.equal((await changeMenu(p.id,'product','next')).status,200);menu=await data(await request(menuPath));
  assert.equal((await post(menuPath+'/'+p.id+'/availability',{revision:menu.revision,kind:'product',availability:'manual',actor:'forged'})).status,422);
  assert.equal((await request(extraPath)).status,403);assert.equal((await post(extraPath,{revision:0,value:extraDraft})).status,403);
  assert.equal((await request(root)).status,403);
  assert.equal((await post(root,{revision:0,value:v})).status,403);
  await auth.logout();assert.ok((await login(accounts[5])).operator);
  menu=await data(await request(menuPath));assert.equal(menu.rows.find(r=>r.id===p.id).availability,'next');
  assert.equal((await changeMenu(p.id,'product','available')).status,403);
  await auth.logout();assert.ok((await login(accounts[4])).operator);
  assert.equal((await request(root)).status,403);menu=await data(await request(menuPath));assert.equal((await changeMenu(p.id,'product','available')).status,200);
  await auth.logout();assert.ok((await login(accounts[3])).operator);
  assert.ok((await get()).rows.some(row=>row.id===p.id));
});

test('31.1 • MongoDB real: códigos por empresa, isolamento, disputa de referência, reabertura e auditoria',async t=>{
  loadEnvironment();const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(),['alpha','beta']);
  let connections=createConnectionManager(registry);const labUnit='qa_product_'+randomUUID();
  const databases={};for(const company of ['alpha','beta']){
    databases[company]=await connections.getDatabase(company);
    assert.equal(databases[company].databaseName,'foodmanager_test_'+company);
  }
  const scopes=[{company:'alpha',unit:labUnit+'a'},{company:'alpha',unit:labUnit+'b'},{company:'beta',unit:labUnit+'a'}];
  t.after(async()=>{
    try{for(const scope of scopes){const db=await connections.getDatabase(scope.company);
      assert.equal(db.databaseName,'foodmanager_test_'+scope.company);
      await db.collection('catalogs_v1').deleteMany({...scope,labUnit});
      await db.collection('security_audit_v1').deleteMany(scope);
      await db.collection('security_pending_v1').deleteMany(scope);
      await db.collection('product_sequences_v1').deleteOne({_id:JSON.stringify([scope.company,labUnit]),company:scope.company,labUnit});
    }}finally{await connections.close();}
  });
  const context=scope=>({...scope,labUnit,actor:randomUUID(),deviceId:randomUUID(),allow:()=>true,
    trail:createAudit({...scope,store:mongoAudit(connections,scope.company,scope.unit)})});
  const contexts=scopes.map(context),categoryId=randomUUID();
  const category={...categoryValue,id:categoryId,type:'product_category'};
  for(const ctx of contexts)await catalogStore(connections,ctx).append(1,{record:category,action:'created'},async()=>ctx);
  const [a,b,c]=await Promise.all(contexts.map(ctx=>productsStore(connections,ctx).create({revision:1,value:value(categoryId)},async()=>ctx)));
  assert.deepEqual([a.rows[0].code,b.rows[0].code].sort((x,y)=>x-y),[1,2]);assert.equal(c.rows[0].code,1);
  const ctx=contexts[0],store=productsStore(connections,ctx),p=a.rows[0];
  await assert.rejects(productsStore(connections,contexts[1]).status(p.id,{revision:2,active:false},async()=>contexts[1]),{status:404});
  const simultaneous=await Promise.allSettled([store.create({revision:2,value:value(categoryId)},async()=>ctx),store.create({revision:2,value:value(categoryId)},async()=>ctx)]);
  assert.equal(simultaneous.filter(x=>x.status==='fulfilled').length,1);assert.equal(simultaneous.find(x=>x.status==='rejected').reason.status,409);
  const prePrice=await store.view(async()=>ctx);assert.equal(prePrice.rows.length,2);
  const before=await store.edit(p.id,{revision:prePrice.revision,value:{priceChange:{previousCents:1400,newCents:1550}}},async()=>ctx);
  const scope={company:'alpha',unit:ctx.unit,labUnit,'record.id':p.id};
  const ledger=databases.alpha.collection('catalogs_v1');
  assert.equal((await ledger.findOne({...scope,action:'created'})).record.priceCents,1400);
  const priceEvent=await ledger.findOne({...scope,action:'priceChanged'});assert.deepEqual(priceEvent.priceChange,{previousCents:1400,newCents:1550});assert.equal(priceEvent.actor,ctx.actor);assert.equal(priceEvent.record.code,p.code);assert.equal(priceEvent.record.priceCents,1550);
  assert.ok(await databases.alpha.collection('security_audit_v1').findOne({company:'alpha',unit:ctx.unit,target:p.id,event:'product.priceChanged',result:'success'}));
  assert.equal((await databases.alpha.collection('security_audit_v1').findOne({company:'alpha',unit:ctx.unit,target:p.id,event:'product.created',result:'success'})).target,p.id);
  // EN: A new connection must recover the same committed data. PT: Nova conexão recupera os mesmos dados confirmados.
  await connections.close();connections=createConnectionManager(registry);
  const reopened=context(scopes[0]);const after=await productsStore(connections,reopened).view(async()=>reopened);
  assert.deepEqual(after.rows,before.rows);
  // EN: A stale read can fail before reservation, or consume a number on conflict.
  // PT: A leitura obsoleta pode falhar antes da reserva ou consumir um número na disputa.
  assert.ok([4,5].includes(await reserveCode(connections,reopened)));
  // EN: Failure to publish leaves the committed event with its pending audit record.
  // PT: Falha de publicação conserva o evento confirmado com auditoria pendente.
  const realAudit=mongoAudit(connections,reopened.company,reopened.unit);
  const interrupted={...reopened,trail:createAudit({company:reopened.company,unit:reopened.unit,
    store:{...realAudit,deliver:async()=>{throw Error('synthetic publication failure');}},warn:()=>{}})};
  const recovered=await productsStore(connections,interrupted).create({revision:after.revision,value:{...value(categoryId),name:'Recuperação QA'}},async()=>interrupted);
  const pendingProduct=recovered.rows.at(-1), db=await connections.getDatabase(reopened.company);
  assert.equal(await db.collection('security_audit_v1').countDocuments({company:reopened.company,unit:reopened.unit,target:pendingProduct.id,result:'success'}),0);
  assert.ok(await db.collection('catalogs_v1').findOne({company:reopened.company,unit:reopened.unit,labUnit,'record.id':pendingProduct.id,'auditPending.0':{$exists:true}}));
  await reopened.trail.recover();await reopened.trail.recover();
  assert.equal(await db.collection('security_audit_v1').countDocuments({company:reopened.company,unit:reopened.unit,target:pendingProduct.id,result:'success'}),1);
});

test('31.3 • MongoDB real: cross-type unique index, shared sequence, corruption and isolation',async t=>{
  loadEnvironment();const registry=readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...registry.ids].sort(),['alpha','beta']);const connections=createConnectionManager(registry);
  const labUnit='qa_extra_'+randomUUID(),scopes=[{company:'alpha',unit:labUnit+'a'},{company:'alpha',unit:labUnit+'b'},{company:'beta',unit:labUnit+'a'}];
  const dbs={};for(const company of ['alpha','beta']){dbs[company]=await connections.getDatabase(company);assert.equal(dbs[company].databaseName,'foodmanager_test_'+company);}
  t.after(async()=>{try{for(const scope of scopes){const db=dbs[scope.company];assert.equal(db.databaseName,'foodmanager_test_'+scope.company);await db.collection('catalogs_v1').deleteMany({...scope,labUnit});await db.collection('security_audit_v1').deleteMany(scope);await db.collection('security_pending_v1').deleteMany(scope);await db.collection('product_sequences_v1').deleteOne({_id:JSON.stringify([scope.company,labUnit]),company:scope.company,labUnit});}}finally{await connections.close();}});
  const context=scope=>({...scope,labUnit,actor:randomUUID(),deviceId:randomUUID(),allow:()=>true,trail:createAudit({...scope,store:mongoAudit(connections,scope.company,scope.unit)})});
  const [a,b,c]=scopes.map(context),categoryId=randomUUID(),category={...categoryValue,id:categoryId,type:'product_category'};
  await catalogStore(connections,a).append(1,{record:category,action:'created'},async()=>a);
  const extraValue={name:'Queijo QA',description:'',priceCents:600};
  const [p,e,other]=await Promise.all([productsStore(connections,a).create({revision:1,value:value(categoryId)},async()=>a),extrasStore(connections,b).create({revision:0,value:extraValue},async()=>b),extrasStore(connections,c).create({revision:0,value:extraValue},async()=>c)]);
  assert.deepEqual([p.rows[0].code,e.rows[0].code].sort((x,y)=>x-y),[1,2]);assert.equal(other.rows[0].code,1);
  const collection=dbs.alpha.collection('catalogs_v1');
  const indexes=await collection.listIndexes().toArray();assert.ok(indexes.some(i=>i.name==='product_initial_code'&&i.unique));assert.ok(indexes.some(i=>i.name==='commercial_initial_code'&&i.unique));
  const committed=await collection.findOne({company:'alpha',unit:a.unit,labUnit,'record.id':p.rows[0].id});
  // EN: Collision attempts stay in the isolated test scope and must be rejected by MongoDB itself.
  // PT: Tentativas de colisão ficam no escopo isolado e devem ser rejeitadas pelo próprio MongoDB.
  await assert.rejects(collection.insertOne({...committed,_id:labUnit+'-collision',unit:b.unit,record:{...committed.record,type:'product_extra',id:randomUUID()}}),err=>err.code===11000);
  const same=await Promise.allSettled([productsStore(connections,a).create({revision:2,value:value(categoryId)},async()=>a),extrasStore(connections,a).create({revision:2,value:extraValue},async()=>a)]);
  assert.equal(same.filter(x=>x.status==='fulfilled').length,1);assert.equal(same.find(x=>x.status==='rejected').reason.status,409);
  await assert.rejects(extrasStore(connections,a).status(e.rows[0].id,{revision:3,active:false},async()=>a),{status:404});
  assert.equal((await extrasStore(connections,b).view(async()=>b)).rows[0].code,e.rows[0].code);
  assert.ok(await dbs.alpha.collection('security_audit_v1').findOne({company:'alpha',unit:b.unit,target:e.rows[0].id,event:'product.extra.created',result:'success'}));
  const sequences=dbs.alpha.collection('product_sequences_v1'),key={_id:JSON.stringify(['alpha',labUnit]),company:'alpha',labUnit};
  await sequences.updateOne(key,{$set:{last:0}});await assert.rejects(reserveCode(connections,b),{status:503});
  await sequences.deleteOne(key);await assert.rejects(reserveCode(connections,b),{status:503});
});
