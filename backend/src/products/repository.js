/* ERP COMPANY — FOODMANAGER
 * @file src/products/repository.js
 * @module Products
 * @layer Data
 * @description EN: Company product sequence and unit projections / PT: Sequência empresarial e projeções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.5.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.5.0 | Matheus Rodrigues | FEAT | Reconcile authorized opening before operational reads and writes / Conciliar abertura autorizada antes de consultas e gravações operacionais
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | FEAT | Shared commercial counter and extra projection / Contador comercial compartilhado e projeção de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 */

import { HttpProblem } from '../core/http/problem.js';
import { catalogStore } from '../catalogs/repository.js';
import { cashStore } from '../cash/repository.js';
import { createProduct, editProduct, changeStatus, prepareFilling, productRights, createExtra, editExtra, changeExtraStatus, extraRights, prepareCommercialEdit, menuRights, prepareAvailability, availabilityStates } from './model.js';

const writeConcern = {w:'majority',j:true};
const indexed = new WeakMap();
const commercialTypes=['product','product_extra'];
async function ensureIndex(db) {
  if (!indexed.has(db)) {
    const collection=db.collection('catalogs_v1');
    // EN: Keep the original protection; never remove it to install the cross-type index.
    // PT: Preservar a proteção original; nunca removê-la para instalar o índice transversal.
    const pending=(async()=>{
      await collection.createIndex({company:1,labUnit:1,'record.code':1},
        {name:'product_initial_code',unique:true,partialFilterExpression:{'record.type':'product',action:'created'}});
      await collection.createIndex({company:1,labUnit:1,'record.code':1},
        {name:'commercial_initial_code',unique:true,partialFilterExpression:{'record.type':{$in:commercialTypes},action:'created'}});
    })().catch(()=>{indexed.delete(db);throw new HttpProblem(503);});
    indexed.set(db,pending);
  }
  await indexed.get(db);
}
// EN: Read immutable creations before reading the counter; a later valid reservation cannot look like corruption.
// PT: Ler criações imutáveis antes do contador; uma reserva válida posterior não parece corrupção.
export async function reserveCode(connections,ctx) {
  const db=await connections.getDatabase(ctx.company);
  await ensureIndex(db);
  const sequences=db.collection('product_sequences_v1');
  const scope={company:ctx.company,labUnit:ctx.labUnit ?? null};
  const key={_id:JSON.stringify([scope.company,scope.labUnit]),...scope};
  let max=0;
  const seen=new Set();
  for await(const row of db.collection('catalogs_v1').find({...scope,'record.type':{$in:commercialTypes},action:'created'},{projection:{'record.code':1}})){
    const code=row.record?.code;
    if(!Number.isSafeInteger(code)||code<1||seen.has(code))throw new HttpProblem(503);
    seen.add(code);max=Math.max(max,code);
  }
  // EN: CAS retries allocate a number only; the commercial mutation is never retried.
  // PT: Repetições CAS apenas reservam um número; a mutação comercial nunca é repetida.
  for(let attempt=0;attempt<256;attempt++){
    const current=await sequences.findOne(key);
    if(!current){
      if(max>0)throw new HttpProblem(503);
      try{await sequences.insertOne({...key,last:0},{writeConcern});}
      catch(error){if(error.code!==11000)throw error;}
      continue;
    }
    if(!Number.isSafeInteger(current.last)||current.last<max||current.last<0||current.last>=Number.MAX_SAFE_INTEGER)throw new HttpProblem(503);
    const row=await sequences.findOneAndUpdate({...key,last:current.last},{$inc:{last:1}},{returnDocument:'after',writeConcern});
    if(row===null)continue;
    if(!Number.isSafeInteger(row?.last)||row.last!==current.last+1)throw new HttpProblem(503);
    return row.last;
  }
  throw new HttpProblem(503);
}
const productView = p => ({id:p.id,code:p.code,name:p.name,description:p.description,kind:p.kind,categoryId:p.categoryId,
  subcategoryId:p.subcategoryId,fillingId:p.fillingId,beverage:p.beverage,priceCents:p.priceCents,saleUnit:p.saleUnit,active:p.active,
  availability:p.availability,revision:p.revision,createdAt:p.createdAt,updatedAt:p.updatedAt});
