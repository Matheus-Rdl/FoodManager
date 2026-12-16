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
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { NavLink } from 'react-router-dom'
import { financialSections } from '../config/financialSections.js'

export default function FinancialTabs() {
  return (
    <nav className="fm-finance-tabs" aria-label="Áreas do financeiro">
      {financialSections.map(({ id, label, path }) => (
        <NavLink key={id} end to={path} className={({ isActive }) => `fm-finance-tab${isActive ? ' is-active' : ''}`}>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
