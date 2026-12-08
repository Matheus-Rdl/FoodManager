import { test } from 'node:test'
import assert from 'node:assert/strict'
import { financeItems, navigation, routePaths } from '../src/layouts/components/navigation.js'

test('menu principal possui identificadores únicos', () => {
  const ids = navigation.map(({ id }) => id)
  assert.equal(new Set(ids).size, ids.length)
})

test('somente início, financeiro e configurações estão habilitados na fundação', () => {
  const enabled = navigation.filter(({ disabled }) => !disabled).map(({ id }) => id)
  assert.deepEqual(enabled, ['overview', 'finance', 'settings'])
})

test('cada item habilitado aponta para uma rota cadastrada', () => {
  for (const item of navigation.filter(({ disabled }) => !disabled)) {
    assert.ok(Object.hasOwn(routePaths, item.target ?? item.id), `Rota ausente: ${item.id}`)
  }
})

test('módulos ainda não disponibilizados não possuem rotas registradas', () => {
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
