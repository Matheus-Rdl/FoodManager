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
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { Navigate } from 'react-router-dom'
import FinancialSectionPlaceholder from '../components/FinancialSectionPlaceholder.jsx'
import FinancialGeneral from '../pages/FinancialGeneral.jsx'
import FinancialOverview from '../pages/FinancialOverview.jsx'
import FinancialEvolution from '../pages/FinancialEvolution.jsx'
import FinancialLaunches from '../pages/FinancialLaunches.jsx'
import FinancialObligations from '../pages/FinancialObligations.jsx'
import FinancialMovements from '../pages/FinancialMovements.jsx'
import FinancialAccounts from '../pages/FinancialAccounts.jsx'
import { financialSections } from '../config/financialSections.js'
import { routePaths } from '../../../layouts/components/navigation.js'

const financialPages = {
  'financial-overview': FinancialOverview,
  launches: FinancialLaunches,
  accounts: FinancialAccounts,
  movements: FinancialMovements,
  evolution: FinancialEvolution,
  payables: () => <FinancialObligations key="payables" type="expense" />,
  receivables: () => <FinancialObligations key="receivables" type="income" />,
}

// Cada página poderá substituir sua apresentação temporária sem alterar o layout.
export const financialRoute = {
  path: 'financeiro',
  element: <FinancialGeneral />,
  children: [
    { index: true, element: <Navigate to={routePaths['financial-overview']} replace /> },
    ...financialSections.map(({ id, childPath }) => {
      const Page = financialPages[id]
      return { path: childPath, element: Page ? <Page /> : <FinancialSectionPlaceholder sectionId={id} />, handle: { active: id } }
    }),
  ],
}
