/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/services/accessRules.js
 * @module Authentication
 * @layer Service
 * @description EN: Access validation / PT: Validação de acesso
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 */

// EN: Keep only booleans in React. PT: Manter apenas indicadores no estado do React.
export function passwordChecks(value, confirmation) {
  const size = [...value].length
  return [
    size >= 8 && size <= 128 && value.isWellFormed(),
    /[0-9]/.test(value),
    /[\p{P}\p{S}]/u.test(value),
    value.length > 0 && value === confirmation,
  ]
}

// EN: Pending logout takes priority over restoration. PT: Saída pendente tem prioridade sobre a restauração.
export function reconnectAction(session, pending) {
  if (session.loading) return 'wait'
  if (pending || session.retryExit) return 'logout'
  return session.unavailable ? 'read' : 'wait'
}

export function restored(data, firstUntil, now) {
  if (data.denied) return firstUntil > now ? { first: true, until: firstUntil } : {}
  return data.operator ? data : { unavailable: true }
}
