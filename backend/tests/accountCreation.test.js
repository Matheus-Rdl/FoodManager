/* ERP COMPANY — FOODMANAGER
 * @file tests/accountCreation.test.js
 * @module Authentication
 * @layer Tests
 * @description EN: Initial account permissions tests / PT: Testes das permissões iniciais da conta
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.18.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | TEST | Account creation permissions / Permissões na criação de contas
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { accountBinding } from '../src/catalogs/jobRights.js';
import { evaluate } from '../src/auth/authorization.js';

const unit = 'loja';
const company = 'alpha';

const manager = {
  unit,
  manageJobs: true,
  allow: () => true,
};

const primary = {
  id: randomUUID(),
  type: 'job_function',
  name: 'Atendente',
  active: true,
  actions: ['staff.create', 'order.dineIn'],
};

function account(binding) {
  return {
    actor: randomUUID(),
    company,
    active: true,
    member: true,
    units: [unit],
    access: [binding],
  };
}

test('30.4.1 • permissões iniciais exclusivamente pela função principal', () => {
  const binding = accountBinding(primary, manager);

  assert.deepEqual(binding, {
    unit,
    roles: [],
    grants: ['staff.create', 'order.dineIn'],
    denials: [],
    custom: [],
  });
});

test('30.4.1 • função sem ações não recebe permissões implícitas', () => {
  const binding = accountBinding({ ...primary, actions: [] }, manager);

  assert.deepEqual(binding.roles, []);
  assert.deepEqual(binding.grants, []);
  assert.deepEqual(binding.denials, []);
  assert.deepEqual(binding.custom, []);
});

test('30.4.1 • nome da função não concede autoridade administrativa', () => {
  const binding = accountBinding({
    ...primary,
    name: 'Administrador',
    actions: [],
  }, manager);

  assert.deepEqual(binding.roles, []);
  assert.deepEqual(binding.grants, []);
});

test('30.4.1 • perfil antigo não concede permissões implícitas', () => {
  const binding = accountBinding({
    ...primary,
    profile: 'owner',
  }, manager);

  assert.deepEqual(binding.roles, []);
  assert.deepEqual(binding.grants, primary.actions);
});

test('30.4.1 • recusar gestão não autorizada', () => {
  assert.throws(() => accountBinding(primary, {
    ...manager,
    manageJobs: false,
  }), { status: 403 });
});

test('30.4.1 • recusar função ausente, inválida ou inativa', () => {
  for (const job of [
    null,
    {},
    { ...primary, id: 'invalid' },
    { ...primary, active: false },
    { ...primary, type: 'expense_category' },
  ]) {
    assert.throws(() => accountBinding(job, manager), { status: 422 });
  }
});

test('30.4.1 • recusar unidade inválida', () => {
  for (const invalid of [null, undefined, '', '   ', 123]) {
    assert.throws(() => accountBinding(primary, {
      ...manager,
      unit: invalid,
    }), { status: 422 });
  }
});

test('30.4.1 • recusar ações desconhecidas, administrativas ou duplicadas', () => {
  for (const actions of [
    ['unknown.action'],
    ['access.edit'],
    ['manager.disable'],
    ['staff.create', 'staff.create'],
    'staff.create',
    {},
  ]) {
    assert.throws(() => accountBinding({
      ...primary,
      actions,
    }, manager), { status: 422 });
  }
});

test('30.4.1 • gestor não concede ação que não possui', () => {
  assert.throws(() => accountBinding(primary, {
    ...manager,
    allow: key => key !== 'order.dineIn',
  }), { status: 403 });
});

test('30.4.1 • permissões válidas limitadas à empresa e unidade', () => {
  const record = account(accountBinding(primary, manager));

  assert.equal(
    evaluate(record, company, unit, 'staff.create', { company, unit }),
    'allow',
  );

  assert.equal(
    evaluate(record, company, unit, 'order.dineIn', { company, unit }),
    'allow',
  );

  assert.equal(
    evaluate(record, company, unit, 'access.edit', { company, unit }),
    'deny',
  );

  assert.equal(
    evaluate(record, company, 'outra', 'staff.create', {
      company,
      unit: 'outra',
    }),
    'deny',
  );

  assert.equal(
    evaluate(record, 'beta', unit, 'staff.create', {
      company: 'beta',
      unit,
    }),
    'deny',
  );
});

test('30.4.1 • veto explícito prevalece sobre a concessão inicial', () => {
  const binding = accountBinding(primary, manager);
  binding.denials.push('staff.create');

  const record = account(binding);

  assert.equal(
    evaluate(record, company, unit, 'staff.create', { company, unit }),
    'deny',
  );
});

test('30.4.1 • conta inativa ou sem vínculo não recebe acesso', () => {
  const binding = accountBinding(primary, manager);

  for (const patch of [{ active: false }, { member: false }]) {
    const record = { ...account(binding), ...patch };

    assert.equal(
      evaluate(record, company, unit, 'staff.create', { company, unit }),
      'deny',
    );
  }
});

test('30.4.1 • criação do vínculo não modifica a função original', () => {
  const before = structuredClone(primary);
  const binding = accountBinding(primary, manager);

  binding.grants.push('sales.total');

  assert.deepEqual(primary, before);
});