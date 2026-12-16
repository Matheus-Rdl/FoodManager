/* ERP COMPANY — FOODMANAGER
 * @file src/features/home/components/CashFlowChart.jsx
 * @module Home
 * @layer UI
 * @description EN: Cash flow chart.
 *              PT: Gráfico de fluxo de caixa.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import SharedCashFlowChart from '../../../components/global/charts/CashFlowChart.jsx'

export default function CashFlowChart({ bars }) {
  return <SharedCashFlowChart bars={bars} />
}
