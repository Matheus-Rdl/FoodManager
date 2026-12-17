/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/grantRepository.js
 * @module TechnicalOperations
 * @layer Infrastructure
 * @description EN: Atomic grants.
 *              PT: Autorizações atômicas.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Atomic grants / Autorizações atômicas
 */

export const source = 'technical_grants_v1';

export function mongoGrants(connections, company, unit) {
  const scope = { company, unit };
  const collection = async () => (await connections.getDatabase(company)).collection(source);
  const writeConcern = { w: 'majority', j: true };
  return {
    async insert(doc) {
      await (await collection()).insertOne({ ...doc, ...scope }, { writeConcern });
    },
    async read(_id, actor) {
      return (await collection()).findOne({ ...scope, _id, actor, state: 'open' });
    },
    // EN: Server time and one conditional write arbitrate simultaneous requests.
    // PT: Hora do banco e escrita condicional decidem entre solicitações simultâneas.
    async close(doc, state, row) {
      const { _id, actor, action, target, deviceId, expiresAt, nonce } = doc;
      const result = await (await collection()).updateOne({
        ...scope, _id, actor, action, target, deviceId, expiresAt, nonce, state: 'open',
        $expr: { $gt: ['$expiresAt', { $toLong: '$$NOW' }] },
      }, { $set: { state, closedAt: row.at }, $push: { auditPending: row } }, { writeConcern });
      return result.matchedCount === 1;
    },
  };
}
