/* ERP COMPANY — FOODMANAGER
 * @file integration/lab27.js
 * @module Authentication
 * @layer Tests
 * @description EN: Isolated login lab / PT: Laboratório de acesso isolado
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.15
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.19.15 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.19.14 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.19.13 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-29 | 0.19.12 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-28 | 0.19.11 | Matheus Rodrigues | FEAT | Limited monitor projection / Projeção delimitada do monitor
 * @history 2026-12-28 | 0.19.10 | Matheus Rodrigues | FEAT | Scoped agent authorization / Autorização delimitada do agente
 * @history 2026-12-28 | 0.19.9 | Matheus Rodrigues | TEST | Scoped printing harness / Controle de impressão delimitado
 */

import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { once } from 'node:events';
import { access } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { createApp } from '../src/app.js';
import { hashPassword, temporaryPassword } from '../src/auth/password.js';
import { createAuth } from '../src/auth/service.js';
import { mongoAccounts } from '../src/auth/repository.js';
import { createDevices } from '../src/auth/devices.js';
import { mongoDevices } from '../src/auth/deviceRepository.js';
import { createAudit } from '../src/core/audit/service.js';
import { mongoAudit } from '../src/core/audit/repository.js';
import { createJobRightsResolver } from '../src/people/jobRightsResolver.js';
import {createPrintQueue} from '../src/printing/queueService.js';
import {printQueueStore} from '../src/printing/queueRepository.js';
import { createCashQaControls } from './cashQaControls.js';

