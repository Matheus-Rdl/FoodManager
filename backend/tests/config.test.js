/* ERP COMPANY — FOODMANAGER
 * @file tests/config.test.js
 * @module Configuration
 * @layer Test
 * @description EN: Check environment validation and file loading.
 *              PT: Testa validação e leitura do ambiente.
 * @author ERP Company (elaboração assistida)
 * @created 2026-12-15
 * @lastModified 2026-12-15
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-15 | 0.1.0 | ERP Company | TEST |
 *          Initial backend foundation / Fundação inicial do backend
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readConfig, loadEnvironment } from '../src/config/environment.js';

test('usa valores locais padrão e configuração imutável', () => {
  const config = readConfig({});
  assert.deepEqual(config, { nodeEnv: 'development', host: '127.0.0.1', port: 3001 });
  assert.ok(Object.isFrozen(config));
});
test('aceita porta válida e ambiente de teste', () => {
  assert.equal(readConfig({ NODE_ENV: 'test', PORT: '65535' }).port, 65535);
  assert.equal(readConfig({ PORT: '1' }).port, 1);
});
for (const port of ['', '0', '-1', '65536', '1.5', '1e3', ' 3001', '03001', 'abc']) {
  test(`rejeita porta inválida ${JSON.stringify(port)}`, () => assert.throws(() => readConfig({ PORT: port }), /PORT/));
}
for (const nodeEnv of ['production', 'staging', '', 'Development']) {
  test(`rejeita ambiente ${JSON.stringify(nodeEnv)}`, () => assert.throws(() => readConfig({ NODE_ENV: nodeEnv }), /NODE_ENV/));
}
for (const host of ['0.0.0.0', '::', 'localhost', '192.168.1.10', '']) {
  test(`rejeita endereço ${JSON.stringify(host)}`, () => assert.throws(() => readConfig({ HOST: host }), /HOST/));
}
test('carrega arquivo local opcional e mantém precedência do processo', () => {
  const folder = mkdtempSync(join(tmpdir(), 'foodmanager-env-'));
  const keys = ['NODE_ENV', 'HOST', 'PORT'];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  try {
    for (const key of keys) delete process.env[key];
    const path = join(folder, '.env');
    writeFileSync(path, 'NODE_ENV=test\nHOST=127.0.0.1\nPORT=3101\n');
    process.env.PORT = '3102';
    assert.deepEqual(loadEnvironment(path), { nodeEnv: 'test', host: '127.0.0.1', port: 3102 });
    assert.equal(loadEnvironment(join(folder, 'missing')).port, 3102);
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
    rmSync(folder, { recursive: true, force: true });
  }
});
