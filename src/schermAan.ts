// Scherm aan houden met de Screen Wake Lock API (F14), zoals Lijstjes F54.
import { useEffect } from 'react'

export function useSchermAan(aan: boolean): void {
  useEffect(() => {
    if (!aan || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let weg = false
    const vraag = () => {
      if (document.visibilityState !== 'visible') return
      navigator.wakeLock
        .request('screen')
        .then((l) => {
          if (weg) void l.release()
          else lock = l
        })
        .catch(() => {})
    }
    vraag()
    document.addEventListener('visibilitychange', vraag)
    return () => {
      weg = true
      document.removeEventListener('visibilitychange', vraag)
      void lock?.release()
    }
  }, [aan])
}
