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
