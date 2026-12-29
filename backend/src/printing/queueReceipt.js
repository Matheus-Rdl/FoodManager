/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueReceipt.js
 * @module Printing
 * @layer Application
 * @description EN: Original queue receipt projection / PT: Projeção da via original da fila
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.4
 * @status Development
 * @scope Dine-in/takeaway; synthetic lab
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FIX | Separate product code from operational notes / Separa código de observações operacionais
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Event projection / Projeção de eventos
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Normalize extras for receipt / Normaliza acréscimos da via
 */
import {renderReceipt} from './escpos.js';
// EN: Order extras are per product unit; renderer expects total per line. No mutation or financial recalculation.
// PT: Acréscimos do pedido são por unidade; renderizador espera total da linha. Sem mutação ou recálculo financeiro.
export function renderQueueOriginal(job,{businessName,displayDate}={}){
  const p=job?.payload,s=p?.snapshot;
  if(job?.event!=='original'||p.event!=='original'||!['dineIn','takeaway'].includes(s?.mode)||!['kitchen','customer'].includes(job.via))throw Error('Via original não suportada.');
  return renderFull(job,{businessName,displayDate});
}
function renderFull(job,{businessName,displayDate},event='original',reason=''){
  const p=job.payload,s=p.snapshot;
  const normalized=structuredClone(s);
  for(const line of normalized.lines){
    if(!Number.isSafeInteger(line.qty)||line.qty<1)throw Error('Quantidade inválida.');
    for(const e of line.extras){const n=e.qty*line.qty;if(!Number.isSafeInteger(e.qty)||e.qty<1||!Number.isSafeInteger(n)||n<1||n>10000)throw Error('Acréscimo inválido.');e.qty=n;}
  }
  // EN: Renderer rejects controls; explicit newline normalization preserves the note text. PT: Normaliza quebras da observação sem alterar o texto original.
  if(typeof normalized.note==='string')normalized.note=normalized.note.replace(/\n/g,' ');
  return renderReceipt({...normalized,businessName,number:p.number,displayDate},{via:job.via,event,reason});
}

// EN: Compare operational variants, not prices, lot IDs or line IDs. A changed personalization
// removes the old variant and adds the new one. PT: Compara variantes operacionais, não preços,
// lotes ou IDs de linhas. Personalização alterada retira a variante antiga e adiciona a nova.
const text=s=>{if(typeof s!=='string')throw Error('Texto de alteração inválido.');return s.replace(/\n/g,' ').trim();};
function variants(snapshot,customer=false){
  if(!Array.isArray(snapshot?.lines)||snapshot.lines.length>100)throw Error('Snapshot inválido.');
  const groups=new Map();
  for(const l of snapshot.lines){
    if(!Number.isSafeInteger(l.qty)||l.qty<1||!Array.isArray(l.extras)||l.extras.length>20)throw Error('Linha inválida.');
    const extras=l.extras.map(e=>{if(!Number.isSafeInteger(e.qty)||e.qty<1)throw Error('Acréscimo inválido.');return [e.id,text(e.name),e.qty];}).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
    const removal=text(l.removal??''),note=text(l.note??''),name=text(l.name),code=String(l.code??'');
    if(!name||!customer&&!code)throw Error('Identificação inválida.');
    const key=JSON.stringify([l.productId,code,name,l.productKind,extras,removal,note]);
    const description=[...extras.map(e=>`+ ${e[1]} (${e[2]} por unidade)`),...(removal?[`Retirar: ${removal}`]:[]),...(note?[`Obs. item: ${note}`]:[])].join(' / ');
    const qty=(groups.get(key)?.qty??0)+l.qty;if(!Number.isSafeInteger(qty)||qty>10000)throw Error('Quantidade de alteração inválida.');
    groups.set(key,{name,code,qty,note:description});
  }
  return groups;
}
export function projectQueueChanges(before,after,customer=false){
  const a=variants(before,customer),b=variants(after,customer),changes=[];
  for(const [key,l] of a){const qty=l.qty-(b.get(key)?.qty??0);if(qty>0)changes.push({...l,qty,action:'remove'});}
  for(const [key,l] of b){const qty=l.qty-(a.get(key)?.qty??0);if(qty>0)changes.push({...l,qty,action:'add'});}
  const oldNote=text(before.note??''),newNote=text(after.note??'');
  if(oldNote!==newNote)changes.push({action:'adjust',qty:1,name:'OBSERVAÇÃO DO PEDIDO',note:newNote||'Remover observação anterior'});
  if(!changes.length)changes.push({action:'adjust',qty:1,name:'PEDIDO',note:'Sem alteração de itens para produção. Conferir com recepção.'});
  if(changes.length>100||changes.some(c=>c.note.length>500))throw Error('Alteração excede capacidade do template; conferir manualmente.');
  return changes;
}
export function renderQueueEvent(job,options={}){
  const p=job?.payload,s=p?.snapshot;
  if(job?.event==='original')return renderQueueOriginal(job,options);
  if(job?.event==='manual'){
    const m=p?.manual;if(!m||!['firstManual','reprint','recovery'].includes(m.kind)||!['kitchen','customer'].includes(job.via)||!['dineIn','takeaway'].includes(s?.mode)||!['original','change','cancel'].includes(p.event))throw Error('Via manual inválida.');
    if(m.kind==='firstManual'&&(job.via!=='customer'||p.event==='original'))throw Error('Primeira via inválida.');
    const reason=text(m.reason);if(!reason||reason.length>250)throw Error('Motivo inválido.');
    if(p.event==='original')return renderFull(job,options,'reprint',m.kind==='recovery'?'RECUPERAÇÃO - CONFERIR VIA ANTERIOR. '+reason:reason);
    if(p.before?.mode!==s.mode)throw Error('Evento manual inválido.');
    const changes=p.event==='change'?projectQueueChanges(p.before,s,job.via==='customer'):[];
    // EN: Preserve event-specific instructions; never render a cancellation as a full order.
    // PT: Preservar instruções do evento; nunca renderizar cancelamento como pedido integral.
    const why=m.kind==='recovery'?'RECUPERAÇÃO - CONFERIR VIA ANTERIOR. '+reason:m.kind==='reprint'?'REIMPRESSÃO - NÃO PRODUZIR NOVAMENTE SEM CONFERIR. '+reason:'VIA MANUAL - '+reason;
    return renderReceipt({...s,lines:[],businessName:options.businessName,number:p.number,displayDate:options.displayDate},{via:job.via,event:p.event,reason:why,changes});
  }
  if(!['change','cancel'].includes(job?.event)||job.via!=='kitchen'||p?.event!==job.event||!['dineIn','takeaway'].includes(s?.mode)||p.before?.mode!==s.mode)throw Error('Evento não suportado.');
  const reason=text(p.reason),changes=job.event==='change'?projectQueueChanges(p.before,s):[];
  return renderReceipt({...s,lines:[],businessName:options.businessName,number:p.number,displayDate:options.displayDate},{via:'kitchen',event:job.event,reason,changes});
}
