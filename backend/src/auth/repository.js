/* ERP COMPANY — FOODMANAGER
 * @file src/auth/repository.js
 * @module Authentication
 * @layer Infrastructure
 * @description EN: Atomic account persistence.
 *              PT: Persistência atômica de contas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.5.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Atomic account persistence / Persistência atômica de contas
 */

// EN: One revision per company account, including its sessions and attempt window.
// PT: Uma revisão por conta empresarial, incluindo suas sessões e janela de tentativas.
export function mongoAccounts(connections, company) {
  async function collection() {
    return (await connections.getDatabase(company)).collection('auth_accounts_v1');
  }
  return {
    async byName(name) { return (await collection()).findOne({ _id: name }); },
    async byToken(hash) { return (await collection()).findOne({ 'sessions.hash': hash }); },
    async byGrant(hash) { return (await collection()).findOne({ 'firstGrant.hash': hash }); },
    async save(record, revision) {
      const result = await (await collection()).replaceOne({ _id: record._id, revision }, record);
      return result.matchedCount === 1;
    },
  };
}
