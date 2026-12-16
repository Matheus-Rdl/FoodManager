/* ERP COMPANY — FOODMANAGER
 * @file tests/financial-sections.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for financial sections.
 *              PT: Testes de seções financeiras.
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
import { financialSections, getFinancialSection } from '../src/features/financial/config/financialSections.js'
import { financeItems, routePaths } from '../src/layouts/components/navigation.js'

test('registro financeiro mantém todos os IDs e rótulos da navegação na mesma ordem', () => {
  assert.deepEqual(financialSections.map(({ id, label }) => [id, label]), financeItems)
})
for (const [id] of financeItems) {
  test(`seção financeira ${id} tem URL, escopo e etapa previstos`, () => {
    const section = getFinancialSection(id)
    assert.equal(section.path, routePaths[id])
    assert.equal(`/financeiro/${section.childPath}`, section.path)
    assert.ok(section.description.trim())
    assert.ok(section.scope.length > 0 && section.scope.every((item) => typeof item === 'string' && item.trim()))
    assert.match(section.milestone, /^\d{2}(–\d{2})?$/)
  })
}
test('registro não contém caminhos filhos duplicados', () => {
  assert.equal(new Set(financialSections.map(({ childPath }) => childPath)).size, financialSections.length)
})
test('seção inexistente não é confundida com visão geral', () => {
  assert.equal(getFinancialSection('unknown'), undefined)
  assert.equal(getFinancialSection(undefined), undefined)
})
test('configuração e escopo são imutáveis', () => {
  assert.ok(Object.isFrozen(financialSections))
  for (const section of financialSections) {
    assert.ok(Object.isFrozen(section))
    assert.ok(Object.isFrozen(section.scope))
  }
})
