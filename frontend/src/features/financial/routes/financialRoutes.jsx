/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/routes/financialRoutes.jsx
 * @module Financial
 * @layer Application
 * @description EN: Finance routes.
 *              PT: Rotas financeiras.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import FinanceIndex from '../pages/FinanceIndex.jsx'
import FinancialSectionPlaceholder from '../components/FinancialSectionPlaceholder.jsx'
import FinancialGeneral from '../pages/FinancialGeneral.jsx'
import FinancialOverview from '../pages/FinancialOverview.jsx'
import FinancialEvolution from '../pages/FinancialEvolution.jsx'
import FinancialLaunches from '../pages/FinancialLaunches.jsx'
import FinancialObligations from '../pages/FinancialObligations.jsx'
import FinancialMovements from '../pages/FinancialMovements.jsx'
import FinancialAccounts from '../pages/FinancialAccounts.jsx'
import { financialSections } from '../config/financialSections.js'

const financialPages = {
  'financial-overview': FinancialOverview,
  launches: FinancialLaunches,
  accounts: FinancialAccounts,
  movements: FinancialMovements,
  evolution: FinancialEvolution,
  payables: () => <FinancialObligations key="payables" type="expense" />,
  receivables: () => <FinancialObligations key="receivables" type="income" />,
}

export const financialRoute = {
  handle: { active: 'finance' },
  path: 'financeiro',
  element: <FinancialGeneral />,
  children: [
    { index: true, element: <FinanceIndex />, handle: { active: 'finance' } },
    ...financialSections.map(({ id, childPath }) => {
      const Page = financialPages[id]
      return { path: childPath, element: Page ? <Page /> : <FinancialSectionPlaceholder sectionId={id} />, handle: { active: id } }
    }),
  ],
}