// EN: Test-only fixture, no public provisioning route. PT: Dados isolados, sem rota pública de provisionamento.
export async function startLab(webRoot = fileURLToPath(new URL('../../frontend/dist/', import.meta.url)), {cashQa=false,printingQa=false} = {}) {
  // EN: Explicit null enables HTTP-only tests without a UI build. PT: null explícito permite testes HTTP sem build da UI.
  if (webRoot !== null) await access(join(webRoot, 'index.html'));
  loadEnvironment();
  const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);
  if ([...registry.ids].sort().join(',') !== 'alpha,beta') throw new Error('Test registry required');
  const connections = createConnectionManager(registry);
  const company = 'alpha', unit = 'lab_' + randomBytes(12).toString('hex');
  const scope = { company, unit };
  const accounts = [];
  let db, server, closing=false;
  async function close() {
    closing=true;
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    try {
      if (db) {
        for (const { username, actor } of accounts) {
          await db.collection('auth_accounts_v1').deleteOne({ _id: username, actor, company, units: [unit] });
        }

        // EN: Remove managed accounts created exclusively within this synthetic unit.
        // PT: Remover contas gerenciadas criadas exclusivamente nesta unidade sintética.
        await db.collection('auth_accounts_v1').deleteMany({
          company,
          units: [unit],
          managedAccount: true,
        });

        for (const name of ['company_settings_v1', 'unit_settings_v1', 'catalogs_v1', 'people_v1', 'people_fields_v1', 'cash_sessions_v1', 'orders_v1', 'print_jobs_v1', 'delivery_regions_v1', 'delivery_settings_v1']) {
          await db.collection(name).deleteMany({ ...scope, labUnit: unit });
        }
        await db.collection('product_sequences_v1').deleteOne({_id:JSON.stringify([company,unit]),company,labUnit:unit});
        for (const name of ['auth_devices_v1', 'security_audit_v1', 'security_pending_v1']) await db.collection(name).deleteMany(scope);
      }
    } finally { await connections.close(); }
  }
  try {
    const database = await connections.getDatabase(company);
    if (database.databaseName !== 'foodmanager_test_alpha') throw new Error('Test database required');
    db = database;
    const profiles = [
      ['proprietario', 'owner'], ['primeiro', 'attendant'], ['cancelar', 'attendant'],
      ['gestor', 'manager'], ['gerente', 'supervisor'], ['atendente', 'attendant'],
      ['producao', 'production'], ['motoboy', 'courier'], ['recepcao', 'reception'],
      ['personalizado', 'attendant', { custom: [['order.delivery']], grants: ['staff.create'],
        denials: ['order.current', 'order.dineIn', 'order.takeaway'] }],
      ['restrito', 'manager', { denials: ['finance.gross', 'category.rename'] }],
    ];
    for (const [label, role, changes] of profiles) {
      const username = label + '_' + unit.slice(-8), actor = randomUUID(), password = temporaryPassword();
      const hash = await hashPassword(password);
      const ordinary = !['primeiro', 'cancelar'].includes(label);
      const record = { _id: username, actor, company, revision: randomUUID(), units: [unit],
        access: [{ unit, roles: role ? [role] : [], grants: [], custom: [], denials: [], ...changes }],
        active: true, member: true, failures: [], sessions: [],
        ...(ordinary ? { passwordHash: hash } : { temporary: { hash, expiresAt: Date.now() + 3600000 } }) };
      await db.collection('auth_accounts_v1').insertOne(record);
      accounts.push({ username, actor, password });
    }
    // EN: Pre-stage only this synthetic unit. PT: Preparar somente a unidade sintética desta execução.
    const code = randomBytes(32).toString('base64url');
    await db.collection('auth_devices_v1').insertOne({ ...scope, _id: 'initial:' + JSON.stringify([company, unit]),
      revision: randomUUID(), owner: accounts[0].actor, state: 'setup', history: [],
      codeHash: createHash('sha256').update(code).digest('hex'), expiresAt: Date.now() + 1800000 });
    const qa = cashQa === true ? createCashQaControls(connections, scope) : null;
    let currentTrail;
    async function listen(port) {
      const trail = createAudit({ ...scope, store: mongoAudit(connections, company, unit) });
      const devices = createDevices({ ...scope, trail, store: mongoDevices(connections, company, unit) });
      const auth = createAuth({ ...scope, labUnit: unit, trail, devices, accounts: mongoAccounts(connections, company),
        resolveJobRights: createJobRightsResolver(connections, { ...scope, labUnit: unit }), write() {} });
      currentTrail=trail;
      server = createApp({ webRoot, setup: true, auth, connections: qa?.connections ?? connections, writeLog() {} }).listen(port, '127.0.0.1');
      await once(server, 'listening');
    }
    await listen(0);
    const port = server.address().port;
    // EN: Recreate HTTP app and services on the same test origin; preserve MongoDB and cookies.
    // PT: Recriar app HTTP e serviços na mesma origem de teste; preservar MongoDB e cookies.
    async function restartHttp(){
      if(!qa||!server.listening)throw new Error('QA HTTP server required');
      await new Promise((resolve,reject)=>{server.close(error=>error?reject(error):resolve());server.closeAllConnections();});
      await listen(port);
    }
    // EN: Node-only synthetic queue harness; never mounted as an HTTP endpoint.
    // PT: Controle sintético exclusivo de Node; nunca montado como rota HTTP.
    const printScope={...scope,labUnit:unit};
    const printAuthorize=async(c,action,station)=>!closing&&c.company===company&&c.unit===unit&&c.labUnit===unit&&['qa-worker','qa-pc','qa-tablet'].includes(station)&&['recover','reconcile','reserve','start','settle','inspect','cancelPending'].includes(action);
    const printHarness=(clock,manualSimulation=false)=>createPrintQueue({storeFor:c=>printQueueStore(connections,c),now:clock,authorize:printAuthorize,manualSimulation});
    // EN: Dynamic identity grants only queue operations in this synthetic unit.
    // PT: Identidade dinâmica concede somente operações da fila nesta unidade sintética.
    const agentQueue=(identity,manualSimulation=false)=>createPrintQueue({storeFor:c=>printQueueStore(connections,c),manualSimulation,authorize:async(c,action,station)=>!closing&&c.company===company&&c.unit===unit&&c.labUnit===unit&&['reserve','start','settle'].includes(action)&&await identity.authorize(c,action,station)});
    const printing={printHarness,printScope,printAuthorize,agentQueue,printStore:()=>printQueueStore(connections,printScope),inspectPrintJobs:()=>db.collection('print_jobs_v1').find(printScope,{projection:{_id:1,orderId:1,event:1,via:1,state:1,eventRevision:1,createdAt:1,resolution:1,'payload.number':1,'history.at':1}}).toArray()};
    return { origin: 'http://127.0.0.1:' + port, accounts, code, close,
      ...(printingQa===true?{printing}:{}),
      ...(qa?{cashQa:{setFault:qa.setFault,hits:qa.hits,sample:qa.sample,inspect:qa.inspect,inspectAudit:qa.inspectAudit,recoverAudit:()=>currentTrail.recover(),restartHttp,...printing,inspectOrders:()=>db.collection('orders_v1').find({...scope,labUnit:unit},{projection:{_id:0,id:1,number:1,state:1,payment:1,totalCents:1,receivedCents:1,ledger:1,revision:1,printIntent:1,printOutbox:1,history:1,auditPending:1,manualPrintRequests:1,manualPrintRevision:1}}).sort({number:1}).toArray()}}:{}) };
  } catch (error) {
    await close();
    throw error;
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    if (!process.stdout.isTTY) throw new Error('Interactive terminal required');
    const lab = await startLab();
    console.log('Laboratório 30.5.1 • janela privativa • ' + lab.origin);
    console.log('Configuração inicial • ' + lab.origin + '/configurar');
    console.log('Dados fictícios exclusivos desta execução. Não compartilhe nem registre esta tela.');
    for (const row of lab.accounts) console.log(row.username, ' • ', row.password);
    console.log('Ative o navegador com a conta proprietario e o código válido por 30 minutos:', lab.code);
    console.log('Encerre com Ctrl+C para limpar somente os registros gerados nesta execução.');
    const stop = async () => {
      try { await lab.close(); console.log('Laboratório encerrado.'); }
      catch { console.error('Limpeza incompleta. Revise o ambiente de teste.'); process.exitCode = 1; }
    };
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
  } catch {
    console.error('Verifique o terminal interativo, o build do frontend e o MongoDB de testes alpha e beta.');
    process.exitCode = 1;
  }
}