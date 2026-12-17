/* ERP COMPANY — FOODMANAGER
 * @file src/core/audit/service.js
 * @module Audit
 * @layer Application
 * @description EN: Audit delivery.
 *              PT: Entrega de eventos.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 */

import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../http/problem.js';
import { entry } from './sanitizer.js';

export function createAudit({ company, unit, store, now = Date.now, warn = console.warn }) {
  const make = (event, facts) => entry(company, unit, now(), event, facts);
  function signal() {
    try { warn('audit.unavailable'); } catch { /* EN: No secrets. PT: Sem segredos. */ }
  }
  async function record(event, facts, required = false) {
    const row = make(event, facts);
    try { await store.append(row); }
    catch {
      signal();
      if (required) throw new HttpProblem(503);
      try { await store.defer(row); } catch { signal(); }
    }
  }
  // EN: Persist intent before a privileged change. Success travels with the same atomic write.
  // PT: Registrar intenção antes da mudança privilegiada. O sucesso segue na mesma gravação atômica.
  async function stage(doc, event, facts, critical = false) {
    const row = make(event, facts);
    if (critical) {
      const intent = { ...row, result: 'attempt', channel: 'technical' };
      row.attempt = intent._id;
      row._id = randomUUID();
      try { await store.append(intent); }
      catch { signal(); throw new HttpProblem(503); }
    }
    (doc.auditPending ??= []).push(row);
    return row;
  }
  async function publish(source, doc, row) {
    if (!row) return;
    try { await store.deliver(source, doc._id, row); }
    catch { signal(); }
  }
  let running = false;
  async function recover() {
    if (running) return;
    running = true;
    try { await store.recover(); }
    catch { signal(); }
    finally { running = false; }
  }
  async function page(input) {
    const { limit, cursor, result } = input ?? {};
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 ||
        ![null, 'success', 'denied'].includes(result) ||
        (cursor !== null && (!Number.isSafeInteger(cursor?.at) ||
        typeof cursor.id !== 'string' || !/^[a-f0-9-]{36}$/.test(cursor.id)))) throw new HttpProblem(422);
    return store.page({ limit, cursor, result });
  }
  return { stage, publish, record, recover, page };
}
