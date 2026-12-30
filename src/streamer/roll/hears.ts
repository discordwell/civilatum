import { useSyncExternalStore } from 'react'

// The pause's own switch. By itself: whoever only turns it needs nothing of how it sounds (sound.ts).

const KEY = 'streamer/cheese/sound'
let open: boolean | null = null
const ears = new Set<() => void>()

/** Is the game's sound on? The pause switches it, and this browser remembers it. */
export function hears(): boolean {
  if (open === null) {
    try {
      open = globalThis.localStorage?.getItem(KEY) !== '0'
    } catch {
      open = true
    }
  }
  return open
}
export function switchSound(on = !hears()) {
  open = on
  try {
    globalThis.localStorage?.setItem(KEY, on ? '1' : '0')
  } catch {
    // Blocked storage: it holds until the page is left.
  }
  for (const l of ears) l()
}
export const useEars = () => useSyncExternalStore((l) => (ears.add(l), () => void ears.delete(l)), hears, hears)
