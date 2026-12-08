import { useSyncExternalStore } from 'react'
import { launchSession } from '../data/launchSession.js'

export function useLaunchSession() {
  return useSyncExternalStore(launchSession.subscribe, launchSession.getSnapshot)
}
