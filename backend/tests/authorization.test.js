/* ERP COMPANY — FOODMANAGER
 * @file tests/authorization.test.js
 * @module Authentication
 * @layer Test
 * @description EN: Permission tests.
 *              PT: Testes de permissões.
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.13.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.13.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-22 | 0.13.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-21 | 0.12.1 | Matheus Rodrigues | TEST | Product read and veto navigation / Navegação por leitura de produtos e veto
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | TEST | Scoped authorization / Autorização por escopo
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, allowedPages } from '../src/auth/authorization.js';

const scope = { company: 'alpha', unit: 'loja' };
const binding = { unit: 'loja', roles: [], custom: [], grants: [], denials: [] };
const account = { company: 'alpha', units: ['loja'], active: true, member: true, actor: 'a' };
function check(roles, action, facts = {}, changes = {}) {
  const access = [{ ...binding, roles, ...changes }];
  return evaluate({ ...account, access }, 'alpha', 'loja', action, { ...scope, ...facts });
}

test('nega por padrão, inclusive nomes herdados, vínculos inválidos ou ambíguos', () => {
  for (const action of ['toString', '__proto__', 'unknown', undefined]) {
    assert.equal(check(['owner'], action), 'deny');
  }
  const entry = { ...binding, roles: ['owner'] };
  for (const access of [null, [], [entry, entry], [{ ...entry, denials: null }]]) {
    assert.equal(evaluate({ ...account, access }, 'alpha', 'loja', 'staff.create', scope), 'deny');
  }
  assert.equal(check(['owner'], 'staff.create', { unit: 'outra' }), 'deny');
  assert.equal(check(['owner'], 'staff.create', { company: 'beta' }), 'deny');
});

test('soma papéis e funções personalizadas, com prioridade do veto pessoal', () => {
  const roles = ['attendant', 'supervisor'];
  assert.equal(check(roles, 'cash.open'), 'allow');
  assert.equal(check(roles, 'discount.request'), 'request');
  assert.equal(check([], 'order.delivery', {}, { custom: [['order.delivery']] }), 'allow');
  assert.equal(check([], 'order.takeaway', {}, { grants: ['order.takeaway'] }), 'allow');
  assert.equal(check(roles, 'order.delivery', {}, {
    grants: ['order.delivery'], custom: [['order.delivery']], denials: ['order.delivery'],
  }), 'deny');
});

test('D1 • somente proprietário com salvaguardas pode passar pela pré-verificação', () => {
  const target = { actor: 'b', kind: 'manager', passwordConfirmed: true,
    auditReady: true, activeOwnerWithAccess: true };
  assert.equal(check(['owner'], 'manager.disable', target), 'allow');
  assert.equal(check(['manager'], 'manager.disable', target), 'deny');
  for (const field of Object.keys(target)) {
    assert.equal(check(['owner'], 'manager.disable', { ...target, [field]: undefined }), 'deny');
  }
  assert.equal(check(['owner'], 'manager.disable', { ...target, kind: 'owner' }), 'deny');
});

test('D2 • exclusividades, isolamento técnico e proibição de elevar acesso próprio', () => {
  const target = { actor: 'b', kind: 'ordinary', grant: 'order.delivery' };
  for (const role of ['owner', 'manager']) {
    assert.equal(check([role], 'access.edit', target), 'allow');
    assert.equal(check([role], 'access.edit', { ...target, actor: 'a' }), 'deny');
    assert.equal(check([role], 'access.edit', { ...target, grant: 'manager.disable' }), 'deny');
    assert.equal(check([role], 'technical.reset'), 'deny');
  }
  const key = 'partner.compensation';
  assert.equal(check(['owner'], key), 'allow');
  assert.equal(check(['manager'], key, {}, { grants: [key], custom: [[key]] }), 'deny');
  assert.equal(check(['technicalAdmin'], 'order.dineIn'), 'deny');
  assert.equal(check(['technicalAdmin'], 'finance.gross'), 'deny');
});

test('D3 • solicitação não autoriza execução e veto impede contorno', () => {
  assert.equal(check(['reception'], 'cash.open', { approved: true }), 'request');
  assert.equal(check(['reception'], 'cash.open', { approved: true }, { denials: ['cash.open'] }), 'deny');
  assert.equal(check(['attendant'], 'discount.request'), 'request');
});

test('D4 • totais equivalentes protegidos até a primeira conferência', () => {
  const roles = ['reception', 'supervisor'];
  for (const action of ['sales.total', 'sales.byPayment']) {
    assert.equal(check(roles, action, { blind: true, export: true }), 'deny');
    assert.equal(check(roles, action), 'deny');
    assert.equal(check(roles, action, { blind: true, firstCount: true }), 'allow');
    for (const role of ['owner', 'manager']) assert.equal(check([...roles, role], action), 'allow');
  }
  assert.equal(check(['reception'], 'sales.total', { blind: false }, { grants: ['sales.total'] }), 'allow');
  assert.equal(check(['reception'], 'cash.expected', {}, { grants: ['cash.expected'] }), 'deny');
});

test('D5 • taxa zero exige gratuidade e não aceita privilégio genérico', () => {
  const facts = { reason: 'ajuste', cents: 0 };
  assert.equal(check(['reception'], 'delivery.fee', facts, { grants: ['delivery.free'] }), 'request');
  assert.equal(check(['manager'], 'delivery.fee', facts, { denials: ['delivery.free'] }), 'deny');
  assert.equal(check(['owner'], 'delivery.fee', facts), 'allow');
  assert.equal(check(['reception'], 'delivery.fee', { ...facts, cents: 20 }), 'allow');
  for (const cents of [-1, 0.1, '0', NaN, undefined]) {
    assert.equal(check(['owner'], 'delivery.fee', { ...facts, cents }), 'deny');
  }
  assert.equal(check(['owner'], 'report.export'), 'deny');
});

const screens = (roles, changes = {}) => allowedPages({ ...account, access: [{ ...binding, roles, ...changes }] }, 'alpha', 'loja');
test('27.1 • proprietário e gestor têm painel financeiro, gerente não recebe herança financeira', () => {
  for (const role of ['owner', 'manager']) assert.ok(screens([role]).includes('dashboard'));
  for (const role of ['supervisor', 'reception', 'attendant', 'production', 'courier', 'technicalAdmin', 'unknown']) {
    for (const id of ['dashboard', 'settings', 'financial-overview', 'launches', 'accounts', 'movements']) {
      assert.ok(!screens([role], { grants: ['finance.gross', 'finance.overview'] }).includes(id));
    }
  }
});
test('27.1 • veto financeiro bloqueia totais derivados e veto de categoria preserva as demais configurações', () => {
  const pages = screens(['manager'], { denials: ['finance.gross', 'category.rename'] });
  assert.deepEqual(pages.sort(), ['delivery-admin', 'orders', 'overview', 'people', 'products', 'products-admin', 'products-extras', 'products-menu', 'sales', 'settings', 'stock']);
});
test('27.1 • funções personalizadas, concessão direta, veto e perfil combinado', () => {
  assert.deepEqual(screens([], { grants: ['staff.create'], custom: [['order.delivery']] }), ['overview', 'people', 'sales']);
  assert.deepEqual(screens([], { grants: ['staff.create'], custom: [['order.delivery']], denials: ['order.delivery'] }), ['overview', 'people']);
  assert.deepEqual(screens(['production'], { denials: ['order.current'] }), ['overview']);
  assert.deepEqual(screens(['production', 'courier']), ['overview', 'orders', 'deliveries']);
});
test('27.1 • vínculo ambíguo ou fora da empresa não libera telas de negócio', () => {
  const owner = { ...binding, roles: ['owner'] };
  const row = { ...account, access: [owner] };
  for (const pages of [allowedPages(row, 'beta', 'loja'), allowedPages(row, 'alpha', 'outra'),
    allowedPages({ ...row, access: [owner, owner] }, 'alpha', 'loja')]) assert.deepEqual(pages, ['overview']);
});

test('31.2 • navegação de produtos exige leitura, não criação', () => {
  assert.ok(screens(['owner'], {denials:['product.create']}).includes('products'));
  assert.ok(!screens(['owner'], {denials:['product.read']}).includes('products-admin'));
  assert.ok(screens(['reception']).includes('products-menu'));
  assert.ok(!screens(['reception']).includes('products-admin'));
});

test('32.2 • operational menu requires both rights, never admin; explicit managed grants and veto',()=>{
  for(const role of ['owner','manager','supervisor','reception','attendant']) assert.ok(screens([role]).includes('products-menu'));
  for(const role of ['production','courier','technicalAdmin']) assert.ok(!screens([role]).includes('products'));
  assert.ok(!screens(['reception'],{denials:['menu.read']}).includes('products'));
  assert.ok(!screens([],{grants:['menu.read']}).includes('products'));
  assert.ok(!screens([],{grants:['product.availability.enable']}).includes('products'));
  const pages=screens([],{grants:['menu.read','menu.availability.read']});
  assert.ok(pages.includes('products')&&pages.includes('products-menu')&&!pages.includes('products-admin')&&!pages.includes('products-extras'));
  assert.ok(!screens([],{grants:['menu.read','menu.availability.read'],denials:['menu.availability.read']}).includes('products'));
});