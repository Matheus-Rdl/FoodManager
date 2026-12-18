/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/data/launchSession.js
 * @module Financial
 * @layer Domain
 * @description EN: In-memory entries.
 *              PT: Lançamentos em memória.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { validateTransferDraft, validateTransferReversal } from './movements.js'
import { validateSettlementDraft } from './obligations.js'
import { categorySession } from './categorySession.js'
import { getAccountCatalog } from './financialLaunchesDemo.js'
import { accountSession } from './accountSession.js'
import { validateLaunchDraft } from './launchValidation.js'

// Somente memória da aba. Nenhum dado é enviado ou persistido.
export function createLaunchSession(getExtraAccounts = () => [], getExtraCategories = () => []) {
  let rows = Object.freeze([])
  let nextId = 1
  const listeners = new Set()
  return {
    reset() {
      rows = Object.freeze([])
      nextId = 1
      for (const listener of listeners) listener()
    },
    getSnapshot: () => rows,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    transfer(draft) {
      const { errors, row } = validateTransferDraft(draft, getExtraAccounts(), rows)
      if (!row) return { errors, row: null }
      const saved = Object.freeze({ ...row, id: `transfer-${nextId++}` })
      rows = Object.freeze([saved, ...rows])
      for (const listener of listeners) listener()
      return { errors, row: saved }
    },
    reverseTransfer(id) {
      const { errors, row } = validateTransferReversal(id, getExtraAccounts(), rows)
      if (!row) return { errors, row: null }
      const saved = Object.freeze({ ...row, id: `transfer-${nextId++}` })
      rows = Object.freeze([saved, ...rows])
      for (const listener of listeners) listener()
      return { errors, row: saved }
    },
    settle(obligationId, draft) {
      const { errors, row } = validateSettlementDraft(obligationId, draft, rows)
      if (!row) return { errors, row: null }
      const saved = Object.freeze({ ...row, id: `settlement-${nextId++}` })
      rows = Object.freeze([saved, ...rows])
      for (const listener of listeners) listener()
      return { errors, row: saved }
    },
    add(draft, source = getExtraCategories()) {
      const { errors, row } = validateLaunchDraft(draft, getAccountCatalog(getExtraAccounts()), source)
      if (!row) return { errors, row: null }
      const saved = Object.freeze({ ...row, id: `manual-${nextId++}` })
      rows = Object.freeze([saved, ...rows])
      for (const listener of listeners) listener()
      return { errors, row: saved }
    },
  }
}

export const launchSession = createLaunchSession(accountSession.getSnapshot, categorySession.getSnapshot)
