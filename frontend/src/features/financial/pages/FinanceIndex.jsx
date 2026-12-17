/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/pages/FinanceIndex.jsx
 * @module Financial
 * @layer UI
 * @description EN: Scoped navigation / PT: Navegação por acesso
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 */

import { useContext } from 'react'
import { PageAccess, firstFinance } from '../../auth/services/pageAccess.js'
import { Navigate } from 'react-router-dom'
import { routePaths } from '../../../layouts/components/navigation.js'

export default function FinanceIndex() {
  const pages = useContext(PageAccess)
  return <Navigate to={routePaths[firstFinance(pages)] ?? '/'} replace />
}
