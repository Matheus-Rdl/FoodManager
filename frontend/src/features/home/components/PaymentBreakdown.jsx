/* ERP COMPANY — FOODMANAGER
 * @file src/features/home/components/PaymentBreakdown.jsx
 * @module Home
 * @layer UI
 * @description EN: Payment breakdown.
 *              PT: Distribuição por meio de pagamento.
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

import BreakdownDonut from '../../../components/global/charts/BreakdownDonut.jsx'

export default function PaymentBreakdown({ payments, total }) {
  return <BreakdownDonut items={payments} total={total} totalLabel="Recebimentos" />
}
