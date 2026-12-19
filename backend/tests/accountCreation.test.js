/* ERP COMPANY — FOODMANAGER
 * @file tests/accountCreation.test.js
 * @module Authentication
 * @layer Tests
 * @description EN: Initial account permissions tests / PT: Testes das permissões iniciais da conta
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.18.0-rc.2
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | TEST | Permission selection and account lifecycle / Seleção de permissões e ciclo de vida da conta
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | TEST | Account creation permissions / Permissões na criação de contas
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { accountBinding, jobOptions, jobSelection, jobRightsChanged, preview } from '../src/catalogs/jobRights.js';
import { evaluate } from '../src/auth/authorization.js';
import { entry } from '../src/core/audit/sanitizer.js';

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

// EN: Permission selection must reflect the job, not the operator.
// PT: A seleção de permissões deve refletir a função, não o operador.
test('30.4.2 • listar todas as permissões disponíveis para a função', () => {
  const options = jobOptions(manager);
  const selection = jobSelection(primary, manager);

  assert.deepEqual(
    selection.map(item => item.key),
    options.choices.map(item => item.key),
  );

  assert.deepEqual(
    selection.filter(item => item.checked).map(item => item.key),
    primary.actions,
  );

  assert.ok(selection.some(item => !item.checked));
});

test('30.4.2 • função sem permissões apresenta todas as opções desmarcadas', () => {
  const selection = jobSelection({
    ...primary,
    actions: [],
  }, manager);

  assert.ok(selection.length > 0);
  assert.ok(selection.every(item => item.checked === false));
});

test('30.4.2 • permissão não delegável pelo gestor permanece visível e bloqueada', () => {
  const selection = jobSelection(primary, {
    ...manager,
    allow: key => key !== 'order.dineIn',
  });

  const selected = selection.find(item => item.key === 'order.dineIn');

  assert.equal(selected.checked, true);
  assert.equal(selected.editable, false);
});

test('30.4.2 • permissão não concedida permanece desmarcada mesmo quando o gestor a possui', () => {
  const selection = jobSelection(primary, manager);
  const selected = selection.find(item => item.key === 'sales.total');

  assert.equal(selected.checked, false);
  assert.equal(selected.editable, true);
});

test('30.4.2 • função inativa não permite editar permissões', () => {
  const selection = jobSelection({
    ...primary,
    active: false,
  }, manager);

  assert.ok(selection.every(item => item.editable === false));

  assert.deepEqual(
    selection.filter(item => item.checked).map(item => item.key),
    primary.actions,
  );
});

test('30.4.2 • seleção de permissões exige autoridade de gestão', () => {
  const unauthorized = {
    ...manager,
    manageJobs: false,
  };

  assert.equal(jobOptions(unauthorized), null);

  assert.throws(
    () => jobSelection(primary, unauthorized),
    { status: 403 },
  );
});

test('30.4.2 • seleção não modifica as permissões originais da função', () => {
  const before = structuredClone(primary);
  const selection = jobSelection(primary, manager);

  selection[0].checked = false;

  assert.deepEqual(primary, before);
});

test('30.4.2 • detectar permissões adicionadas e removidas', () => {
  const current = {
    ...primary,
    actions: ['order.dineIn', 'sales.total'],
  };

  assert.deepEqual(jobRightsChanged(primary, current), {
    changed: true,
    added: ['sales.total'],
    removed: ['staff.create'],
  });
});

test('30.4.2 • alteração na ordem das permissões não modifica direitos efetivos', () => {
  const current = {
    ...primary,
    actions: [...primary.actions].reverse(),
  };

  assert.deepEqual(jobRightsChanged(primary, current), {
    changed: false,
    added: [],
    removed: [],
  });
});

test('30.4.2 • retirada de todas as permissões é identificada corretamente', () => {
  assert.deepEqual(jobRightsChanged(primary, {
    ...primary,
    actions: [],
  }), {
    changed: true,
    added: [],
    removed: primary.actions,
  });
});

test('30.4.2 • simulação de funções não modifica permissões da conta', () => {
  const extra = {
    ...primary,
    id: randomUUID(),
    name: 'Caixa',
    actions: ['sales.total'],
  };

  const record = account(accountBinding(primary, manager));
  const before = structuredClone(record);

  const result = preview([primary, extra], [primary.id, extra.id]);

  assert.deepEqual(result.actions, [
    'staff.create',
    'order.dineIn',
    'sales.total',
  ]);

  assert.deepEqual(record, before);
});

test('30.4.2 • simulação rejeita funções duplicadas ou inativas', () => {
  assert.throws(
    () => preview([primary], [primary.id, primary.id]),
    { status: 422 },
  );

  assert.throws(
    () => preview([{ ...primary, active: false }], [primary.id]),
    { status: 422 },
  );
});

test('30.4.2 • conta suspensa perde acesso mesmo mantendo permissões cadastradas', () => {
  const record = account(accountBinding(primary, manager));
  const before = structuredClone(record.access);

  record.active = false;

  for (const action of primary.actions) {
    assert.equal(
      evaluate(record, company, unit, action, { company, unit }),
      'deny',
    );
  }

  assert.deepEqual(record.access, before);
});

test('30.4.2 • reativação não concede permissões adicionais', () => {
  const record = account(accountBinding(primary, manager));

  record.active = false;
  record.active = true;

  assert.equal(
    evaluate(record, company, unit, 'staff.create', { company, unit }),
    'allow',
  );

  assert.equal(
    evaluate(record, company, unit, 'sales.total', { company, unit }),
    'deny',
  );

  assert.equal(
    evaluate(record, company, unit, 'access.edit', { company, unit }),
    'deny',
  );
});

test('30.4.2 • conta sem vínculo permanece bloqueada mesmo quando ativa', () => {
  const record = account(accountBinding(primary, manager));

  record.member = false;
  record.active = true;

  assert.equal(
    evaluate(record, company, unit, 'staff.create', { company, unit }),
    'deny',
  );
});

// EN: Account audit events must never contain credentials.
// PT: Eventos de auditoria de contas nunca devem conter credenciais.
test('30.4.2 • auditoria aceita eventos conhecidos do ciclo de vida da conta', () => {
  const events = [
    'account.created',
    'account.suspended',
    'account.reactivated',
    'account.passwordReset',
    'account.sessionsRevoked',
    'account.terminated',
    'account.permissionsChanged',
  ];

  for (const event of events) {
    const row = entry(company, unit, Date.now(), event);

    assert.equal(row.event, event);
    assert.equal(row.channel, 'business');
    assert.equal(row.result, 'success');
  }
});

test('30.4.2 • auditoria registra estados permitidos da conta', () => {
  const actor = randomUUID();
  const target = randomUUID();

  const row = entry(company, unit, Date.now(), 'account.suspended', {
    actor,
    target,
    action: 'suspend',
    before: 'active',
    after: 'suspended',
  });

  assert.equal(row.actor, actor);
  assert.equal(row.target, target);
  assert.equal(row.action, 'suspend');
  assert.equal(row.before, 'active');
  assert.equal(row.after, 'suspended');
});

test('30.4.2 • auditoria não registra senhas, tokens ou identificadores de sessão', () => {
  const row = entry(company, unit, Date.now(), 'account.passwordReset', {
    actor: randomUUID(),
    target: randomUUID(),
    action: 'resetPassword',
    password: 'example-secret',
    passwordHash: 'example-hash',
    temporary: { hash: 'example-temporary-hash' },
    token: 'example-token',
    sessionId: 'example-session',
    sessions: ['example-session'],
    firstGrant: 'example-grant',
    secret: 'example-secret',
  });

  for (const key of [
    'password',
    'passwordHash',
    'temporary',
    'token',
    'sessionId',
    'sessions',
    'firstGrant',
    'secret',
  ]) {
    assert.equal(Object.hasOwn(row, key), false);
  }
});

test('30.4.2 • auditoria descarta ações e estados desconhecidos', () => {
  const row = entry(company, unit, Date.now(), 'account.suspended', {
    action: 'unknown-action',
    before: 'unknown-state',
    after: 'unknown-state',
  });

  assert.equal(Object.hasOwn(row, 'action'), false);
  assert.equal(Object.hasOwn(row, 'before'), false);
  assert.equal(Object.hasOwn(row, 'after'), false);
});

test('30.4.2 • auditoria identifica tentativa de gerenciamento negada', () => {
  const row = entry(company, unit, Date.now(), 'account.manageDenied', {
    actor: randomUUID(),
    target: randomUUID(),
    action: 'suspend',
  });

  assert.equal(row.result, 'denied');
  assert.equal(row.channel, 'business');
});

test('30.4.2 • auditoria rejeita eventos de conta desconhecidos', () => {
  assert.throws(
    () => entry(company, unit, Date.now(), 'account.unknown'),
    TypeError,
  );
});