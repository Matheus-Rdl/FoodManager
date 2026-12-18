/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/services/pageAccess.js
 * @module Authentication
 * @layer Service
 * @description EN: Scoped navigation / PT: Navegação por acesso
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.4.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 */

import { createContext } from 'react'
import { directory } from '../../people/model.js'
import { settingsSession } from '../../settings/services/demo.js'
import { financeItems, routePaths } from '../../../layouts/components/navigation.js'
import { launchSession } from '../../financial/data/launchSession.js'
import { categorySession } from '../../financial/data/categorySession.js'
import { accountSession } from '../../financial/data/accountSession.js'

export const PageAccess = createContext([])
export const firstFinance = pages => financeItems.find(([id]) => pages.includes(id))?.[0]

export function mayOpen(pages, id) {
  if (id === 'not-found') return true
  if (id === 'finance') return Boolean(firstFinance(pages))
  return Object.hasOwn(routePaths, id) && pages.includes(id)
}

export function visibleItems(items, pages) {
  return items.filter(item => item.disabled || mayOpen(pages, item.id))
    .map(item => item.id === 'finance' ? { ...item, target: firstFinance(pages) } : item)
}

export function resetWorkspace() {
  directory.reset()
  settingsSession.reset()
  launchSession.reset()
  accountSession.reset()
  categorySession.reset()
}
