/* ERP COMPANY — FOODMANAGER
 * @file src/products/repository.js
 * @module Products
 * @layer Data
 * @description EN: Company product sequence and unit projections / PT: Sequência empresarial e projeções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 */

import { HttpProblem } from '../core/http/problem.js';
import { catalogStore } from '../catalogs/repository.js';
import { createProduct, editProduct, changeStatus, prepareFilling, productRights } from './model.js';

const writeConcern = {w:'majority',j:true};
const indexed = new WeakMap();
async function ensureIndex(db) {
  if (!indexed.has(db)) {
    const pending = db.collection('catalogs_v1').createIndex(
      {company:1,labUnit:1,'record.code':1},
      {name:'product_initial_code',unique:true,partialFilterExpression:{'record.type':'product',action:'created'}}
    ).catch(error => { indexed.delete(db); throw error; });
    indexed.set(db,pending);
  }
  await indexed.get(db);
}

// EN: A reservation is never reused, including after a failed write.
// PT: A reserva nunca é reutilizada, inclusive após falha de gravação.
export async function reserveCode(connections,ctx) {
  const db=await connections.getDatabase(ctx.company);
  await ensureIndex(db);
  const sequences=db.collection('product_sequences_v1');
  const scope={company:ctx.company,labUnit:ctx.labUnit ?? null};
  const key={_id:JSON.stringify([scope.company,scope.labUnit]),...scope};
  if (!await sequences.findOne(key)) {
    // EN: Missing counter with existing products is corruption, not a reset.
    // PT: Contador ausente com produtos existentes é inconsistência, não reinício.
    const existing=await db.collection('catalogs_v1').findOne({...scope,'record.type':'product',action:'created'},{projection:{_id:1}});
    if (existing && !await sequences.findOne(key)) throw new HttpProblem(503);
    try { await sequences.insertOne({...key,last:0},{writeConcern}); }
    catch (error) { if (error.code !== 11000) throw error; }
  }
  const row=await sequences.findOneAndUpdate({...key,last:{$gte:0,$lt:Number.MAX_SAFE_INTEGER}},
    {$inc:{last:1}},{returnDocument:'after',writeConcern});
  if (!Number.isSafeInteger(row?.last) || row.last < 1) throw new HttpProblem(503);
  return row.last;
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
    return {revision:state.revision, rights:productRights(fresh.allow),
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
    let record;
    try { record=editProduct(state,old,input.value,productRights(ctx.allow)); }
    catch (error) {
      if (error instanceof HttpProblem && error.status===403) await ctx.trail.record('access.denied',{actor:ctx.actor,deviceId:ctx.deviceId,target:id});
      throw error;
    }
    Object.assign(record,{revision:old.revision+1,updatedAt:Date.now(),updatedBy:ctx.actor});
    await store.append(state.revision+1,{record,action:'edited'},verify);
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
