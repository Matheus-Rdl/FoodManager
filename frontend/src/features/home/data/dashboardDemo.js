/* ERP COMPANY — FOODMANAGER
 * @file src/features/home/data/dashboardDemo.js
 * @module Home
 * @layer Domain
 * @description EN: Sample dashboard data.
 *              PT: Dados demonstrativos do painel.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.0.0 | Matheus Rodrigues | STYLE | Align DanceManager palette / Alinhar paleta DanceManager
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

// Dados exclusivamente demonstrativos. Não representam o cliente nem são persistidos.
// Todos os cálculos monetários usam centavos inteiros.
const paymentMethods = [
  { label: 'Pix', share: 42, color: '#013E34' },
  { label: 'Cartão de crédito', share: 30, color: '#2DBBA3' },
  { label: 'Cartão de débito', share: 18, color: '#D1623A' },
  { label: 'Dinheiro', share: 10, color: '#64748B' },
]

export const demoPaymentMethods = Object.freeze(paymentMethods.map(({ label }) => label))

const days = Array.from({ length: 30 }, (_, index) => ({
  day: index + 1,
  received: (650 + ((index * 137) % 820) + (index % 7 >= 4 ? 270 : 0)) * 100,
  paid: (290 + ((index * 83) % 510)) * 100,
}))

function sum(rows, key) {
  return rows.reduce((total, row) => total + row[key], 0)
}

export function getDashboardDemoDays(period = 30) {
  if (period !== 7 && period !== 30) throw new RangeError('Período demonstrativo inválido')
  return days.slice(-period).map((day) => ({ ...day }))
}

export function getDashboardDemo(period = 30, extraRows = []) {
  const selected = getDashboardDemoDays(period)
  const baseReceived = sum(selected, 'received')
  const settled = extraRows.filter((row) => row.status === 'settled' && row.date >= `2026-11-${String(selected[0].day).padStart(2, '0')}` && row.date <= '2026-11-30')
  for (const row of settled) {
    const day = selected.find((entry) => entry.day === Number(row.date.slice(-2)))
    if (row.type === 'income') day.received += row.amount
    else if (row.type === 'expense') day.paid += row.amount
  }
  const received = sum(selected, 'received')
  const paid = sum(selected, 'paid')
  const result = received - paid
  const groupSize = period === 7 ? 1 : 6
  const bars = []
  for (let index = 0; index < selected.length; index += groupSize) {
    const group = selected.slice(index, index + groupSize)
    const first = String(group[0].day).padStart(2, '0')
    const last = String(group.at(-1).day).padStart(2, '0')
    bars.push({ label: group.length === 1 ? `${first}/11` : `${first}–${last}`, received: sum(group, 'received'), paid: sum(group, 'paid') })
  }
  let allocated = 0
  const payments = paymentMethods.map((method, index) => {
    const amount = index === paymentMethods.length - 1 ? baseReceived - allocated : Math.floor(baseReceived * method.share / 100)
    allocated += amount
    return { ...method, amount: amount + settled.filter((row) => row.type === 'income' && row.paymentMethod === method.label).reduce((total, row) => total + row.amount, 0) }
  })
  if (settled.some((row) => row.type === 'income')) {
    let shares = 0
    for (const [index, method] of payments.entries()) {
      method.share = index === payments.length - 1 ? 100 - shares : Math.floor(method.amount / received * 100)
      shares += method.share
    }
  }
  const movements = selected.slice(-3).reverse().flatMap(({ day, received, paid }) => [
    { id: `${day}-r`, day, label: 'Recebimentos de vendas', type: 'income', amount: received },
    { id: `${day}-d`, day, label: 'Pagamentos de despesas', type: 'expense', amount: -paid },
  ])
  return { received, paid, result, bars, payments, movements, period, rangeLabel: `${String(selected[0].day).padStart(2, '0')}/11/2026 a 30/11/2026` }
}
