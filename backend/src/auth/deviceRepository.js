/* ERP COMPANY — FOODMANAGER
 * @file src/auth/deviceRepository.js
 * @module Authentication
 * @layer Infrastructure
 * @description EN: Scoped device records.
 *              PT: Registros de dispositivos por escopo.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.7.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 */

import { randomUUID } from 'node:crypto';

// EN: Scope every lookup and invalidate only the old generation.
// PT: Restringir todas as buscas e invalidar apenas a geração antiga.
export function mongoDevices(connections, company, unit) {
  const scope = { company, unit };
  async function collection(name = 'auth_devices_v1') {
    return (await connections.getDatabase(company)).collection(name);
  }
  return {
    async find(filter) { return (await collection()).findOne({ ...filter, ...scope }); },
    async list() { return (await collection()).find(scope).toArray(); },
    async save(doc, previous) {
      const db = await collection();
      const record = { ...doc, ...scope, revision: randomUUID() };
      if (previous) {
        // EN: Activity must never overwrite or delay revocation.
        // PT: A atividade não pode sobrescrever nem atrasar a revogação.
        const fields = { ...record };
        delete fields._id;
        delete fields.lastAccess;
        const unset = {};
        for (const key of ['codeHash', 'hash', 'generation']) {
          if (!Object.hasOwn(fields, key)) unset[key] = '';
        }
        const update = { $set: fields };
        if (Object.keys(unset).length) update.$unset = unset;
        const result = await db.updateOne({ ...scope, _id: doc._id, revision: previous }, update);
        return result.matchedCount === 1;
      }
      try { await db.insertOne(record); return true; }
      catch (error) { if (error.code === 11000) return false; throw error; }
    },
    async touch(doc, time) {
      await (await collection()).updateOne({ ...scope, _id: doc._id, generation: doc.generation,
        state: 'authorized' }, { $max: { lastAccess: time } });
    },
    async invalidate(generation) {
      const accounts = await collection('auth_accounts_v1');
      const binding = { unit, generation };
      await accounts.updateMany({ company, sessions: { $elemMatch: binding } },
        { $pull: { sessions: binding }, $set: { revision: randomUUID() } });
      await accounts.updateMany({ company, 'firstGrant.unit': unit, 'firstGrant.generation': generation },
        { $unset: { firstGrant: '' }, $set: { revision: randomUUID() } });
    },
  };
}
