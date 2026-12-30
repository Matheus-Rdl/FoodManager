/* ERP COMPANY — FOODMANAGER
 * @file src/core/audit/repository.js
 * @module Audit
 * @layer Infrastructure
 * @description EN: Audit storage.
 *              PT: Persistência da auditoria.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.16.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.16.2 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-27 | 0.16.1 | Matheus Rodrigues | FEAT | Recover order audit intents / Recuperar intenções de auditoria de pedidos
 * @history 2026-12-23 | 0.16.0 | Matheus Rodrigues | FEAT | Recover cash audit queue / Recuperar fila de auditoria do Caixa
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Single-use grants / Autorizações de uso único
 */

import { isDeepStrictEqual } from 'node:util';

// EN: No update/delete API for the journal. Acknowledgements touch only the source queue.
// PT: Sem API de edição ou exclusão do histórico. A confirmação só afeta a fila de origem.
export function mongoAudit(connections, company, unit) {
  const scope = { company, unit };
  const sources = ['auth_accounts_v1', 'auth_devices_v1', 'technical_identities_v1', 'technical_grants_v1',
    'company_settings_v1', 'unit_settings_v1', 'catalogs_v1', 'people_v1', 'people_fields_v1', 'cash_sessions_v1', 'orders_v1', 'delivery_regions_v1', 'delivery_settings_v1'];
  const collection = async name => (await connections.getDatabase(company)).collection(name);
  const journal = () => collection('security_audit_v1');
  async function append(row) {
    if (row.company !== company || row.unit !== unit) throw new TypeError();
    const db = await journal();
    try {
      await db.insertOne(row, { writeConcern: { w: 'majority', j: true } });
    } catch (error) {
      if (error.code !== 11000 || !isDeepStrictEqual(await db.findOne({ _id: row._id, ...scope }), row)) throw error;
    }
  }
  async function deliver(source, key, row) {
    if (!sources.includes(source)) throw new TypeError();
    await append(row);
    const filter = source === sources[0] ? { company } : scope;
    await (await collection(source)).updateOne({ ...filter, _id: key },
      { $pull: { auditPending: { ...scope, _id: row._id } } });
  }
  async function defer(row) {
    if (row.company !== company || row.unit !== unit || row.result !== 'denied') throw new TypeError();
    await (await collection('security_pending_v1')).insertOne(row);
  }
  async function recover() {
    const rejected = await collection('security_pending_v1');
    for await (const row of rejected.find(scope)) {
      await append(row);
      await rejected.deleteOne({ ...scope, _id: row._id });
    }
    for (const source of sources) {
      const filter = source === sources[0] ? { company } : scope;
      const cursor = (await collection(source)).find({ ...filter, auditPending: { $elemMatch: scope } },
        { projection: { auditPending: 1 } });
      for await (const doc of cursor) {
        for (const row of doc.auditPending) {
          if (row.company === company && row.unit === unit) await deliver(source, doc._id, row);
        }
      }
    }
  }
  async function page({ limit, cursor, result }) {
    const query = { ...scope, channel: 'business' };
    if (result !== null) query.result = result;
    if (cursor) query.$or = [{ at: { $lt: cursor.at } }, { at: cursor.at, _id: { $lt: cursor.id } }];
    const rows = await (await journal()).find(query, { projection: { _id: 1, at: 1, event: 1,
      result: 1, roles: 1, actor: 1, target: 1, deviceId: 1, before: 1, after: 1, historyIndex: 1 } })
      .sort({ at: -1, _id: -1 }).limit(limit + 1).toArray();
    const more = rows.length > limit;
    if (more) rows.pop();
    const last = rows.at(-1);
    return { rows, next: more ? { at: last.at, id: last._id } : null };
  }
  return { append, defer, deliver, recover, page };
}
