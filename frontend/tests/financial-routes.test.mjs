/* ERP COMPANY — FOODMANAGER
 * @file tests/financial-routes.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for finance routes.
 *              PT: Testes de rotas financeiras.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { financeItems, routePaths } from '../src/layouts/components/navigation.js'

const expectedTabs = [
  ['financial-overview', 'Visão Geral', '/financeiro/visao-geral'],
  ['launches', 'Lançamentos', '/financeiro/lancamentos'],
  ['payables', 'Contas a pagar', '/financeiro/contas-a-pagar'],
  ['receivables', 'Contas a receber', '/financeiro/contas-a-receber'],
  ['accounts', 'Contas e caixas', '/financeiro/contas-e-caixas'],
  ['movements', 'Movimentações', '/financeiro/movimentacoes'],
  ['evolution', 'Evolução financeira', '/financeiro/evolucao-financeira'],
]

test('abas financeiras seguem a ordem e nomenclatura definidas no commit 05', () => {
  assert.deepEqual(financeItems, expectedTabs.map(([id, label]) => [id, label]))
})

for (const [id, label, path] of expectedTabs) {
  test(`URL financeira estável: ${label}`, () => {
    assert.ok(Object.hasOwn(routePaths, id))
    assert.equal(routePaths[id], path)
  })
}

test('cada aba possui um caminho filho financeiro válido e único', () => {
  const prefix = '/financeiro/'
  const paths = financeItems.map(([id]) => {
    const path = routePaths[id]
    assert.ok(path?.startsWith(prefix), `Prefixo inválido: ${id}`)
    const child = path.slice(prefix.length)
    assert.match(child, /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    return child
  })
  assert.equal(new Set(paths).size, paths.length)
})

test('não existem rotas financeiras órfãs sem aba correspondente', () => {
  const financialIds = Object.entries(routePaths)
    .filter(([, path]) => path.startsWith('/financeiro/'))
    .map(([id]) => id)
  assert.deepEqual(financialIds.sort(), financeItems.map(([id]) => id).sort())
})
