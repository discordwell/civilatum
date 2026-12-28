import { useSyncExternalStore } from 'react'

const query = '(prefers-reduced-motion: reduce)'
function subscribe(change: () => void) {
  const media = matchMedia(query)
  media.addEventListener('change', change)
  return () => media.removeEventListener('change', change)
}

export function useStill() {
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches, () => true)
}
