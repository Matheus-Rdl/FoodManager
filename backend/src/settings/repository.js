/* ERP COMPANY — FOODMANAGER
 * @file src/settings/repository.js
 * @module Settings
 * @layer Data
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.12.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

import { HttpProblem } from '../core/http/problem.js';

// EN: Append one version per write. PT: A chave única da próxima versão arbitra escritas concorrentes.
export function settingsRepository(connections, context, group) {
  const { company, unit, deviceId, labUnit } = context;
  const shared = group === 'business';
  const source = shared ? 'company_settings_v1' : 'unit_settings_v1';
  const key = JSON.stringify([company, labUnit ?? null, shared ? null : unit, group, group === 'audio' ? deviceId : null]) + ':';
  const collection = async () => (await connections.getDatabase(company)).collection(source);
  const filter = { company, ...(shared ? {} : { unit }), group, _id: { $gte: key, $lt: key + '~' } };
  async function latest() {
    return (await collection()).findOne(filter, { sort: { _id: -1 } });
  }
  async function append(revision, value, verify) {
    const { actor, trail } = context;
    const db = await collection();
    const doc = { _id: key + String(revision).padStart(16,'0'), company, unit, group, actor, revision, value,
      at: Date.now(), ...(labUnit ? { labUnit } : {}) };
    const event = await trail.stage(doc, 'settings.saved', { actor, deviceId, target: group, historyIndex: revision }, true);
    await verify();
    try {
      await db.insertOne(doc, { writeConcern: { w: 'majority', j: true } });
    } catch (error) {
      if (error.code === 11000) throw new HttpProblem(409);
      throw error;
    }
    await trail.publish(source, doc, event);
    return doc;
  }
  async function version(revision) {
    return (await collection()).findOne({ ...filter, _id: key + String(revision).padStart(16,'0'), revision });
  }
  return { latest, append, version };
}
