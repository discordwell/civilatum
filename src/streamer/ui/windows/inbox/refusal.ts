// The last answer the sim turned down in the inbox, for the mail it was turned down in to say why (play-w3f: a
// sponsor's Enter before its reply was typed did nothing at all). Kept here, beside the store's event stream, as the
// terminal keeps its flashes (terminal/events.ts), so the mail shows it on the render that follows the key.
import type { GameState } from '../../../sim/types'
import { onEvents, refresh } from '../../store'

export interface Refusal {
  id: number // the mail
  why: 'untyped' | 'notLive' | 'noEnter' // noEnter: the mail has no answer Enter takes (a link worth clicking)
  n: number // how many so far: a second refusal flashes again
}

/** The run it happened in: mail ids start again with a new run. */
let last: (Refusal & { run: GameState }) | null = null
let installed = false

export function installInboxEvents(): void {
  if (installed) return
  installed = true
  onEvents((ev, s) => {
    if (ev.type !== 'inbox/refused' || (ev.why !== 'untyped' && ev.why !== 'notLive')) return
    last = { id: ev.id, why: ev.why, n: (last?.n ?? 0) + 1, run: s }
  })
}

/** The last refused answer, if it was this mail's in this run. */
export const refusalFor = (s: GameState, id: number): Refusal | null => (last?.run === s && last.id === id ? last : null)

/**
 * Enter on a mail it takes no answer from, such as the Morse code one whose link is worth a click
 * (verify-teach-w3g-r3b: Enter there did nothing and said nothing). The view's own refusal, not the sim's: it changes
 * nothing but the words.
 */
export function refuseEnter(s: GameState, id: number): void {
  last = { id, why: 'noEnter', n: (last?.n ?? 0) + 1, run: s }
  refresh()
}
