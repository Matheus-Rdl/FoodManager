/* ERP COMPANY — FOODMANAGER
 * @file tests/settings.test.js
 * @module Settings
 * @layer Tests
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

import test from 'node:test';
import assert from 'node:assert/strict';
import { checkValue, defaults } from '../src/settings/model.js';
import { lookupPostal } from '../src/settings/postal.js';
import { settingsRepository } from '../src/settings/repository.js';

const base = defaults('alpha');
test('28.2 • campos protegidos e dados inválidos', () => {
  for (const [group, patch] of [
    ['business',{ legal:'Exemplo', tax:'alterado' }], ['identity',{ name:' ', unit:'Matriz' }],
    ['limits',{ rows: Array(3).fill({attention:'10',critical:'10'}) }],
    ['contact',{ email:'inválido' }], ['service',{ preferred:3 }], ['regional',{zone:'Falso'}],
    ['address',{ zip:'1234' }], ['audio',{ sound:'true' }], ['hours',{ week:[] }],
    ['service',{ company:'beta' }], ['address',{ uf:'XX' }],
  ]) assert.throws(() => checkValue(group,{...base[group], ...patch},base[group]),{status:422});
  for (const key of Object.keys(base).slice(2)) checkValue(key,base[key],base[key]);
});
test('28.2 • CEP, resposta parcial, inexistente e falha do provedor', async () => {
  const query = body => lookupPostal('01001000', async (url, options) => {
    assert.equal(url,'https://viacep.com.br/ws/01001000/json/');
    assert.equal(options.redirect,'error');
    return Response.json(body);
  });
  assert.deepEqual(await query({ cep:'01001-000', uf:'SP', localidade:'São Paulo', extra:'ignorar' }),{ city:'São Paulo',uf:'SP' });
  assert.equal(await query({ erro:'true' }),null);
  await assert.rejects(query({ cep:'00000-000' }),{status:503});
  await assert.rejects(lookupPostal('123'),{status:422});
  await assert.rejects(lookupPostal('01001000', async () => { throw new Error(); }),{status:503});
});
test('28.2 • falha de auditoria ou revogação impede a escrita', async () => {
  let writes = 0;
  const db = { getDatabase: async () => ({collection: () => ({insertOne: async () => writes++})}) };
  const trail = { stage: async () => { throw new Error('audit'); } };
  const repo = settingsRepository(db,{company:'a',unit:'one',trail},'contact');
  await assert.rejects(repo.append(1,{},async () => {}),/audit/);
  trail.stage = async () => ({});
  await assert.rejects(repo.append(1,{},async () => { throw new Error('revoked'); }),/revoked/);
  assert.equal(writes,0);
});
