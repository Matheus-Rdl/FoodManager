/* ERP COMPANY — FOODMANAGER
 * @file tests/indicator-format.test.mjs
 * @module Tests
 * @layer Test
 * @description EN: Tests for indicator formatting.
 *              PT: Testes de formatação de indicadores.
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
import { formatIndicatorValue, resolveIndicatorTone } from '../src/components/global/indicators/indicatorFormat.js'

const normalize = (value) => value.replace(/\s/g, ' ')

test('moeda brasileira com separadores corretos', () => assert.equal(normalize(formatIndicatorValue(1234.56, 'currency')), 'R$ 1.234,56'))
test('valores negativos preservam o sinal', () => assert.equal(normalize(formatIndicatorValue(-12.5, 'currency')), '-R$ 12,50'))
test('zero é valor válido', () => assert.equal(normalize(formatIndicatorValue(0, 'currency')), 'R$ 0,00'))
test('zero negativo não exibe sinal indevido', () => assert.equal(normalize(formatIndicatorValue(-0, 'currency')), 'R$ 0,00'))
test('valores ausentes não são confundidos com zero', () => { for (const value of [null, undefined]) assert.equal(formatIndicatorValue(value, 'currency'), '—') })
test('valores inválidos não produzem indicadores enganosos', () => { for (const value of [NaN, Infinity, -Infinity, '123', false, {}]) assert.equal(formatIndicatorValue(value, 'currency'), '—') })
test('percentuais recebem proporções', () => assert.equal(normalize(formatIndicatorValue(0.125, 'percent')), '12,5%'))
test('números usam localização brasileira', () => assert.equal(formatIndicatorValue(1234.5), '1.234,5'))
test('texto só é aceito em formato textual', () => { assert.equal(formatIndicatorValue('12 min', 'text'), '12 min'); assert.equal(formatIndicatorValue(' ', 'text'), '—'); assert.equal(formatIndicatorValue(12, 'text'), '—') })
test('formato desconhecido não produz resultado enganoso', () => assert.equal(formatIndicatorValue(1, 'unknown'), '—'))
test('tons financeiros correspondem aos tokens do tema', () => { for (const tone of ['income', 'expense', 'pending', 'transfer']) assert.equal(resolveIndicatorTone(tone), `finance.${tone}`) })
test('tom neutro e tons desconhecidos possuem fallback seguro', () => { for (const tone of [undefined, null, 'neutral', 'unknown', '__proto__', 'constructor']) assert.equal(resolveIndicatorTone(tone), 'ink.primary') })
