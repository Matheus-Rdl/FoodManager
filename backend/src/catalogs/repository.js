/* ERP COMPANY — FOODMANAGER
 * @file src/catalogs/repository.js
 * @module Catalogs
 * @layer Data
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.23.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.23.0 | Matheus Rodrigues | FEAT | Atomic shift restoration event and audit / Evento atômico de restauração e auditoria
 * @history 2026-12-22 | 0.22.0 | Matheus Rodrigues | FEAT | Operational menu and availability / Cardápio operacional e disponibilidade
 * @history 2026-12-22 | 0.21.0 | Matheus Rodrigues | FEAT | Authorized atomic price changes / Alterações atômicas de preços autorizadas
 * @history 2026-12-22 | 0.20.1 | Matheus Rodrigues | DOCS | Header history reconciliation / Conciliação do histórico do cabeçalho
 * @history 2026-12-22 | 0.20.0 | Matheus Rodrigues | FEAT | Separate extra events and history / Eventos e histórico separados de acréscimos
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 */

import { HttpProblem } from '../core/http/problem.js';

export function catalogStore(connections, context, namespace = '') {
  const { company, unit, actor, deviceId, trail, labUnit } = context;
  const source = 'catalogs_v1';
  const prefix = JSON.stringify(namespace ? [company, unit, namespace] : [company, unit]) + ':';
  const db = async () => (await connections.getDatabase(company)).collection(source);
  const filter = { company, unit, labUnit: labUnit ?? null, _id: { $gte: prefix, $lt: prefix + '~' } };
  // EN: Ordered immutable events, one revision per unit, including atomic shift batches.
  // PT: Eventos imutáveis ordenados, uma revisão por unidade, incluindo lotes atômicos de expediente.
  async function load(personId, readConcern) {
    const rows = new Map();
    const links = new Map(), changes = [], products = new Map(), fillings = new Map(), extras = new Map();
    const restoredShifts = new Map();
    let revision = 0;
    const cursor = (await db()).find(filter, { projection: { record:1, revision:1, at:1, actor:1 }, ...(readConcern ? {readConcern} : {}) }).sort({ _id:1 });
    for await (const row of cursor) {
      if (row.revision !== ++revision) throw new HttpProblem(503);
      // EN: Compete for the same revision. PT: Uma única sequência arbitra vínculo e inativação.
      if (row.record.type === 'menu_shift_restoration') {
        const {id,openedAt,changes:restored}=row.record;
        if(typeof id!=='string'||! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id)||!Number.isSafeInteger(openedAt)||openedAt<=0||restoredShifts.has(id)||!Array.isArray(restored))throw new HttpProblem(503);
        const eligible=new Set([...products.values(),...extras.values()].filter(p=>p.active===true&&p.availability==='next'&&Number.isSafeInteger(p.availabilityAt)&&p.availabilityAt<openedAt));
        if(restored.length!==eligible.size)throw new HttpProblem(503);
        const seen=new Set();
        for(const change of restored){
          if(!change||typeof change!=='object')throw new HttpProblem(503);
          const map=change.type==='product'?products:change.type==='product_extra'?extras:null;
          const old=map?.get(change.id),key=JSON.stringify([change.type,change.id]);
          if(!old||seen.has(key)||!eligible.has(old)||old.revision!==change.previousRevision||change.previous!=='next'||change.next!=='available')throw new HttpProblem(503);
          seen.add(key);
          map.set(old.id,{...old,availability:'available',availabilityAt:openedAt,revision:old.revision+1,updatedAt:row.at,updatedBy:row.actor});
        }
        restoredShifts.set(id,openedAt);
        continue;
      }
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
    return { revision, entries:[...rows.values()], assignments, changes, products:[...products.values()], fillings:[...fillings.values()], extras:[...extras.values()], restoredShifts };
  }
  async function append(revision, { record, action, priceChange, availabilityChange }, verify) {
    const collection = await db();
    const doc = { _id:prefix + String(revision).padStart(16,'0'), company, unit, actor, at:Date.now(),
      revision, action, record, ...(priceChange ? {priceChange} : {}), ...(availabilityChange ? {availabilityChange} : {}), ...(labUnit ? { labUnit } : {}) };
    const eventName = record.type==='menu_shift_restoration' ? 'menu.shiftRestored' : record.type==='assignment' ? (record.lifecycleEvent ? 'person.lifecycleChanged' : 'person.linked') :
      record.type==='product' ? 'product.' + action : record.type==='product_extra' ? 'product.extra.' + action : record.type==='product_filling' ? 'product.filling.' + action : 'catalog.' + action;
    const event = await trail.stage(doc, eventName, {actor, deviceId, target:record.id, historyIndex:revision}, true);
    const events=[event];
    if(record.type==='menu_shift_restoration')for(const change of record.changes){
      events.push(await trail.stage(doc,change.type==='product'?'product.availabilityChanged':'product.extra.availabilityChanged',{actor,deviceId,target:change.id,historyIndex:revision},true));
    }
    await verify();
    try {
      await collection.insertOne(doc, { writeConcern:{w:'majority',j:true} });
    } catch (error) {
      if (error.code === 11000) throw new HttpProblem(409);
      throw error;
    }
    for(const row of events)await trail.publish(source,doc,row);
  }
  // EN: Bound the response to one item. PT: Restringir versões ao item desta unidade.
  async function history(id, before = null, jobs = false) {
    return (await db()).find({ ...filter, 'record.id':id,
        ...(jobs ? {'record.type':'job_function'} : {'record.type':{$nin:['product','product_filling','product_extra','menu_shift_restoration']}}), ...(before ? {revision:{$lt:before}} : {}) },
      { projection:{ _id:0, revision:1, action:1, actor:1, at:1, record:1 } })
      .sort({ _id:-1 }).limit(jobs ? 21 : 20).toArray();
  }
  return {load,append,history};
}
