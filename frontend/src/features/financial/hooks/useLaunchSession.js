/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/hooks/useLaunchSession.js
 * @module Financial
 * @layer Application
 * @description EN: Entry state hook.
 *              PT: Hook de estado dos lançamentos.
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
import { launchSession } from '../data/launchSession.js'

export function useLaunchSession() {
  return useSyncExternalStore(launchSession.subscribe, launchSession.getSnapshot)
}
