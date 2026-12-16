/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/hooks/useAccountSession.js
 * @module Financial
 * @layer Application
 * @description EN: Account state hook.
 *              PT: Hook de estado das contas.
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
import { accountSession } from '../data/accountSession.js'

export function useAccountSession() {
  return useSyncExternalStore(accountSession.subscribe, accountSession.getSnapshot)
}
