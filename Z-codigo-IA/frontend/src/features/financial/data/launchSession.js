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
    add(draft) {
      const { errors, row } = validateLaunchDraft(draft, getAccountCatalog(getExtraAccounts()), getExtraCategories())
      if (!row) return { errors, row: null }
      const saved = Object.freeze({ ...row, id: `manual-${nextId++}` })
      rows = Object.freeze([saved, ...rows])
      for (const listener of listeners) listener()
      return { errors, row: saved }
    },
  }
}

export const launchSession = createLaunchSession(accountSession.getSnapshot, categorySession.getSnapshot)
