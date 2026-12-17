/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/services/session.js
 * @module Authentication
 * @layer Service
 * @description EN: Session and device controls / PT: Controle de sessão e dispositivos
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 */

import { createContext } from 'react'

export const DeviceAccess = createContext(null)
export const warningDelay = (until, now, warnAt = until - 120000) => Math.max(0, warnAt - now)

export function isActivity(event, visibility) {
  return visibility === 'visible' && event.isTrusted === true && !event.repeat &&
    ['pointerdown', 'keydown', 'input', 'wheel'].includes(event.type)
}
