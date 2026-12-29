/* ERP COMPANY — FOODMANAGER
 * @file src/layouts/components/Sidebar.jsx
 * @module Frontend
 * @layer UI
 * @description EN: Side navigation.
 *              PT: Navegação lateral.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-29 | 1.2.1 | Matheus Rodrigues | FEAT | Delivery menu icon / Ícone do menu Delivery
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { useEffect, useRef, useState } from 'react'
import { useContext } from 'react'
import { PageAccess, visibleItems } from '../../features/auth/services/pageAccess.js'
import { Portal, Tooltip } from '@chakra-ui/react'
import { IoIosArrowDropleftCircle, IoIosArrowDroprightCircle, IoMdSearch } from 'react-icons/io'
import { PiUsersThree, PiMoneyWavy } from 'react-icons/pi'
import { IoSettingsOutline } from 'react-icons/io5'
import { BiHome } from 'react-icons/bi'
import { LuNewspaper } from 'react-icons/lu'
import { FiShoppingCart, FiClipboard, FiPackage, FiCoffee, FiTruck, FiX } from 'react-icons/fi'
import { financeItems, navigation } from './navigation.js'

const icons = {
  search: IoMdSearch, home: BiHome, people: PiUsersThree,
  cart: FiShoppingCart, orders: FiClipboard, food: FiCoffee,
  stock: FiPackage, reports: LuNewspaper, wallet: PiMoneyWavy,
  settings: IoSettingsOutline, delivery: FiTruck,
}

// Padrão visual e comportamento derivados do NavBar do DanceManager.
// O nome do arquivo é mantido para evitar remoções manuais no projeto atual.
export default function NavBar({ active, onNavigate, isMobileOpen, onMobileClose }) {
  const pages = useContext(PageAccess)
  const [isExpanded, setIsExpanded] = useState(false)
  const sidebarRef = useRef(null)
  const financeActive = financeItems.some(([id]) => id === active)

  useEffect(() => {
    if (!isMobileOpen) return
    const panel = sidebarRef.current
    if (!panel) return
    const media = window.matchMedia('(min-width: 768px)')
    if (media.matches) return
    const first = panel.querySelector('button:not(:disabled)')
    first?.focus()
    function handleKey(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onMobileClose()
      }
      if (event.key !== 'Tab') return
      const buttons = [...panel.querySelectorAll('button:not(:disabled)')]
        .filter((button) => button.getClientRects().length > 0)
      const start = buttons[0]
      const end = buttons.at(-1)
      if (!start) return
      if (event.shiftKey && (document.activeElement === start || !panel.contains(document.activeElement))) {
        event.preventDefault()
        end.focus()
      } else if (!event.shiftKey && (document.activeElement === end || !panel.contains(document.activeElement))) {
        event.preventDefault()
        start.focus()
      }
    }
    function handleResize(event) {
      if (event.matches) onMobileClose()
    }
    document.addEventListener('keydown', handleKey)
    media.addEventListener('change', handleResize)
    return () => {
      document.removeEventListener('keydown', handleKey)
      media.removeEventListener('change', handleResize)
    }
  }, [isMobileOpen, onMobileClose])

  function handleNavigate(item) {
    if (item.disabled) return
    if (item.id !== 'finance' || !financeActive) onNavigate(item.target || item.id)
    if (isMobileOpen) onMobileClose()
  }

  const expanded = isExpanded || isMobileOpen

  return (
    <>
      {isMobileOpen && <div className="fm-mobile-overlay" aria-hidden="true" onClick={onMobileClose} />}
      <aside ref={sidebarRef} id="foodmanager-navbar" className={`fm-sidebar${isExpanded ? ' is-expanded' : ''}${isMobileOpen ? ' is-mobile-open' : ''}`} role={isMobileOpen ? 'dialog' : undefined} aria-modal={isMobileOpen ? true : undefined} aria-label="Menu principal">
        <button type="button" className="fm-mobile-close" aria-label="Fechar menu" onClick={onMobileClose}><FiX aria-hidden="true" /></button>
        <nav className="fm-navigation" aria-label="Navegação principal">
          {visibleItems(navigation, pages).map((item) => {
            const MenuIcon = icons[item.icon]
            const isActive = item.id === 'finance' ? financeActive : active === item.id
            const button = (
              <button type="button" className={`fm-nav-button${isActive ? ' is-active' : ''}`} disabled={item.disabled} aria-label={`${item.label}${item.disabled ? ' — em breve' : item.pending ? ' — em desenvolvimento' : ''}`} aria-current={isActive ? 'page' : undefined} onClick={() => handleNavigate(item)}>
                <MenuIcon className="fm-menu-icon" aria-hidden="true" />
                <span className="fm-nav-label">{item.label}</span>
              </button>
            )
            return expanded ? <div key={item.id} className="fm-nav-item">{button}</div> : (
              <Tooltip.Root key={item.id} positioning={{ placement: 'right' }} openDelay={250} closeDelay={100}>
                <Tooltip.Trigger asChild>
                  <div className="fm-nav-item">{button}</div>
                </Tooltip.Trigger>
                <Portal>
                  <Tooltip.Positioner>
                    <Tooltip.Content>{item.label}{item.disabled ? ' — em breve' : item.pending ? ' — em desenvolvimento' : ''}</Tooltip.Content>
                  </Tooltip.Positioner>
                </Portal>
              </Tooltip.Root>
            )
          })}
        </nav>
        <button type="button" className="fm-collapse" aria-label={isExpanded ? 'Recolher menu' : 'Expandir menu'} title={isExpanded ? 'Recolher menu' : 'Expandir menu'} aria-expanded={isExpanded} onClick={() => setIsExpanded((value) => !value)}>
          {isExpanded ? <IoIosArrowDropleftCircle aria-hidden="true" /> : <IoIosArrowDroprightCircle aria-hidden="true" />}
        </button>
      </aside>
    </>
  )
}
