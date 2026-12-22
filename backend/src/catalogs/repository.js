/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/repository.js
 * @module Catalogs
 * @layer Data
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 0.20.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | FEAT | Separate extra events and history / Eventos e histórico separados de acréscimos
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Absence integration / Integração de ausências
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Explicit laboratory scope / Escopo explícito do laboratório
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import { HttpProblem } from '../core/http/problem.js';

export function catalogStore(connections, context, namespace = '') {
  const { company, unit, actor, deviceId, trail, labUnit } = context;
  const source = 'catalogs_v1';
  const prefix = JSON.stringify(namespace ? [company, unit, namespace] : [company, unit]) + ':';
  const db = async () => (await connections.getDatabase(company)).collection(source);
  const filter = { company, unit, labUnit: labUnit ?? null, _id: { $gte: prefix, $lt: prefix + '~' } };
  // EN: Ordered immutable events, one version per unit. PT: Cada revisão guarda só o item alterado.
  async function load(personId) {
    const rows = new Map();
    const links = new Map(), changes = [], products = new Map(), fillings = new Map(), extras = new Map();
    let revision = 0;
    const cursor = (await db()).find(filter, { projection: { record:1, revision:1, at:1, actor:1 } }).sort({ _id:1 });
    for await (const row of cursor) {
      if (row.revision !== ++revision) throw new HttpProblem(503);
      // EN: Compete for the same revision. PT: Uma única sequência arbitra vínculo e inativação.
      if (row.record.type === 'assignment') {
        links.set(row.record.id,row.record);
        if (row.record.id === personId) changes.push({at:row.at,actor:row.actor,...row.record.snapshot,
          ...(row.record.lifecycleEvent ? {lifecycleEvent:{type:row.record.lifecycleEvent.type,
            effectiveDate:row.record.lifecycleEvent.effectiveDate}} : {})});
        continue;
      }
      // EN: Separate projections, same atomic revision. PT: Projeções distintas, mesma revisão atômica.
      if (row.record.type === 'product') { products.set(row.record.id, {...row.record}); continue; }
      if (row.record.type === 'product_extra') { extras.set(row.record.id, {...row.record}); continue; }
      if (row.record.type === 'product_filling') { fillings.set(row.record.id, {...row.record}); continue; }
      rows.set(row.record.id, { ...row.record, changedAt:row.at, changedBy:row.actor });
    }
    const assignments=[...links.values()];
    for (const job of rows.values()) if (job.type==='job_function') {
      job.primaryCount=assignments.filter(a=>a.lifecycle?.status!=='terminated' && a.primary===job.id).length;
      job.extraCount=assignments.filter(a=>a.lifecycle?.status!=='terminated' && a.extra.includes(job.id)).length;
    }
    return { revision, entries:[...rows.values()], assignments, changes, products:[...products.values()], fillings:[...fillings.values()], extras:[...extras.values()] };
  }
  async function append(revision, { record, action }, verify) {
    const collection = await db();
    const doc = { _id:prefix + String(revision).padStart(16,'0'), company, unit, actor, at:Date.now(),
      revision, action, record, ...(labUnit ? { labUnit } : {}) };
    const eventName = record.type==='assignment' ? (record.lifecycleEvent ? 'person.lifecycleChanged' : 'person.linked') :
      record.type==='product' ? 'product.' + action : record.type==='product_extra' ? 'product.extra.' + action : record.type==='product_filling' ? 'product.filling.' + action : 'catalog.' + action;
    const event = await trail.stage(doc, eventName, {actor, deviceId, target:record.id, historyIndex:revision}, true);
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
  async function history(id, before = null, jobs = false) {
    return (await db()).find({ ...filter, 'record.id':id,
        ...(jobs ? {'record.type':'job_function'} : {'record.type':{$nin:['product','product_filling','product_extra']}}), ...(before ? {revision:{$lt:before}} : {}) },
      { projection:{ _id:0, revision:1, action:1, actor:1, at:1, record:1 } })
      .sort({ _id:-1 }).limit(jobs ? 21 : 20).toArray();
  }
  return {load,append,history};
}
