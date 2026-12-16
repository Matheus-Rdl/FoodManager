/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/hooks/useCategorySession.js
 * @module Financial
 * @layer Application
 * @description EN: Category state hook.
 *              PT: Hook de estado das categorias.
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

import { useSyncExternalStore } from 'react'
import { categorySession } from '../data/categorySession.js'

export function useCategorySession() {
  return useSyncExternalStore(categorySession.subscribe, categorySession.getSnapshot)
}
