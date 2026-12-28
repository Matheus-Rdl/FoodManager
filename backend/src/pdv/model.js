/* ERP COMPANY — FOODMANAGER
 * @file src/pdv/model.js
 * @module PDV
 * @layer Domain
 * @description EN: Authoritative cart math / PT: Cálculo autoritativo do carrinho
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Volatile cart calculations / Cálculos do carrinho temporário
 */
import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
export const limits=Object.freeze({drafts:10,lines:100,units:999,extraTypes:20,extraUnits:99,text:500});
export const modes=Object.freeze({dineIn:'order.dineIn',takeaway:'order.takeaway',delivery:'order.delivery'});
export const id=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(v);
export const revision=v=>Number.isSafeInteger(v)&&v>=0;
const fail=(status=422)=>{throw new HttpProblem(status);};
const check=(ok,status=422)=>{if(!ok)fail(status);};
export const exact=(v,keys)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const qty=(v,max=limits.units)=>Number.isSafeInteger(v)&&v>0&&v<=max;
const text=v=>typeof v==='string'&&v.isWellFormed()&&v.length<=limits.text&&!/\p{Cc}/u.test(v);
const money=v=>Number.isSafeInteger(v)&&v>=0;
const safe=v=>{check(money(v));return v;};
export const allowedModes=ctx=>Object.keys(modes).filter(m=>ctx.allow(modes[m])===true);
export function assertMode(ctx,mode){check(Object.hasOwn(modes,mode));check(ctx.allow(modes[mode])===true,403);}
export function menuIndex(menu){
  check(menu&&revision(menu.revision)&&Array.isArray(menu.rows)&&menu.rights?.read===true,503);
  const map=new Map();
  for(const p of menu.rows){check(id(p.id)&&!map.has(p.id)&&p.active===true&&['product','extra'].includes(p.kind)&&Number.isSafeInteger(p.priceCents)&&p.priceCents>0&&Number.isSafeInteger(p.code)&&p.code>0&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=500&&['available','pending','manual','next'].includes(p.availability)&&(p.kind==='extra'||['prepared','beverage','other'].includes(p.productKind)),503);map.set(p.id,p);}
  return map;
}
function item(map,key,kind){check(id(key));const p=map.get(key);check(p&&p.kind===kind&&p.availability==='available',409);return p;}
function options(v){check(Array.isArray(v)&&v.length<=limits.extraTypes);const seen=new Set();let total=0;for(const e of v){check(exact(e,['id','qty'])&&id(e.id)&&qty(e.qty,limits.extraUnits)&&!seen.has(e.id));seen.add(e.id);total+=e.qty;}check(total<=limits.extraUnits);return [...v].sort((a,b)=>a.id.localeCompare(b.id));}
function snapshotExtra(p,quantity,rev,at){return {id:p.id,name:p.name,priceCents:p.priceCents,qty:quantity,revision:rev,at};}
function newExtras(p,requested,map,rev,at){check(!requested.length||p.productKind==='prepared');return requested.map(e=>snapshotExtra(item(map,e.id,'extra'),e.qty,rev,at));}
function groupedExtras(extras){const groups=new Map();for(const e of extras){const key=JSON.stringify([e.id,e.priceCents]),old=groups.get(key);if(old)old.qty+=e.qty;else groups.set(key,{id:e.id,name:e.name,priceCents:e.priceCents,qty:e.qty});}return [...groups.values()].sort((a,b)=>a.id.localeCompare(b.id)||a.priceCents-b.priceCents);}
function equivalence(l){return JSON.stringify([l.productId,l.baseCents,l.productKind,l.removal,l.note,groupedExtras(l.extras).map(e=>[e.id,e.priceCents,e.qty])]);}
function count(l){return l.lots.reduce((s,x)=>s+x.qty,0);}
function addLine(d,l){const old=d.lines.find(x=>equivalence(x)===equivalence(l));if(old)old.lots.push(...l.lots);else d.lines.push(l);}
function takeLots(l,n){check(qty(n)&&n<=count(l));const selected=[];while(n){const lot=l.lots[0];const take=Math.min(n,lot.qty);selected.push({...structuredClone(lot),qty:take});lot.qty-=take;n-=take;if(!lot.qty)l.lots.shift();}return selected;}
function lineTotal(l){const unit=safe(l.extras.reduce((s,e)=>safe(s+safe(e.priceCents*e.qty)),l.baseCents));return {unitCents:unit,lineCents:safe(unit*count(l))};}
function bounds(d){check(d.lines.length<=limits.lines&&d.lines.reduce((s,l)=>s+count(l),0)<=limits.units);d.lines.reduce((s,l)=>safe(s+lineTotal(l).lineCents),0);}
function draftOf(w,key,ctx){check(id(key));const d=w.drafts.find(x=>x.id===key);check(d,409);assertMode(ctx,d.mode);return d;}
function newLine(p,n,extras,removal,note,map,rev,at){const e=newExtras(p,extras,map,rev,at);return {id:randomUUID(),productId:p.id,code:p.code,name:p.name,productKind:p.productKind,baseCents:p.priceCents,extras:e,removal,note,lots:[{id:randomUUID(),qty:n,revision:rev,at,productId:p.id,baseCents:p.priceCents,name:p.name,extras:structuredClone(e)}]};}
// EN: Pure candidate transition; no publish until final authorization. PT: Transição candidata; publicar só após revalidar.
export function applyCommand(state,action,input,ctx,menu,at=Date.now()){
  const w=structuredClone(state), map=menuIndex(menu), rev=menu.revision;
  if(action==='createDraft'){check(exact(input,['mode']));assertMode(ctx,input.mode);check(w.drafts.length<limits.drafts,409);w.drafts.push({id:randomUUID(),mode:input.mode,lines:[]});}
  else if(action==='close'){check(exact(input,[]));w.drafts=[];w.closed=true;}
  else {
    const fields={deleteDraft:[],changeMode:['mode'],clear:[],add:['productId','qty','extras','removal','note'],increase:['lineId','qty'],decrease:['lineId','qty'],remove:['lineId'],personalize:['lineId','qty','extras','removal','note']};
    check(Object.hasOwn(fields,action)&&exact(input,['draftId',...fields[action]]));const d=draftOf(w,input.draftId,ctx);
    if(action==='deleteDraft')w.drafts=w.drafts.filter(x=>x!==d);
    else if(action==='changeMode'){assertMode(ctx,input.mode);d.mode=input.mode;}
    else if(action==='clear')d.lines=[];
    else if(action==='add'){check(qty(input.qty)&&text(input.removal)&&text(input.note));addLine(d,newLine(item(map,input.productId,'product'),input.qty,options(input.extras),input.removal,input.note,map,rev,at));}
    else {
      check(id(input.lineId));const l=d.lines.find(x=>x.id===input.lineId);check(l,409);
      if(action==='remove')d.lines=d.lines.filter(x=>x!==l);
      else if(action==='decrease'){takeLots(l,input.qty);if(!count(l))d.lines=d.lines.filter(x=>x!==l);}
      else if(action==='increase'){check(qty(input.qty));const p=item(map,l.productId,'product');const requested=new Map();for(const e of l.extras)requested.set(e.id,(requested.get(e.id)??0)+e.qty);addLine(d,newLine(p,input.qty,options([...requested].map(([id,qty])=>({id,qty}))),l.removal,l.note,map,rev,at));}
      else if(action==='personalize'){
        check(qty(input.qty)&&input.qty<=count(l)&&text(input.removal)&&text(input.note));const requested=options(input.extras);const current=map.get(l.productId);check(!requested.length||(l.productKind==='prepared'&&(!current||current.productKind==='prepared')));
        const selected=takeLots(l,input.qty);if(!count(l))d.lines=d.lines.filter(x=>x!==l);
        // EN: Each lot retains its own provenance, including retained extras. PT: Cada inclusão preserva sua proveniência, inclusive extras mantidos.
        for(const lot of selected){const extras=[];for(const e of requested){let remaining=e.qty;for(const prior of lot.extras.filter(x=>x.id===e.id)){const keep=Math.min(remaining,prior.qty);if(keep)extras.push({...prior,qty:keep});remaining-=keep;}if(remaining){check(current&&current.availability==='available'&&current.productKind==='prepared',409);extras.push(snapshotExtra(item(map,e.id,'extra'),remaining,rev,at));}}
          lot.extras=structuredClone(extras);addLine(d,{...l,id:randomUUID(),extras,removal:input.removal,note:input.note,lots:[lot]});}
      }
    }
    bounds(d);
  }
  w.revision=safe(w.revision+1);return w;
}
export function project(w,ctx,menu){const map=menuIndex(menu), available=(key,kind)=>map.get(key)?.kind===kind&&map.get(key)?.availability==='available';return {id:w.id,revision:w.revision,closed:w.closed,invalidatedDrafts:w.invalidatedDrafts??[],allowedModes:allowedModes(ctx),catalogRevision:menu.revision,drafts:w.drafts.filter(d=>allowedModes(ctx).includes(d.mode)).map(d=>{const lines=d.lines.map(l=>({id:l.id,productId:l.productId,code:l.code,name:l.name,productKind:l.productKind,baseCents:l.baseCents,qty:count(l),extras:groupedExtras(l.extras),removal:l.removal,note:l.note,priceChanged:(map.has(l.productId)&&map.get(l.productId).priceCents!==l.baseCents)||l.extras.some(e=>map.has(e.id)&&map.get(e.id).priceCents!==e.priceCents),blocked:!available(l.productId,'product')||l.extras.some(e=>!available(e.id,'extra'))|| (l.extras.length>0&&map.get(l.productId)?.productKind!=='prepared'),...lineTotal(l)}));return {id:d.id,mode:d.mode,lines,itemsSubtotalCents:lines.reduce((s,l)=>safe(s+l.lineCents),0),deliveryFeeCents:null,blocked:lines.some(l=>l.blocked)};}),salesEnabled:false,paymentReceive:['order.current','order.financial','payment.view','payment.receive'].every(k=>ctx.allow(k)===true)};}
