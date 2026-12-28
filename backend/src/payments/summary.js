/* ERP COMPANY — FOODMANAGER
 * @file src/payments/summary.js
 * @module Payments
 * @layer Domain
 * @description EN: Live shift receipt preview / PT: Prévia de recebimentos do expediente
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Net cash projection / Projeção líquida de caixa
 */
import {check} from '../orders/model.js';
import {financial} from './model.js';
const sum=(a,b)=>{const n=a+b;check(Number.isSafeInteger(n)&&n>=0,503);return n;};
// EN: Live preview only, not a closing snapshot or bank settlement. PT: Prévia corrente, não fechamento nem liquidação bancária.
export function cashSummary(rows){
  check(Array.isArray(rows)&&rows.length<=1000,503);
  const grouped=new Map(),ids=new Set();let netCents=0,salesCents=0,pendingCents=0,refundPendingCents=0;
  for(const row of rows){check(!ids.has(row.id),503);ids.add(row.id);const f=financial(row);netCents=sum(netCents,f.receivedCents);salesCents=sum(salesCents,f.totalCents);pendingCents=sum(pendingCents,Math.max(0,f.balanceCents));refundPendingCents=sum(refundPendingCents,Math.max(0,-f.balanceCents));
    for(const r of f.receipts){const key=JSON.stringify([r.method,r.terminalId]),g=grouped.get(key)??{method:r.method,terminalId:r.terminalId,terminalCode:r.terminalCode,receivedCents:0,refundedCents:0,netCents:0};g.receivedCents=sum(g.receivedCents,r.amountCents);g.refundedCents=sum(g.refundedCents,r.refundedCents);g.netCents=sum(g.netCents,r.amountCents-r.refundedCents);grouped.set(key,g);}
  }
  return {orders:rows.length,salesCents,netCents,pendingCents,refundPendingCents,methods:[...grouped.values()]};
}
