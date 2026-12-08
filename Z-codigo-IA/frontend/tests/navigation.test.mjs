import { test } from 'node:test'
import assert from 'node:assert/strict'
import { financeItems, navigation, pendingModules, routePaths } from '../src/layouts/components/navigation.js'

test('menu principal possui identificadores únicos', () => {
  const ids = navigation.map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length)
})

test('todos os módulos com páginas estão habilitados, exceto a pesquisa', () => {
  const enabled = navigation.filter(({ disabled }) => !disabled).map(({ id }) => id)
  assert.deepEqual(enabled, ['overview', 'people', 'sales', 'orders', 'products', 'stock', 'reports', 'finance', 'settings'])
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

const expectedPending = { people: '/cadastros', sales: '/vendas', orders: '/pedidos', products: '/produtos', stock: '/estoque', reports: '/relatorios' }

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