const categoryView = c => ({id:c.id,name:c.name,parentId:c.parentId,active:c.active,position:c.position});
const fillingView = f => ({id:f.id,name:f.name,active:f.active});
export function productsStore(connections,ctx) {
  const store=catalogStore(connections,ctx);
  const load=async revision=>{
    const state=await store.load();
    if (revision !== undefined && state.revision !== revision) throw new HttpProblem(409);
    return state;
  };
  const local=(state,id)=>{
    const old=state.products.find(p=>p.id===id);
    if (!old) throw new HttpProblem(404);
    return old;
  };
  async function view(verify) {
    const state=await load();
    const fresh=await verify();
    return {revision:state.revision, rights:{...productRights(fresh.allow),extraRead:extraRights(fresh.allow).read},
      rows:state.products.sort((a,b)=>a.code-b.code).map(productView),
      categories:state.entries.filter(c=>c.type==='product_category').map(categoryView),fillings:state.fillings.map(fillingView)};
  }
  async function create(input,verify) {
    const state=await load(input.revision);
    // EN: Validate before reserving a sequence. PT: Validar antes de reservar a sequência.
    const record=createProduct(state,input.value,1);
    await verify();
    record.code=await reserveCode(connections,ctx);
    const at=Date.now();
    Object.assign(record,{revision:1,createdAt:at,updatedAt:at,createdBy:ctx.actor,updatedBy:ctx.actor});
    await store.append(state.revision+1,{record,action:'created'},verify);
    return view(verify);
  }
  async function edit(id,input,verify) {
    const state=await load(input.revision),old=local(state,id);
    let change;
    const prepare=rights=>prepareCommercialEdit(old,input.value,rights,details=>editProduct(state,old,details,rights));
    try { change=prepare(productRights(ctx.allow)); }
    catch (error) {
      if (error instanceof HttpProblem && error.status===403) await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId,target:id});
      throw error;
    }
    Object.assign(change.record,{revision:old.revision+1,updatedAt:Date.now(),updatedBy:ctx.actor});
    await store.append(state.revision+1,change,async()=>{const fresh=await verify();prepare(productRights(fresh.allow));});
    return view(verify);
  }
  async function status(id,input,verify) {
    const state=await load(input.revision),old=local(state,id);
    const record=changeStatus(state,old,input.active);
    Object.assign(record,{revision:old.revision+1,updatedAt:Date.now(),updatedBy:ctx.actor});
    await store.append(state.revision+1,{record,action:input.active?'enabled':'disabled'},verify);
    return view(verify);
  }
  async function filling(input,verify) {
    const state=await load(input.revision);
    await store.append(state.revision+1,prepareFilling(state,input.id,input.value),verify);
    return view(verify);
  }
  return {view,create,edit,status,filling};
}

// EN: Separate projection, shared revision and permanent sequence. PT: Projeção própria, revisão e sequência permanentes compartilhadas.
const extraView=p=>({id:p.id,code:p.code,name:p.name,description:p.description,priceCents:p.priceCents,saleUnit:p.saleUnit,
  active:p.active,availability:p.availability,revision:p.revision,createdAt:p.createdAt,updatedAt:p.updatedAt});
