/* ERP COMPANY — FOODMANAGER
 * @file tests/navigation.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for navigation links.
 *              PT: Testes de links de navegação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.3
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-29 | 1.3.3 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 1.3.2 | Matheus Rodrigues | FEAT | Delivery reservation and denial regression / Regressão da reserva e recusa de Delivery
 * @history 2026-12-21 | 1.3.1 | Matheus Rodrigues | TEST | Integrated product navigation regression / Regressão da navegação integrada de produtos
 * @history 2026-12-18 | 1.3.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { financeItems, navigation, pendingModules, routePaths } from '../src/layouts/components/navigation.js'

test('menu principal possui identificadores únicos', () => {
  const ids = navigation.map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length)
})

test('todos os módulos com páginas estão habilitados, exceto a pesquisa', () => {
  const enabled = navigation.filter(({ disabled }) => !disabled).map(({ id }) => id)
  assert.deepEqual(enabled, ['overview', 'people', 'sales', 'delivery-admin', 'orders', 'deliveries', 'products', 'stock', 'reports', 'finance', 'settings'])
})

test('cada item habilitado aponta para uma rota cadastrada', () => {
  for (const item of navigation.filter(({ disabled }) => !disabled)) {
    assert.ok(Object.hasOwn(routePaths, item.target ?? item.id), `Rota ausente: ${item.id}`)
  }
})

test('itens desabilitados não possuem rotas registradas', () => {
  for (const item of navigation.filter(({ disabled }) => disabled)) {
    assert.equal(Object.hasOwn(routePaths, item.target ?? item.id), false, item.id)
  }
})

test('atalho financeiro abre a visão geral financeira', () => {
  const finance = navigation.find(({ id }) => id === 'finance')
  assert.ok(finance)
  assert.equal(finance.target, 'financial-overview')
  assert.equal(routePaths[finance.target], '/financeiro/visao-geral')
})

test('início e configurações mantêm suas URLs públicas', () => {
  assert.equal(routePaths.overview, '/')
  assert.equal(routePaths.settings, '/configuracoes')
})

test('menu possui rótulos e identificadores de ícones não vazios', () => {
  for (const { id, label, icon } of navigation) {
    assert.ok(typeof label === 'string' && label.trim(), `Rótulo inválido: ${id}`)
    assert.ok(typeof icon === 'string' && icon.trim(), `Ícone inválido: ${id}`)
  }
})

test('todas as URLs cadastradas são distintas', () => {
  const paths = Object.values(routePaths)
  assert.equal(new Set(paths).size, paths.length)
})

test('abas financeiras não são repetidas no menu principal', () => {
  const mainIds = new Set(navigation.map(({ id }) => id))
  for (const [id] of financeItems) assert.equal(mainIds.has(id), false, id)
})

test('30.1 • pessoas usa a rota estável e sai dos módulos pendentes', () => {
  assert.equal(routePaths.people, '/cadastros')
  assert.ok(!pendingModules.some(row => row.id === 'people'))
  assert.equal(routePaths.products, '/produtos')
  assert.ok(!pendingModules.some(row => row.id === 'products'))
})

const expectedPending = { sales: '/vendas', orders: '/pedidos', deliveries: '/minhas-entregas', stock: '/estoque', reports: '/relatorios' }

test('módulos futuros têm páginas reservadas e URLs estáveis', () => {
  assert.deepEqual(pendingModules.map(({ id }) => id), Object.keys(expectedPending))
  for (const [id, path] of Object.entries(expectedPending)) {
    assert.equal(routePaths[id], path)
    assert.equal(navigation.find((item) => item.id === id).disabled, undefined)
  }
})

test('pesquisa permanece desabilitada até sua implementação', () => {
  assert.equal(navigation.find(({ id }) => id === 'search').disabled, true)
  assert.equal(Object.hasOwn(routePaths, 'search'), false)
})

import { visibleItems, mayOpen, firstFinance, resetWorkspace } from '../src/features/auth/services/pageAccess.js'
import { accountSession } from '../src/features/financial/data/accountSession.js'

test('27.1 • a mesma lista controla o menu e o acesso direto', () => {
  const pages = ['overview', 'orders']
  assert.deepEqual(visibleItems(navigation, pages).filter(i => !i.disabled).map(i => i.id), pages)
  for (const id of ['finance', 'launches', 'settings', 'delivery-admin', 'unknown', '__proto__']) assert.equal(mayOpen(pages, id), false)
  assert.equal(mayOpen(pages, 'orders'), true)
  assert.equal(mayOpen(pages, 'not-found'), true)
})
test('27.1 • menu financeiro usa a primeira aba permitida', () => {
  const pages = ['overview', 'accounts']
  assert.equal(firstFinance(pages), 'accounts')
  assert.equal(visibleItems(navigation, pages).find(i => i.id === 'finance').target, 'accounts')
  assert.ok(!mayOpen(pages, 'financial-overview'))
})
test('27.1 • descartam-se contas fictícias ao trocar operador', () => {
  assert.ok(accountSession.add({ label: 'Conta do cenário 27.1', type: 'bank', opening: '0' }).account)
  resetWorkspace()
  assert.equal(accountSession.getSnapshot().length, 0)
})
