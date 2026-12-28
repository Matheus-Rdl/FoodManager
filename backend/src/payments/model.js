/* ERP COMPANY — FOODMANAGER
 * @file src/payments/model.js
 * @module Payments
 * @layer Domain
 * @description EN: Append-only receipt ledger and financial invariants / PT: Histórico financeiro imutável e invariantes
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-28 | 0.1.3 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | FIX | Reuse same cancellation right / Reutilizar direito de cancelamento
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Financial ledger / Registro financeiro
 */
import {capturePrintEvent} from '../printing/queueModel.js';
import {check,orderNote,cancelRight} from '../orders/model.js';
import {exact,id,revision,applyCommand,project,limits} from '../pdv/model.js';
const methods=['cash','pix','credit','debit'];
const card=m=>m==='credit'||m==='debit';
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const positive=n=>integer(n)&&n>0;
const sum=(a,b)=>{const s=a+b;check(integer(s),503);return s;};
const reason=v=>orderNote(v)&&v.trim().length>0;
const rights={receive:'payment.receive',correct:'payment.correct',refund:'payment.refund',discount:'order.discount',edit:'order.edit'};
const fields={receive:['methodId','terminalId','amountCents','tenderCents','confirmed'],correct:['receiptId','methodId','terminalId','tenderCents','confirmed','reason'],refund:['receiptId','amountCents','confirmed','reason'],discount:['kind','value','reason'],cancel:['reason'],edit:['commands','note','reason']};
const editKeys={add:['productId','qty','extras','removal','note'],increase:['lineId','qty'],decrease:['lineId','qty'],remove:['lineId'],personalize:['lineId','qty','extras','removal','note']};
export function shape(b){return exact(b,['operationId','expectedRevision','action','input'])&&id(b.operationId)&&revision(b.expectedRevision)&&Object.hasOwn(fields,b.action)&&(exact(b.input,fields[b.action])||b.action==='edit'&&exact(b.input,[...fields.edit,'expectedMenuRevision'])&&revision(b.input.expectedMenuRevision));}
export function allowed(row,ctx,action){
  if(!ctx.allow('order.current')||!ctx.allow('order.financial'))return false;
  if(action==='cancel')return ctx.allow(cancelRight(row));
  if(action==='edit'&&['ready','completed'].includes(row.state))return ctx.allow('order.edit')&&ctx.allow('order.editExceptional');
  if(action==='discount')return ctx.allow('order.discount')||ctx.allow('order.discountFixed')||ctx.allow('order.courtesy');
  return Object.hasOwn(rights,action)&&ctx.allow(rights[action]);
}
// EN: Rebuild effective receipts from immutable entries; no overwrites. PT: Reconstruir recebimentos efetivos sem sobrescrever entradas.
export function financial(row){
  const receipts=new Map(),refunds=[];let gross=0,returned=0;
  check(Array.isArray(row.ledger??[]),503);
  if(!row.ledger)check(row.receivedCents===0,503);
  for(const e of row.ledger??[]){
    if(e.kind==='receive'){check(id(e.id)&&!receipts.has(e.id)&&positive(e.amountCents),503);gross=sum(gross,e.amountCents);receipts.set(e.id,{...e,refundedCents:0});}
    else if(e.kind==='correct'){const r=receipts.get(e.receiptId);check(r&&r.refundedCents===0&&e.amountCents===r.amountCents,503);Object.assign(r,e.classification);}
    else if(e.kind==='refund'){const r=receipts.get(e.receiptId);check(r&&positive(e.amountCents)&&e.amountCents<=r.amountCents-r.refundedCents,503);r.refundedCents=sum(r.refundedCents,e.amountCents);returned=sum(returned,e.amountCents);refunds.push(e);}
    else check(false,503);
  }
  const receivedCents=gross-returned,subtotalCents=row.lines.reduce((s,l)=>sum(s,l.lineCents),0),discountCents=row.discountCents??0;
  check(integer(discountCents)&&discountCents<=subtotalCents&&returned<=gross,503);
  const totalCents=row.state==='cancelled'?0:subtotalCents-discountCents,balanceCents=totalCents-receivedCents;
  const payment=balanceCents<0?'refundPending':balanceCents===0?'paid':receivedCents?'partial':'unpaid';
  return {subtotalCents,discountCents,totalCents,receivedCents,balanceCents,payment,receipts:[...receipts.values()],refunds};
}
function classification(input,amount,config,mode){
  check(id(input.methodId)&&input.confirmed===true);
  const m=config.methods.find(m=>m.id===input.methodId&&m.active===true&&m.channels.includes(mode)&&methods.includes(m.method));check(m,409);
  let terminal=null;
  if(card(m.method)){check(id(input.terminalId));terminal=config.terminals.find(t=>t.id===input.terminalId&&t.active===true&&t.accepted.includes(m.method)&&t.uses.includes(mode==='delivery'?'delivery':'counter'));check(terminal,409);}
  else check(input.terminalId===null);
  const tenderCents=m.method==='cash'?input.tenderCents:null;
  check(m.method==='cash'?integer(tenderCents)&&tenderCents>=amount:input.tenderCents===null);
  return {methodId:m.id,method:m.method,methodName:m.name,terminalId:terminal?.id??null,terminalCode:terminal?.code??null,tenderCents,changeCents:tenderCents===null?0:tenderCents-amount,confirmed:true};
}
// EN: Apply existing cart commands to isolated order lots; never trust client prices. PT: Reutilizar comandos do carrinho sobre lotes isolados, sem confiar em preços do cliente.
function edit(row,input,ctx,menu,at){
  check(Array.isArray(input.commands)&&input.commands.length<=100&&orderNote(input.note));
  let w={id:row.id,revision:0,closed:false,drafts:[{id:row.id,mode:row.mode,lines:row.lines.map(l=>{
    check(Array.isArray(l.lots)&&l.lots.length>0,503);
    const {qty,unitCents,lineCents,...raw}=structuredClone(l);raw.extras=structuredClone(raw.lots[0].extras);return raw;
  })}]};
  for(const c of input.commands){check(exact(c,['action','input'])&&Object.hasOwn(editKeys,c.action)&&exact(c.input,editKeys[c.action]));w=applyCommand(w,c.action,{...c.input,draftId:row.id},ctx,menu,at);}
  const draft=project(w,ctx,menu).drafts[0];check(draft?.lines.length&&draft.lines.length<=limits.lines,409);
  // EN: Existing unavailable items may be retained; add/increase/personalize validate new availability in the cart model.
  // PT: Itens históricos indisponíveis podem permanecer; novas inclusões validam disponibilidade no modelo do carrinho.
  return draft.lines.map(({priceChanged,blocked,...l})=>({...l,lots:structuredClone(w.drafts[0].lines.find(x=>x.id===l.id).lots)}));
}
export function transition(row,body,ctx,config,menu,at){
  check(shape(body));const {action,input,operationId}=body;check(allowed(row,ctx,action),403);
  const before=financial(row);check(row.state!=='cancelled'||action==='refund',409);
  const required=[action==='cancel'?cancelRight(row):action==='discount'?(input.kind==='cents'?'order.discountFixed':'order.discount'):rights[action]];
  if(action==='edit'&&['ready','completed'].includes(row.state))required.push('order.editExceptional');
  const next=structuredClone(row);next.ledger??=[];const identity={id:operationId,at,actor:ctx.actor,deviceId:ctx.deviceId};
  if(action==='receive'){
    check(positive(input.amountCents));check(input.amountCents<=before.balanceCents,409);
    const c=classification(input,input.amountCents,config,row.mode);if(c.method==='pix')required.push('payment.pix');
    if(before.receipts.some(r=>r.method!==c.method))required.push('payment.mixed');
    next.ledger.push({...identity,kind:'receive',amountCents:input.amountCents,...c});
  }else{
    check(reason(input.reason));
    if(action==='correct'||action==='refund'){
      check(id(input.receiptId));const r=before.receipts.find(r=>r.id===input.receiptId);check(r,409);
      if(action==='correct'){
        check(r.refundedCents===0,409);const c=classification(input,r.amountCents,config,row.mode);check(c.method!==r.method||c.terminalId!==r.terminalId,409);if(c.method==='pix')required.push('payment.pix');
        next.ledger.push({...identity,kind:'correct',receiptId:r.id,amountCents:r.amountCents,classification:c,reason:input.reason.trim()});
      }else{
        check(input.confirmed===true&&positive(input.amountCents));check(input.amountCents<=Math.min(-before.balanceCents,r.amountCents-r.refundedCents),409);
        next.ledger.push({...identity,kind:'refund',receiptId:r.id,amountCents:input.amountCents,methodId:r.methodId,method:r.method,terminalId:r.terminalId,terminalCode:r.terminalCode,reason:input.reason.trim()});
      }
    }else if(action==='discount'){
      check(['cents','basisPoints'].includes(input.kind)&&integer(input.value));check(input.kind==='cents'?input.value<=before.subtotalCents:input.value<=10000);
      next.discountCents=input.kind==='cents'?input.value:Number((BigInt(before.subtotalCents)*BigInt(input.value)+5000n)/10000n);
      check(next.discountCents!==before.discountCents,409);if(next.discountCents===before.subtotalCents)required.push('order.courtesy');
    }else if(action==='cancel')next.state='cancelled';
    else if(action==='edit'){
      next.lines=edit(row,input,ctx,menu,at);next.note=input.note.trim();check(next.lines.reduce((s,l)=>sum(s,l.lineCents),0)>=(next.discountCents??0),409);
      check(JSON.stringify([next.lines,next.note])!==JSON.stringify([row.lines,row.note??'']),409);
    }
  }
  check(required.every(k=>ctx.allow(k)),403);
  const after=financial(next);Object.assign(next,{totalCents:after.totalCents,receivedCents:after.receivedCents,payment:after.payment});
  const change={action:'finance.'+action,at,actor:ctx.actor,deviceId:ctx.deviceId,revision:row.revision+1,reason:input.reason?.trim()??null,before:{state:row.state,totalCents:before.totalCents,receivedCents:before.receivedCents,discountCents:before.discountCents},after:{state:next.state,totalCents:after.totalCents,receivedCents:after.receivedCents,discountCents:after.discountCents}};
  if(action==='edit'){change.before.lines=row.lines;change.before.note=row.note??'';change.after.lines=next.lines;change.after.note=next.note;}
  // EN: Persist a distinct future print intent; no physical printing here. PT: Intenção de alteração distinta, sem impressão física.
  if(['edit','cancel'].includes(action)){
    next.printIntent.push({id:row.id+':'+action+':'+change.revision,kind:action==='edit'?'alteration':'cancellation',state:'pendingIntegration'});
    (next.printOutbox??=[]).push(capturePrintEvent(next,{event:action==='edit'?'change':'cancel',revision:change.revision,at,actor:ctx.actor,reason:change.reason,previous:row}));
  }
  return {next,change,required};
}
