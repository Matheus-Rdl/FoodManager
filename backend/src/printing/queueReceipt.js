/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueReceipt.js
 * @module Printing
 * @layer Application
 * @description EN: Original queue receipt projection / PT: Projeção da via original da fila
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-28
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Original dine-in/takeaway only; synthetic lab
 * @erpCore Adaptable
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Normalize extras for receipt / Normaliza acréscimos da via
 */
import {renderReceipt} from './escpos.js';
// EN: Order extras are per product unit; renderer expects total per line. No mutation or financial recalculation.
// PT: Acréscimos do pedido são por unidade; renderizador espera total da linha. Sem mutação ou recálculo financeiro.
export function renderQueueOriginal(job,{businessName,displayDate}={}){
  const p=job?.payload,s=p?.snapshot;
  if(job?.event!=='original'||p.event!=='original'||!['dineIn','takeaway'].includes(s?.mode)||!['kitchen','customer'].includes(job.via))throw Error('Via original não suportada.');
  const normalized=structuredClone(s);
  for(const line of normalized.lines){
    if(!Number.isSafeInteger(line.qty)||line.qty<1)throw Error('Quantidade inválida.');
    for(const e of line.extras){const n=e.qty*line.qty;if(!Number.isSafeInteger(e.qty)||e.qty<1||!Number.isSafeInteger(n)||n<1||n>10000)throw Error('Acréscimo inválido.');e.qty=n;}
  }
  // EN: Renderer rejects controls; explicit newline normalization preserves the note text. PT: Normaliza quebras da observação sem alterar o texto original.
  if(typeof normalized.note==='string')normalized.note=normalized.note.replace(/\n/g,' ');
  return renderReceipt({...normalized,businessName,number:p.number,displayDate},{via:job.via});
}
