/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/repository.js
 * @module Catalogs
 * @layer Data
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.14.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import { HttpProblem } from '../core/http/problem.js';

export function catalogStore(connections, context, namespace = '') {
  const { company, unit, actor, deviceId, trail, labUnit } = context;
  const source = 'catalogs_v1';
  const prefix = JSON.stringify(namespace ? [company, unit, namespace] : [company, unit]) + ':';
  const db = async () => (await connections.getDatabase(company)).collection(source);
  const filter = { company, unit, _id: { $gte: prefix, $lt: prefix + '~' } };
  // EN: Ordered immutable events, one version per unit. PT: Cada revisão guarda só o item alterado.
  async function load() {
    const rows = new Map();
    let revision = 0;
    const cursor = (await db()).find(filter, { projection: { record:1, revision:1, at:1, actor:1 } }).sort({ _id:1 });
    for await (const row of cursor) {
      if (row.revision !== ++revision) throw new HttpProblem(503);
      rows.set(row.record.id, { ...row.record, changedAt:row.at, changedBy:row.actor });
    }
    return { revision, entries:[...rows.values()] };
  }
  async function append(revision, { record, action }, verify) {
    const collection = await db();
    const doc = { _id:prefix + String(revision).padStart(16,'0'), company, unit, actor, at:Date.now(),
      revision, action, record, ...(labUnit ? { labUnit } : {}) };
    const event = await trail.stage(doc, 'catalog.' + action, {actor, deviceId, target:record.id, historyIndex:revision}, true);
    await verify();
    try {
      await collection.insertOne(doc, { writeConcern:{w:'majority',j:true} });
    } catch (error) {
      if (error.code === 11000) throw new HttpProblem(409);
      throw error;
    }
    await trail.publish(source,doc,event);
  }
  // EN: Bound the response to one item. PT: Restringir versões ao item desta unidade.
  async function history(id) {
    return (await db()).find({ ...filter, 'record.id':id },
      { projection:{ _id:0, revision:1, action:1, actor:1, at:1, record:1 } })
      .sort({ _id:-1 }).limit(20).toArray();
  }
  return {load,append,history};
}
