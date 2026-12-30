/* ERP COMPANY — FOODMANAGER
 * @file src/delivery/model.js
 * @module Delivery
 * @layer Domain
 * @description EN: Delivery region and minimum rules / PT: Regras de regiões e mínimo do Delivery
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Persistent region rules / Regras persistentes de regiões
 */
import {randomUUID} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {HttpProblem} from '../core/http/problem.js';
export const actions=Object.freeze({read:'delivery.region.read',create:'delivery.region.create',edit:'delivery.region.edit',status:'delivery.region.status',define:'delivery.region.initialFee',fee:'delivery.region.fee',minimum:'delivery.minimum'});
export const rightsOf=ctx=>Object.fromEntries(Object.entries(actions).map(([key,action])=>[key,ctx.allow(action)===true]));
export const validId=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
export const revision=v=>Number.isSafeInteger(v)&&v>=0&&v<Number.MAX_SAFE_INTEGER;
export const cents=v=>Number.isSafeInteger(v)&&v>=0&&v<=999999999;
export const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const text=(v,required)=>typeof v==='string'&&v.length<=120&&!/[\p{Cc}\p{Cf}]/u.test(v)&&(!required||Boolean(v.trim()));
const clean=v=>v.trim().replace(/\s+/g,' ');
const key=v=>clean(v).normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('pt-BR');
export const regionValue=v=>exact(v,['name','sub','feeCents','active'])&&text(v.name,true)&&text(v.sub,false)&&cents(v.feeCents)&&typeof v.active==='boolean';
export const minimumValue=v=>exact(v,['enabled','cents'])&&typeof v.enabled==='boolean'&&cents(v.cents)&&(!v.enabled||v.cents>0);
export const initialMinimum=()=>({enabled:false,cents:0});
const deny=()=>{throw new HttpProblem(403)};
const requireRights=(ctx,required)=>{if(!required.every(a=>ctx.allow(a)))deny()};
export function regionChange(snapshot,input,ctx,makeId=randomUUID){
  if(!exact(input,['id','revision','value','confirmDuplicate','confirmFee'])||!(input.id===null||validId(input.id))||!revision(input.revision)||!regionValue(input.value)||typeof input.confirmDuplicate!=='boolean'||typeof input.confirmFee!=='boolean')throw new HttpProblem(422);
  if(snapshot.revision!==input.revision)throw new HttpProblem(409);
  const old=input.id===null?null:snapshot.regions.find(r=>r.id===input.id);
  if(input.id!==null&&!old)throw new HttpProblem(404);
  const {name,sub,feeCents,active}=input.value;
  const value={name:clean(name),sub:clean(sub),feeCents,active};
  const required=[actions.read];
  if(!old){required.push(actions.create,actions.define);if(!active)required.push(actions.status)}
  else{
    if(old.name!==value.name||old.sub!==value.sub)required.push(actions.edit);
    if(old.feeCents!==feeCents)required.push(actions.fee);
    if(old.active!==active)required.push(actions.status);
    if(required.length===1&&!([actions.edit,actions.fee,actions.status].some(a=>ctx.allow(a))))deny();
  }
  requireRights(ctx,required);
  const record={id:old?.id??makeId(),...value};
  if(old&&isDeepStrictEqual(old,record))return null;
  if(snapshot.regions.some(r=>r.id!==input.id&&key(r.name)===key(value.name))&&!input.confirmDuplicate)throw new HttpProblem(422);
  if(old&&old.feeCents!==feeCents&&!input.confirmFee)throw new HttpProblem(422);
  return {type:old?'edit':'create',id:record.id,from:old??null,to:record,required};
}
export function minimumChange(snapshot,input,ctx){
  if(!exact(input,['revision','value'])||!revision(input.revision)||!minimumValue(input.value))throw new HttpProblem(422);
  requireRights(ctx,[actions.read,actions.minimum]);
  if(input.revision!==snapshot.revision)throw new HttpProblem(409);
  const value={enabled:input.value.enabled,cents:input.value.enabled?input.value.cents:snapshot.minimum.cents};
  return isDeepStrictEqual(snapshot.minimum,value)?null:{type:'minimum',from:snapshot.minimum,to:value,required:[actions.read,actions.minimum]};
}
