// T over a game: the line that opens over his face, for words of his own in the middle of a fight (user, 2026-12-22: "you can
// type and it'll read your 'responses' live to you"). It is the Say box's own line (say.ts) in another place, so what is begun
// in one goes on in the other. Until 2026-12-29 T said a ready-made line at once, and three strangers out of three typed
// theirs after it, into the gun. That line stands there in grey now: T again, or Enter, says it. Where somebody waits for an
// answer, or a sponsor for his line, T still says that at once.
import { CALLOUT_LINES } from '../content/chat'
import { canSay } from '../sim/systems/chat/needs'
import { openLine } from '../sim/systems/guests'
import { readToSay } from '../sim/systems/inbox'
import { canCallOut, handsOnGame } from '../sim/systems/senses'
import type { Action, GameState } from '../sim/types'
import { cutTyped, nextCallout, sayFor, sayKey, shoutLine, typedText } from './say'
import { act, getState, onEvents } from './store'

/** What T does now, in a game: answers who asks, says a sponsor's line, or opens the line. */
export function tDoes(s: GameState): 'answer' | 'ad' | 'line' {
  // Nobody means to answer what has not been there long enough to be read.
  if (openLine(s) || (s.chat.ask && s.clock.sec - s.chat.ask.at >= READ_SEC)) return 'answer'
  return readToSay(s) ? 'ad' : 'line'
}

const READ_SEC = 0.6

/** Two taps of T within this many ms are the ready-made line, unless a letter comes as soon after them: "that" begins with one too. */
const TAP_MS = 400
/** A finger that goes on tapping opens no new line for this long. */
const DEAF_MS = 900

let openedAt = -Infinity
let saidAt = -Infinity
let tapped: ReturnType<typeof setTimeout> | null = null // a second tap, which may still be the t of a word

const untap = (): void => {
  if (tapped !== null) clearTimeout(tapped)
  tapped = null
}

/** A name that waits for its shout-out: the ready-made line is theirs then. */
let shout: { id: number; text: string } | null = null
function shoutFor(s: GameState): string | null {
  const r = s.chat.rainbow
  if (!r) return null
  if (shout?.id !== r.id) shout = { id: r.id, text: shoutLine(r.name) }
  return shout.text
}

/** The ready-made line, or null where there is none: nobody shouts about a game he does not play. */
function ready(s: GameState): string | null {
  const game = handsOnGame(s)
  return shoutFor(s) ?? (game && canCallOut(s) ? nextCallout(CALLOUT_LINES[game].filter((x) => canSay(s, x))) : null)
}

export interface LineNow {
  typed: string
  /** In grey, for whoever types nothing. */
  ready: string | null
  /** T was tapped twice: it is about to be said. */
  picked: boolean
  /** Whose name is in it. */
  name: string | null
}

/** The line as it stands over his face, or null while it is shut. */
export function lineNow(s: GameState): LineNow | null {
  if (s.senses.line.open === null || s.clock.phase !== 'live') return null
  const offers = typedText() === '' || tapped !== null ? ready(s) : null
  return { typed: tapped === null ? typedText() : '', ready: offers, picked: tapped !== null && offers !== null, name: s.chat.rainbow?.name ?? null }
}

const shut: Action = { type: 'stream/line', open: false }

function sayReady(s: GameState): Action[] {
  untap()
  cutTyped(0)
  saidAt = performance.now()
  const r = s.chat.rainbow
  const text = ready(s)
  if (text === null) return [shut]
  return r ? [...sayFor(text, r.name), shut] : [{ type: 'stream/callout' }, shut]
}

/** T in a game with nobody to answer. */
export function openTheLine(): Action[] {
  const now = performance.now()
  if (now - saidAt < DEAF_MS) return []
  openedAt = now
  return [{ type: 'stream/line', open: true }]
}

/** A click on the game: his hands are there again, and what he began waits for the next T. */
export const backToTheGame = (): Action[] => {
  untap()
  return [shut]
}

/**
 * A key while the line is open: all of them are its, but the face's, and the desk's with Alt. An empty list sends nothing; null
 * when it is the desk's.
 */
export function lineKey(k: { code: string; key: string; alt?: boolean; ctrl?: boolean; meta?: boolean; repeat?: boolean }, s: GameState): Action[] | null {
  if (k.alt || k.ctrl || k.meta) return null
  if (k.code === 'Escape') {
    if (k.repeat) return []
    untap()
    cutTyped(0)
    return [shut]
  }
  if (k.key === 'Enter') {
    if (k.repeat) return []
    return tapped || typedText().trim() === '' ? sayReady(s) : sayKey('Enter', s)
  }
  if (k.key === '=' || k.key === '-' || k.code === 'Backspace') return null
  if ([...k.key].length !== 1) return []
  const t = k.key.toLowerCase() === 't'
  if (tapped) {
    if (t) return k.repeat ? [] : sayReady(s)
    untap()
  } else if (t && typedText() === '') {
    // The T that opened it, held down.
    if (k.repeat) return []
    if (performance.now() - openedAt < TAP_MS)
      tapped = setTimeout(() => {
        const now = getState()
        if (now.senses.line.open === null) untap()
        else sayReady(now).forEach(act)
      }, TAP_MS)
  }
  return sayKey(k.key, s)
}

onEvents((ev) => {
  if (ev.type === 'clock/end') untap()
})
