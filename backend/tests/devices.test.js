/* ERP COMPANY — FOODMANAGER
 * @file tests/devices.test.js
 * @module Authentication
 * @layer Test
 * @description EN: Device lifecycle tests.
 *              PT: Testes do ciclo de dispositivos.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.8.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | TEST | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | TEST | Device authorization / Autorização de dispositivos
 */

// EN: Legacy suites isolate the journal. PT: Suítes anteriores isolam o histórico.
const trail = { async record() {}, async stage() {}, async publish() {} };
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDevices } from '../src/auth/devices.js';

const scope = { company: 'alpha', unit: 'loja' };
const account = (role, denials = []) => ({ actor: role, company: scope.company, member: true, active: true,
  units: [scope.unit], access: [{ unit: scope.unit, roles: [role], grants: [], denials, custom: [] }] });
const owner = account('owner');
const staff = account('attendant');
const manager = account('manager');
const approved = { name: 'PDV', purpose: 'Caixa', confirm: true, expiresAt: null };
function fixture() {
  const docs = new Map();
  let time = 100;
  const store = {
    async find(q) {
      return structuredClone([...docs.values()].find(d => Object.entries(q).every(([k,v]) => d[k] === v)));
    },
    async list() { return structuredClone([...docs.values()]); },
    async save(d, rev) {
      if (docs.get(d._id)?.revision !== rev) return false;
      docs.set(d._id, structuredClone({ ...d, revision: (rev ?? 0) + 1 }));
      return true;
    },
    async invalidate() {},
  };
  const config = { trail, ...scope, store, now: () => time };
  const api = createDevices({ ...config, authorizeSetup: (_, ctx) => ({ ...ctx, actor: 'tech',
    role: 'technicalAdmin', mfa: true, expiresAt: time + 1 }) });
  return { ...api, config, advance: ms => { time += ms; } };
}

test('D1 • sem credencial, pendente, vínculo antigo e usuário comum', async () => {
  const f = fixture();
  const { token, data } = await f.enroll(staff);
  const input = { ...approved, id: data.id };
  for (const cookie of [null, token]) await assert.rejects(f.check(cookie), { status: 401 });
  for (const actor of [staff, account('manager', ['device.approve']), { ...manager, company: 'beta' },
    { ...manager, units: ['outra'] }]) await assert.rejects(f.manage(actor, 'approve', input), { status: 403 });
  await f.manage(manager, 'approve', input);
  await assert.rejects(f.check(token, {}), { status: 401 });
  assert.ok(await f.check(token));
  await assert.rejects(f.manage(manager, 'approve', input), { status: 409 });
});

test('D2 • emissão fechada por padrão, proprietário, prazo, disputa e uso único', async () => {
  const f = fixture();
  await assert.rejects(createDevices(f.config).issue('owner'), { status: 403 });
  const first = await f.issue('owner');
  f.advance(1800000);
  await assert.rejects(f.enroll(owner, first.code), { status: 403 });
  const { code } = await f.issue('owner');
  await assert.rejects(f.enroll(manager, code), { status: 403 });
  await assert.rejects(f.enroll({ ...owner, actor: 'other' }, code), { status: 403 });
  const race = await Promise.allSettled([f.enroll(owner, code), f.enroll(owner, code)]);
  assert.equal(race.filter(r => r.status === 'fulfilled').length, 1);
  await assert.rejects(f.enroll(owner, code), { status: 403 });
  await assert.rejects(f.issue('owner'), { status: 409 });
});

test('D3/D5 • suspensão, retomada sem ressuscitar sessões e revogação definitiva', async () => {
  const f = fixture();
  const { token, data: { id } } = await f.enroll(staff);
  await f.manage(manager, 'approve', { ...approved, id });
  const generation = await f.check(token);
  await assert.rejects(f.manage(manager, 'suspend', { id, reason: ' ' }), { status: 409 });
  await f.manage(manager, 'suspend', { id, reason: 'Manutenção' });
  await assert.rejects(f.check(token), { status: 401 });
  await f.manage(manager, 'resume', { id });
  await assert.rejects(f.check(token, { generation }), { status: 401 });
  await f.manage(owner, 'revoke', { id, confirm: true, reason: 'Perda' });
  await assert.rejects(f.check(token), { status: 401 });
  await assert.rejects(f.manage(manager, 'resume', { id }), { status: 409 });
  const history = await f.manage(owner, 'history', { id });
  assert.deepEqual(history.map(x => x.event), ['request','approve','suspend','resume','revoke']);
  assert.ok(!JSON.stringify(history).includes(token));
});

test('D4/D6 • apenas o dispositivo temporário vence, inclusive no limite exato', async () => {
  const f = fixture();
  const second = await f.enroll(staff);
  await f.manage(owner, 'approve', { ...approved, id: second.data.id });
  const { token, data: { id } } = await f.enroll(staff);
  const limit = 30 * 86400000;
  for (const expiresAt of [100, limit + 101]) {
    await assert.rejects(f.manage(manager, 'approve', { ...approved, id, expiresAt }), { status: 422 });
  }
  await f.manage(owner, 'approve', { ...approved, id, expiresAt: limit + 100 });
  f.advance(limit - 1);
  await f.check(token);
  f.advance(1);
  await assert.rejects(f.check(token), { status: 401 });
  await f.check(second.token);
  assert.equal((await f.manage(owner, 'list')).find(d => d.id === id).state, 'expired');
});
