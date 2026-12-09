import { useSyncExternalStore } from 'react'
import { accountSession } from '../data/accountSession.js'

export function useAccountSession() {
  return useSyncExternalStore(accountSession.subscribe, accountSession.getSnapshot)
}
