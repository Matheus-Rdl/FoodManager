/* ERP COMPANY — FOODMANAGER
 * @file src/components/global/indicators/indicatorFormat.js
 * @module Frontend
 * @layer UI
 * @description EN: Indicator formatting.
 *              PT: Formatação de indicadores.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Reusable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

const currencyFormatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const numberFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const percentFormatter = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 2 })

const toneTokens = Object.freeze({ neutral: 'ink.primary', income: 'finance.income', expense: 'finance.expense', pending: 'finance.pending', transfer: 'finance.transfer' })

export function resolveIndicatorTone(tone) {
  return Object.hasOwn(toneTokens, tone) ? toneTokens[tone] : toneTokens.neutral
}

// Percentuais são proporções: 0.25 representa 25%.
// Valores ausentes ou inválidos não são exibidos como zero.
export function formatIndicatorValue(value, format = 'number') {
  if (value == null) return '—'
  if (format === 'text') return typeof value === 'string' && value.trim() ? value : '—'
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  const normalized = Object.is(value, -0) ? 0 : value
  if (format === 'currency') return currencyFormatter.format(normalized)
  if (format === 'percent') return percentFormatter.format(normalized)
  if (format === 'number') return numberFormatter.format(normalized)
  return '—'
}
