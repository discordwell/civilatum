// A guest's invite is not lost to one Backspace (play3: one Backspace said Not now to the guest, and the visit went).
// The first Backspace on an open invite asks; a second within ASK_SEC stream seconds says Not now. The view's own state:
// the sim's choice is the same inbox/choose either way.
import { useSyncExternalStore } from 'react'
import type { GameState } from '../../../sim/types'

/** How long the question stands, in stream seconds. */
export const ASK_SEC = 4

let asked: { id: number; until: number } | null = null
const subs = new Set<() => void>()
const changed = (): void => subs.forEach((f) => f())

/** The first Backspace on invite `id`: the mail asks for a second. */
export function askDecline(s: GameState, id: number): void {
  asked = { id, until: s.clock.sec + ASK_SEC }
  changed()
}

/** Is invite `id` asking for the second Backspace now? */
export const declineAsked = (s: GameState, id: number): boolean =>
  asked !== null && asked.id === id && s.clock.sec <= asked.until

export function clearDecline(): void {
  if (!asked) return
  asked = null
  changed()
}

/** Re-render when the question is asked or cleared. */
export function useDeclineAsk(): void {
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => asked,
    () => asked,
  )
}
