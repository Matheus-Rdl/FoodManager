import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getDashboardDemo } from '../src/features/home/data/dashboardDemo.js'

for (const period of [7, 30]) {
  const demo = getDashboardDemo(period)
  test(`${period} dias: resultado de caixa é recebido menos pago`, () => {
    assert.equal(demo.result, demo.received - demo.paid)
  })
  test(`${period} dias: grupos do gráfico conciliam com os indicadores`, () => {
    assert.equal(demo.bars.reduce((sum, row) => sum + row.received, 0), demo.received)
    assert.equal(demo.bars.reduce((sum, row) => sum + row.paid, 0), demo.paid)
    assert.equal(demo.bars.length, period === 7 ? 7 : 5)
  })
  test(`${period} dias: formas de pagamento totalizam 100% e conciliam centavos`, () => {
    assert.equal(demo.payments.reduce((sum, row) => sum + row.share, 0), 100)
    assert.equal(demo.payments.reduce((sum, row) => sum + row.amount, 0), demo.received)
    assert.ok(demo.payments.every(({ amount }) => Number.isSafeInteger(amount) && amount >= 0))
  })
  test(`${period} dias: movimentações possuem IDs únicos e sinais corretos`, () => {
    assert.equal(new Set(demo.movements.map(({ id }) => id)).size, 6)
    assert.ok(demo.movements.every(({ type, amount }) => type === 'income' ? amount > 0 : amount < 0))
    assert.ok(demo.movements.every(({ day }) => day >= 28 && day <= 30))
  })
}

test('períodos possuem totais diferentes e intervalo correto', () => {
  const week = getDashboardDemo(7)
  const month = getDashboardDemo(30)
  assert.ok(month.received > week.received)
  assert.ok(month.paid > week.paid)
  assert.equal(week.rangeLabel, '24/11/2026 a 30/11/2026')
  assert.equal(month.rangeLabel, '01/11/2026 a 30/11/2026')
})

test('período inválido não é tratado silenciosamente como válido', () => {
  assert.throws(() => getDashboardDemo(15), RangeError)
})

test('resultados são independentes entre chamadas', () => {
  const original = getDashboardDemo(30)
  const another = getDashboardDemo(30)
  another.bars[0].received = -1
  another.payments[0].amount = -1
  assert.deepEqual(getDashboardDemo(30), original)
})
