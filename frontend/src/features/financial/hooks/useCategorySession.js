import { useSyncExternalStore } from 'react'
import { categorySession } from '../data/categorySession.js'

export function useCategorySession() {
  return useSyncExternalStore(categorySession.subscribe, categorySession.getSnapshot)
}
