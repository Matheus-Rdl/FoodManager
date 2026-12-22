/* ERP COMPANY — FOODMANAGER
 * @file tests/themePalette.test.mjs
 * @module Frontend
 * @layer Tests
 * @description EN: Visual theme regression checks.
 *              PT: Verificações de regressão do tema visual.
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-22 | 1.0.1 | Matheus Rodrigues | TEST | Selected product control contrast / Contraste de controles selecionados de produtos
 * @history 2026-12-21 | 1.0.0 | Matheus Rodrigues | TEST | Theme regression / Regressão do tema
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFileSync(join(root, path), 'utf8')
const theme = read('src/theme/system.js')
const sidebar = read('src/App.css')
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)])
const luminance = (hex) => hex.match(/[0-9a-f]{2}/gi).map((pair) => parseInt(pair, 16) / 255).map((n) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4).reduce((sum, n, i) => sum + n * [0.2126, 0.7152, 0.0722][i], 0)
const ratio = (a, b) => (Math.max(luminance(a), luminance(b)) + 0.05) / (Math.min(luminance(a), luminance(b)) + 0.05)

test('uses the approved palette and matching browser theme color', () => {
  for (const [key, color] of [['600', '#013E34'], ['400', '#2DBBA3'], ['accent', '#D1623A'], ['canvas', '#E9EFEC']]) {
    assert.ok(theme.includes(`${key}: { value: '${color}' }`), key)
  }
  assert.match(read('index.html'), /name="theme-color" content="#E9EFEC"/)
})
test('keeps active menu text readable on the orange accent', () => {
  assert.ok(sidebar.includes('var(--chakra-colors-sidebar-active-text, #121B18)'))
  assert.ok(ratio('#121B18', '#D1623A') >= 4.5)
  assert.ok(ratio('#2DBBA3', '#013E34') >= 4.5)
})
test('keeps main controls and body text readable', () => {
  for (const [fg, bg, min] of [['#FFFFFF', '#013E34', 4.5], ['#49635D', '#E9EFEC', 4.5], ['#20332E', '#FFFFFF', 4.5], ['#FFFFFF', '#086B59', 4.5], ['#718B82', '#FFFFFF', 3]]) {
    assert.ok(ratio(fg, bg) >= min, `${fg}/${bg}`)
  }
})
test('removes the old brand colors from application CSS', () => {
  for (const path of files(join(root, 'src')).filter((path) => path.endsWith('.css'))) {
    assert.doesNotMatch(readFileSync(path, 'utf8'), /#(?:a83f28|86321f|48251e|faf7f2|f2d6c8|ad4328|70372a|c25335|e5dad0|fff4ee)\b/i, path)
  }
})
test('keeps financial semantic colors and separates payment bars from the green scale', () => {
  for (const [key, color] of [['income', '#166534'], ['expense', '#B91C1C'], ['pending', '#92400E'], ['transfer', '#475569']]) assert.ok(theme.includes(`${key}: { value: '${color}' }`))
  const chart = read('src/components/global/charts/CashFlowChart.jsx')
  assert.ok(chart.includes('bg="finance.income"'))
  assert.equal((chart.match(/bg="brand.accent"/g) || []).length, 2)
})


test('keeps selected product tabs and view controls readable on hover', () => {
  const css = read('src/features/products/products.css')
  for (const selector of ['.fp-tabs button[aria-current=page]', '.fp-view button[aria-pressed=true]']) {
    assert.ok(css.includes(`${selector},${selector}:hover:not(:disabled){background:var(--fp-brand);color:white}`), selector)
  }
  assert.ok(ratio('#FFFFFF', '#013E34') >= 4.5)
  assert.ok(ratio('#013E34', '#F0F9F6') >= 4.5)
})
