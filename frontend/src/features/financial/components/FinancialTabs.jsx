/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialTabs.jsx
 * @module Financial
 * @layer UI
 * @description EN: Finance tabs.
 *              PT: Abas do financeiro.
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

import { useContext } from 'react'
import { PageAccess } from '../../auth/services/pageAccess.js'
import { NavLink } from 'react-router-dom'
import { financialSections } from '../config/financialSections.js'

export default function FinancialTabs() {
  const pages = useContext(PageAccess)
  return (
    <nav className="fm-finance-tabs" aria-label="Áreas do financeiro">
      {financialSections.filter(section => pages.includes(section.id)).map(({ id, label, path }) => (
        <NavLink key={id} end to={path} className={({ isActive }) => `fm-finance-tab${isActive ? ' is-active' : ''}`}>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
