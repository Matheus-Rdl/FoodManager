/* ERP COMPANY — FOODMANAGER
 * @file src/core/database/connections.js
 * @module Database
 * @layer Infrastructure
 * @description EN: Isolated connection lifecycle per registered company.
 *              PT: Ciclo de conexão isolado por empresa registrada.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | INIT | Connection manager / Gerenciador de conexões
 */

import { MongoClient } from 'mongodb';

const unavailable = () => new Error('Company database unavailable.');
// EN: Internal service only; no request header, URI, or database name is trusted.
// PT: Serviço interno; não confia em cabeçalho, URI ou nome de banco da requisição.
export function createConnectionManager(registry, clientFactory = (uri, options) => new MongoClient(uri, options)) {
  const pools = new Map();
  let closed = false;
  let closing;
  async function connect(record) {
    let client;
    try {
      client = clientFactory('mongodb://127.0.0.1:27018', {
        auth: { username: record.username, password: record.password },
        authSource: record.database,
        directConnection: true,
        maxPoolSize: 5,
        minPoolSize: 0,
        serverSelectionTimeoutMS: 3000,
        connectTimeoutMS: 3000,
        waitQueueTimeoutMS: 3000,
        socketTimeoutMS: 5000
      });
      await client.connect();
      const db = client.db(record.database);
      await db.command({ ping: 1 }, { maxTimeMS: 2000 });
      return { client, db };
    } catch {
      try { await client?.close(); } catch { /* EN: No secrets. PT: Sem segredos. */ }
      throw unavailable();
    }
  }
  async function getDatabase(id) {
    const record = registry.lookup(id);
    if (closed || !record) throw unavailable();
    if (!pools.has(id)) {
      const pending = connect(record).catch(() => {
        pools.delete(id);
        throw unavailable();
      });
      pools.set(id, pending);
    }
    const connection = await pools.get(id);
    if (closed) throw unavailable();
    return connection.db;
  }
  async function readiness() {
    if (closed || registry.ids.length === 0) return false;
    const results = await Promise.allSettled(registry.ids.map(async id => {
      const db = await getDatabase(id);
      await db.command({ ping: 1 }, { maxTimeMS: 2000 });
    }));
    return !closed && results.every(result => result.status === 'fulfilled');
  }
  function close() {
    if (!closing) {
      closed = true;
      closing = (async () => {
        const pending = [...pools.values()];
        const results = await Promise.allSettled(pending.map(async promise => {
          let connection;
          try { connection = await promise; } catch { return; }
          await connection.client.close();
        }));
        pools.clear();
        if (results.some(result => result.status === 'rejected')) throw unavailable();
      })();
    }
    return closing;
  }
  return Object.freeze({ getDatabase, readiness, close });
}
