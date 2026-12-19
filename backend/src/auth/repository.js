/* ERP COMPANY — FOODMANAGER
 * @file src/auth/repository.js
 * @module Authentication
 * @layer Infrastructure
 * @description EN: Atomic account persistence and account creation.
 *              PT: Persistência atômica e criação de contas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.7.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-18 | 0.7.0 | Matheus Rodrigues | FIX | Company-scoped account persistence / Persistência de contas com isolamento empresarial
 * @history 2026-12-18 | 0.6.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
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
    async byName(name) {
      return (await collection()).findOne({ company, _id: name });
    },
    async byToken(hash) {
      return (await collection()).findOne({ company, 'sessions.hash': hash });
    },
    async byGrant(hash) {
      return (await collection()).findOne({ company, 'firstGrant.hash': hash });
    },
    async byActor(actor) {
      return (await collection()).find({ company, actor }).toArray();
    },
    // EN: Protect managed accounts against concurrent duplicate links.
    // PT: Proteger contas gerenciadas contra vínculos duplicados simultâneos.
    async create(record) {
      if (!record || record.company !== company || typeof record._id !== 'string' || !record._id.trim() ||
          typeof record.actor !== 'string' || !record.actor.trim()) throw new TypeError('Invalid account record');
      const store = await collection();
      await store.createIndex({ company: 1, actor: 1 }, {
        name: 'auth_managed_actor_unique_v1', unique: true, partialFilterExpression: { managedAccount: true },
      });
      if (await store.findOne({ company, actor: record.actor })) return false;
      try {
        const result = await store.insertOne({ ...record, managedAccount: true });
        return result.acknowledged === true;
      } catch (error) {
        if (error?.code === 11000) return false;
        throw error;
      }
    },
    // EN: Preserve company isolation and optimistic concurrency during account updates.
    // PT: Preservar o isolamento empresarial e a concorrência otimista nas atualizações de contas.
    async save(record, revision) {
      if (!record || record.company !== company ||
          typeof record._id !== 'string' || !record._id.trim() ||
          typeof revision !== 'string' || !revision.trim()) {
        throw new TypeError('Invalid account update');
      }
      const result = await (await collection()).replaceOne({
        company,
        _id: record._id,
        revision,
      }, record);
      return result.matchedCount === 1;
    },
  };
}