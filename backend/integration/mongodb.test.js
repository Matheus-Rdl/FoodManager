/* ERP COMPANY — FOODMANAGER
 * @file integration/mongodb.test.js
 * @module Database/Tenancy
 * @layer Test
 * @description EN: Real database authorization test; synthetic fixtures only.
 *              PT: Teste real de autorização no banco; somente dados sintéticos.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.2.0 | Matheus Rodrigues | TEST | Real isolation / Isolamento real
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {MongoClient} from 'mongodb';
import {loadEnvironment} from '../src/config/environment.js';
import {readCompanyRegistry} from '../src/core/tenancy/registry.js';
import {createConnectionManager} from '../src/core/database/connections.js';

test('two local databases enforce company credentials and deny cross reads/writes', async () => {
  loadEnvironment();
  const reg = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  assert.deepEqual([...reg.ids].sort(), ['alpha','beta'], 'Configure only alpha and beta synthetic companies.');
  const clients = new Map();
  const manager = createConnectionManager(reg,(uri,options)=>{
    const c = new MongoClient(uri,options);
    clients.set(options.authSource,c);
    return c;
  });
  const fixture = randomUUID();
  const collection = 'commit20_isolation_probe';
  const databases = [];
  try {
    assert.equal(await manager.readiness(),true,'Local test server unavailable or credentials invalid.');
    const [a,b] = await Promise.all([manager.getDatabase('alpha'),manager.getDatabase('beta')]);
    for (const db of [a,b]) {
      const info = await db.command({connectionStatus:1});
      const roles = info.authInfo.authenticatedUserRoles;
      assert.deepEqual(roles,[{role:'readWrite',db:db.databaseName}], 'Require only the company readWrite role.');
      databases.push(db);
      await db.collection(collection).insertOne({_id:fixture, company:db.databaseName});
      assert.equal((await db.collection(collection).findOne({_id:fixture})).company, db.databaseName);
    }
    for (const [own,other] of [[a,b],[b,a]]) {
      const foreign = clients.get(own.databaseName).db(other.databaseName).collection(collection);
      await assert.rejects(foreign.findOne({_id:fixture}), e=>e.code===13);
      await assert.rejects(foreign.updateOne({_id:randomUUID()},{$set:{probe:true}}), e=>e.code===13);
    }
  } finally {
    try {
      // EN: Delete only the unique fixture created by this run; never drop any database.
      // PT: Exclui apenas o registro único deste teste; nunca apaga bancos.
      await Promise.all(databases.map(db=>db.collection(collection).deleteOne({_id:fixture})));
    } finally { await manager.close(); }
  }
});
