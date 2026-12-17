/* ERP COMPANY — FOODMANAGER
 * @file src/core/technical/repository.js
 * @module TechnicalIdentity
 * @layer Infrastructure
 * @description EN: Technical identities.
 *              PT: Identidades técnicas.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.1 | Matheus Rodrigues | FEAT | Technical identity and MFA / Identidade técnica e MFA
 */

export const source = 'technical_identities_v1';

export function mongoTechnical(connections, company, unit) {
  const collection = async () => (await connections.getDatabase(company)).collection(source);
  const writeConcern = { w: 'majority', j: true };
  return {
    async read(_id) {
      return (await collection()).findOne({ _id, company, unit }, { projection: { auditPending: 0 } });
    },
    // EN: Compare revisions without replacing the queue. PT: Comparar revisões sem substituir a fila.
    async save(doc, row) {
      const { _id, revision, ...state } = doc;
      if (state.company !== company || state.unit !== unit ||
          row.company !== company || row.unit !== unit) throw new TypeError();
      const db = await collection();
      if (revision === 0) {
        try {
          await db.insertOne({ ...doc, revision: 1, auditPending: [row] }, { writeConcern });
          return true;
        } catch (error) {
          if (error.code !== 11000) throw error;
          return false;
        }
      }
      const result = await db.updateOne({ _id, revision, company, unit },
        { $set: state, $inc: { revision: 1 }, $push: { auditPending: row } }, { writeConcern });
      return result.matchedCount === 1;
    },
  };
}
