import { Navigate } from 'react-router-dom'
import FinancialSectionPlaceholder from '../components/FinancialSectionPlaceholder.jsx'
import FinancialGeneral from '../pages/FinancialGeneral.jsx'
import FinancialOverview from '../pages/FinancialOverview.jsx'
import { financialSections } from '../config/financialSections.js'
import { routePaths } from '../../../layouts/components/navigation.js'

// Cada página poderá substituir sua apresentação temporária sem alterar o layout.
export const financialRoute = {
  path: 'financeiro',
  element: <FinancialGeneral />,
  children: [
    { index: true, element: <Navigate to={routePaths['financial-overview']} replace /> },
    ...financialSections.map(({ id, childPath }) => ({
      path: childPath,
      element: id === 'financial-overview' ? <FinancialOverview /> : <FinancialSectionPlaceholder sectionId={id} />,
      handle: { active: id },
    })),
  ],
}