export function extrasStore(connections,ctx){
  const store=catalogStore(connections,ctx);
  async function authorized(verify,right){
    const fresh=await verify();
    const rights=extraRights(fresh.allow);
    if(!rights.read||(right&&!rights[right]))throw new HttpProblem(403);
    return rights;
  }
  async function load(revision){
    const state=await store.load();
    if(revision!==undefined&&state.revision!==revision)throw new HttpProblem(409);
    return state;
  }
  function local(state,id){const old=state.extras.find(p=>p.id===id);if(!old)throw new HttpProblem(404);return old;}
  async function view(verify){
    await authorized(verify);
    const state=await load(),rights=await authorized(verify);
    return {revision:state.revision,rights,rows:state.extras.sort((a,b)=>a.code-b.code).map(extraView)};
  }
  async function create(input,verify){
    await authorized(verify,'create');
    const state=await load(input.revision),record=createExtra(input.value,1);
    record.code=await reserveCode(connections,ctx);
    const at=Date.now();
    Object.assign(record,{revision:1,createdAt:at,updatedAt:at,createdBy:ctx.actor,updatedBy:ctx.actor});
    await store.append(state.revision+1,{record,action:'created'},()=>authorized(verify,'create'));
    return view(verify);
  }
  async function edit(id,input,verify){
    const rights=await authorized(verify);
    const state=await load(input.revision),old=local(state,id);
    const prepare=r=>prepareCommercialEdit(old,input.value,r,details=>{if(!r.edit)throw new HttpProblem(403);return editExtra(old,details);});
    let change;
    try { change=prepare(rights); } catch(error){if(error instanceof HttpProblem&&error.status===403)await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId,target:id});throw error;}
    await ensureIndex(await connections.getDatabase(ctx.company));
    Object.assign(change.record,{revision:old.revision+1,updatedAt:Date.now(),updatedBy:ctx.actor});
    await store.append(state.revision+1,change,async()=>{prepare(await authorized(verify));});
    return view(verify);
  }
  async function status(id,input,verify){
    const right=input.active?'enable':'disable';
    await authorized(verify,right);
    const state=await load(input.revision),old=local(state,id),record=changeExtraStatus(old,input.active);
    await ensureIndex(await connections.getDatabase(ctx.company));
    Object.assign(record,{revision:old.revision+1,updatedAt:Date.now(),updatedBy:ctx.actor});
    await store.append(state.revision+1,{record,action:input.active?'enabled':'disabled'},()=>authorized(verify,right));
    return view(verify);
  }
  return {view,create,edit,status};
}

// EN: Minimal operational projection, common revision and no administrative fields.
// PT: Projeção operacional mínima, revisão comum e sem campos administrativos.
export function menuStore(connections,ctx){
  const store=catalogStore(connections,ctx);
  async function reconcile(verify){
    const fresh=await verify();
    if(!menuRights(fresh.allow).read)throw new HttpProblem(403);
    await cashStore(connections,ctx).reconcile(verify);
  }
  async function view(verify){
    await reconcile(verify);
    const state=await store.load(),fresh=await verify(),rights=menuRights(fresh.allow);
    if(!rights.read)throw new HttpProblem(403);
    const names=new Map(state.entries.filter(c=>c.type==='product_category').map(c=>[c.id,c.name]));
    const fillings=new Map(state.fillings.map(f=>[f.id,f.name]));
    const rows=[...state.products,...state.extras].filter(p=>p.active===true).sort((a,b)=>a.code-b.code).map(p=>{
      if(!availabilityStates.includes(p.availability))throw new HttpProblem(503);
      return {id:p.id,code:p.code,name:p.name,priceCents:p.priceCents,kind:p.type==='product_extra'?'extra':'product',productKind:p.kind??null,
        brand:p.beverage?.brand??'',flavor:p.beverage?.flavor??'',volume:p.beverage?.volume??'',category:names.get(p.categoryId)??'',subcategory:names.get(p.subcategoryId)??'',filling:fillings.get(p.fillingId)??'',availability:p.availability,active:true};
    });
    return {revision:state.revision,rights,rows};
  }
  async function availability(id,input,verify){
    if(!['product','extra'].includes(input.kind))throw new HttpProblem(422);
    await reconcile(verify);
    const state=await store.load();
    if(state.revision!==input.revision)throw new HttpProblem(409);
    const old=(input.kind==='extra'?state.extras:state.products).find(p=>p.id===id);
    const at=Date.now(),prepare=allow=>prepareAvailability(old,input.availability,menuRights(allow),at);
    let change;
    try {change=prepare(ctx.allow);}catch(error){if(error instanceof HttpProblem&&error.status===403)await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId,target:id});throw error;}
    Object.assign(change.record,{revision:old.revision+1,updatedAt:at,updatedBy:ctx.actor});
    await store.append(state.revision+1,change,async()=>{const fresh=await verify();prepare(fresh.allow);});
    return view(verify);
  }
  return {view,availability};
}
