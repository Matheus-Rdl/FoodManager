/* ERP COMPANY — FOODMANAGER
 * @file src/pdv/service.js
 * @module PDV
 * @layer Application
 * @description EN: Scoped cart commands / PT: Comandos de carrinho por escopo
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Persist draft before consumption / Persistir rascunho antes de consumir
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | FEAT | Revalidate commands and receipts / Revalidar comandos e recibos
 */
import {createHash,randomUUID} from 'node:crypto';
import {HttpProblem} from '../core/http/problem.js';
import {applyCommand,project,allowedModes,id,revision,exact,menuIndex} from './model.js';
import {createWorkspaceStore,scopeKey,storeLimits} from './workspaceStore.js';
const fail=status=>{throw new HttpProblem(status);};
const assert=(v,status=422)=>{if(!v)fail(status);};
const canonical=v=>Array.isArray(v)?v.map(canonical):v!==null&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
const digest=v=>createHash('sha256').update(JSON.stringify(canonical(v))).digest('hex');
const fields=Object.freeze({createDraft:['mode'],deleteDraft:['draftId'],changeMode:['draftId','mode'],add:['draftId','productId','qty','extras','removal','note'],increase:['draftId','lineId','qty'],decrease:['draftId','lineId','qty'],remove:['draftId','lineId'],clear:['draftId'],personalize:['draftId','lineId','qty','extras','removal','note'],close:[]});
const shape=(action,input)=>Object.hasOwn(fields,action)&&exact(input,fields[action])&&Object.entries(input).every(([key,value])=>key==='extras'?Array.isArray(value)&&value.length<=20&&value.every(e=>exact(e,['id','qty'])&&typeof e.id==='string'&&typeof e.qty==='number'):['string','number'].includes(typeof value));
const authorized=c=>c&&['company','unit','actor','deviceId','sessionKey','rights'].every(k=>typeof c[k]==='string'&&c[k].length>0)&&typeof c.allow==='function'&&allowedModes(c).length>0&&c.allow('menu.read')===true&&c.allow('menu.availability.read')===true;
const open=c=>c?.status==='open'&&typeof c.shift?.id==='string'&&c.shift.id.length>0&&revision(c.revision);
const sameCash=(a,b)=>open(a)&&open(b)&&a.shift.id===b.shift.id&&a.revision===b.revision;

