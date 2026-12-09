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