export function createPdvService({readCash,readMenu,store=createWorkspaceStore(),now=Date.now}={}){
  async function within(verify,fn){
    const initial=await verify();assert(authorized(initial),403);
    const key=scopeKey(initial);
    async function current(){
      const c=await verify();
      assert(authorized(c)&&scopeKey(c)===key&&c.rights===initial.rights,403);
      assert(Number.isSafeInteger(c.expiresAt)&&c.expiresAt>now(),401);
      return c;
    }
    return store.exclusive(key,()=>fn(initial,key,current));
  }
  // EN: Menu read reconciles the persisted opening. Cash is checked on both sides of it.
  // PT: A leitura do Cardápio concilia a abertura persistida. Conferir Caixa antes e depois.
  async function snapshot(current){
    const ctx=await current(),before=await readCash(ctx,current);
    assert(open(before),409);
    const menu=await readMenu(ctx,current);menuIndex(menu);
    const cash=await readCash(ctx,current),final=await current();
    assert(sameCash(before,cash),409);
    return {ctx:final,cash,menu};
  }
  async function confirm(s,current){
    const latest=await snapshot(current);
    assert(sameCash(s.cash,latest.cash)&&s.menu.revision===latest.menu.revision,409);
    return latest;
  }
  function live(r,s){assert(r.shift===s.cash.shift.id,409);return r;}
  function pruneModes(r,ctx){
    const modes=allowedModes(ctx),denied=r.drafts.filter(d=>!modes.includes(d.mode));
    if(denied.length){
      r.invalidatedDrafts=[...(r.invalidatedDrafts??[]),...denied.map(d=>({id:d.id,reason:'modeDenied'}))];
      r.drafts=r.drafts.filter(d=>modes.includes(d.mode));r.revision++;
    }
    return r;
  }
  function publish(r,s,{create=false}={}){
    r.expiresAt=s.ctx.expiresAt;
    const data=project(r,s.ctx,s.menu);store.save(r,{create});return data;
  }
  async function create(verify,correlation){
    assert(id(correlation));
    return within(verify,async(ctx,key,current)=>{
      const first=await snapshot(current),s=await confirm(first,current);
      let r=store.find(key,correlation);
      if(r){live(r,s);return publish(pruneModes(r,s.ctx),s);}
      store.retireOtherShifts(key,s.cash.shift.id);store.capacity(key);
      r={id:randomUUID(),correlation,scope:key,sessionKey:ctx.sessionKey,shift:s.cash.shift.id,revision:0,closed:false,drafts:[],invalidatedDrafts:[],operations:[],expiresAt:s.ctx.expiresAt};
      return publish(r,s,{create:true});
    });
  }
  async function read(verify,workspaceId,{correlation=false,operationId}={}){
    assert(id(workspaceId)&&(!operationId||id(operationId)));
    return within(verify,async(_ctx,key,current)=>{
      const r=correlation?store.find(key,workspaceId):store.get(workspaceId,key);assert(r,409);
      const first=await snapshot(current),s=await confirm(first,current);
      live(r,s);pruneModes(r,s.ctx);
      const receipt=operationId&&r.operations.find(o=>o.id===operationId),workspace=publish(r,s);
      if(operationId)assert(receipt,409);
      return operationId?{receipt:{operationId:receipt.id,appliedRevision:receipt.revision},workspace}:workspace;
    });
  }
  async function command(verify,workspaceId,body){
    assert(id(workspaceId)&&exact(body,['operationId','expectedRevision','action','input'])&&id(body.operationId)&&revision(body.expectedRevision)&&typeof body.action==='string'&&shape(body.action,body.input));
    return within(verify,async(_ctx,key,current)=>{
      let r=store.get(workspaceId,key);
      const s=await snapshot(current);live(r,s);
      const before=r.revision;pruneModes(r,s.ctx);
      if(before!==r.revision){publish(r,await confirm(s,current));fail(409);}
      const hash=digest(body),receipt=r.operations.find(o=>o.id===body.operationId);
      if(receipt){
        assert(receipt.hash===hash,409);
        return {receipt:{operationId:receipt.id,appliedRevision:receipt.revision},workspace:publish(r,await confirm(s,current))};
      }
      assert(!r.closed&&r.revision===body.expectedRevision,409);
      assert(r.operations.length<(body.action==='close'?storeLimits.operations:storeLimits.operations-1),409);
      r=applyCommand(r,body.action,body.input,s.ctx,s.menu,now());
      // EN: Recheck both revisions and authority before synchronous publication; no cross-collection transaction is claimed.
      // PT: Revalidar revisões e autoridade antes de publicar sem await; não presumir transação entre coleções.
      const confirmed=await confirm(s,current);
      r.operations.push({id:body.operationId,hash,revision:r.revision});
      return {receipt:{operationId:body.operationId,appliedRevision:r.revision},workspace:publish(r,confirmed)};
    });
  }
  // EN: Persist before consuming; uncertain writes leave the draft for recovery, not resubmission under a new identity.
  // PT: Persistir antes de consumir; gravação incerta preserva rascunho para recuperação, não reenvio com nova identidade.
  async function confirmDraft(verify,body,persist){
    return within(verify,async(_ctx,key,current)=>{
      const r=store.get(body.workspaceId,key),s=await snapshot(current);live(r,s);
      assert(!r.closed&&r.revision===body.expectedRevision,409);
      const draft=project(r,s.ctx,s.menu).drafts.find(d=>d.id===body.draftId);
      assert(draft&&draft.lines.length&&!draft.blocked,409);
      const raw=r.drafts.find(d=>d.id===body.draftId);
      // EN: Retain original price lots, not client totals. PT: Preservar lotes originais de preço, não totais do cliente.
      for(const line of draft.lines)line.lots=structuredClone(raw.lines.find(l=>l.id===line.id).lots);
      const result=await persist(draft,s.cash,()=>confirm(s,current));
      const latest=await current();r.drafts=r.drafts.filter(d=>d.id!==body.draftId);r.revision++;r.expiresAt=latest.expiresAt;store.save(r);
      return result;
    });
  }
  async function consumeConfirmed(verify,workspaceId,draftId){
    return within(verify,async(_ctx,key,current)=>{
      let r;try{r=store.get(workspaceId,key);}catch(e){if([403,409].includes(e.status))return;throw e;}
      if(r.drafts.some(d=>d.id===draftId)){const c=await current();r.drafts=r.drafts.filter(d=>d.id!==draftId);r.revision++;r.expiresAt=c.expiresAt;store.save(r);}
    });
  }
  return {create,read,command,confirmDraft,consumeConfirmed,purgeSession:store.purgeSession};
}
