// T over a game: the line that opens over his face, for words of his own in the middle of a fight (user, 2026-12-22: "you can
// type and it'll read your 'responses' live to you"). It is the Say box's own line (say.ts) in another place, so what is begun
// in one goes on in the other. Until 2026-12-29 T said a ready-made line at once, and three strangers out of three typed
// theirs after it, into the gun. That line stands there in grey now: T again, or Enter, says it. Where somebody waits for an
// answer, or a sponsor for his line, T still says that at once.
import { openLine } from '../sim/systems/guests'
import { askedNow } from '../sim/systems/happening'
import { readToSay } from '../sim/systems/inbox'
import { canCallOut, handsOnGame } from '../sim/systems/senses'
import type { HandsGame } from '../sim/systems/senses/types'
import type { Action, GameState } from '../sim/types'
import { clamp } from '../sim/util'
import { breakOff, calloutsNow, cutTyped, happeningLine, nextCallout, sayKey, sayReadyMade, shoutLine, typedText, typesTo, typing } from './say'
import { act, getState, onEvents } from './store'

/** A question that has not been up long enough to be read is not what he means to answer. By the page's clock: its own stands still in a wave. */
const READ_MS = 600
let read = { id: 0, at: 0 }
function readBy(ask: { id: number } | null): boolean {
  if (!ask) return false
  const now = performance.now()
  if (read.id !== ask.id) read = { id: ask.id, at: now }
  return now - read.at >= READ_MS
}

/**
 * T answers the viewer who asks, now. His card in the tray shows a T then and at no other time: three strangers of 2026-12-29 pressed it on sight, a line opened
 * instead, and the game stood still.
 */
export const tAnswers = (s: GameState): boolean => handsOnGame(s) !== null && !askedNow(s) && !openLine(s) && readBy(s.chat.ask)

/** 1, 2 or 3: that answer to whoever asks, a guest first; null when nobody does. */
export function answerWith(s: GameState, option: number): Action | null {
  const here = askedNow(s)
  if (here) return option < here.choices.length ? { type: 'happening/answer', id: here.id, option } : null
  const line = openLine(s)
  if (line) return { type: 'guests/answer', id: line.id, option: option as 0 | 1 | 2 }
  return s.chat.ask ? { type: 'chat/reply', option } : null
}

/**
 * A T that comes this many ms after a question has closed was for that one. Regression (a newcomer, 2026-12-29, twice): it opened the line, the game stood still, and
 * the keys she drove with were typed into it, "wwawtw".
 */
const LATE_MS = 1200
let closed = { at: -Infinity, answered: false }

/**
 * What T does now, in a game: whatever somebody waits for, at once: an answer, a sponsor's line, a name. With nobody waiting it opens the line, or it comes a moment late.
 * (For a name it had opened the line too, and the game stood still: three newcomers of three could not say what T was for, 2026-12-29.)
 */
export function tDoes(s: GameState): 'answer' | 'ad' | 'name' | 'line' | 'late' {
  const here = askedNow(s)
  if (here) return here.t === 'now' ? 'answer' : 'line'
  const late = performance.now() - closed.at < LATE_MS
  if ((late && s.chat.ask) || readBy(s.chat.ask) || openLine(s)) return 'answer'
  if (readToSay(s)) return 'ad'
  if (s.chat.rainbow) return 'name'
  return late ? 'late' : 'line'
}
/** Late for a question that went without an answer, he calls something out; and one that is answered he does not answer twice. */
export const saysLate = (): Action[] => (closed.answered ? [] : [{ type: 'stream/callout' }])

/**
 * The second T says the ready-made line, unless a letter comes first: "that" begins with one too. His own two taps say how long
 * that may take, in ms: so many times as long as there was between them.
 */
const WAIT = { beats: 2, least: 350, most: 1000 }
/**
 * And a t may still have been a word's after that: somebody who types with one finger finds the T twice as fast as the h. So the
 * next letter within so many ms that his game has no use for goes on with the word, and those the game took meanwhile are in it.
 * Until 2026-12-29 the line was shut for good, and "there" was WATCH THIS and a gun reloaded.
 */
const WORD = { ms: 2000, letters: 4 }
/** The letters each game plays with, as its view reads them, and those one walks and drives with. */
const PLAYS: Record<HandsGame, string> = { deadwatch: 'wasdrq', gacha: 'xa', roblox: 'wasdepb' }
const WALKS = 'wasd'
/** T T W, and he runs: one of those, right after the second T and still down so many ms later, was no letter. */
const HOLD_MS = 300
/** A finger that goes on tapping opens no new line for this long. */
const DEAF_MS = 900

let openedAt = -Infinity
let saidAt = -Infinity
let tapped: ReturnType<typeof setTimeout> | null = null // a second tap, which may still be the t of a word
let word: { text: string; at: number } | null = null // it has been said, and still may be one: with what he pressed since
let walks: { key: string; till: ReturnType<typeof setTimeout> } | null = null // the letter after it is one he walks with

const untap = (): void => {
  if (tapped !== null) clearTimeout(tapped)
  tapped = null
}

const typesOn = (): void => {
  if (walks !== null) clearTimeout(walks.till)
  walks = null
}
/** A key came up. */
export const letUp = (e: { key: string }): void => {
  if (walks?.key === e.key.toLowerCase()) typesOn()
}

/** A name that waits for its shout-out: the ready-made line is theirs then. */
let shout: { id: number; text: string } | null = null
export function shoutFor(s: GameState): string | null {
  const r = s.chat.rainbow
  if (!r) return null
  if (shout?.id !== r.id) shout = { id: r.id, text: shoutLine(r.name) }
  return shout.text
}

/** The ready-made line. */
function ready(s: GameState): string {
  const game = handsOnGame(s) ?? 'gacha'
  return happeningLine(s)?.text ?? shoutFor(s) ?? nextCallout(calloutsNow(s, game))
}

export interface LineNow {
  typed: string
  /** In grey, for whoever types nothing. */
  ready: string | null
  /** T was tapped twice: it is about to be said. */
  picked: boolean
  /** Whose name is in it; and the one that comes before what he types. */
  name: string | null
  to: string | null
}

/** The line as it stands over his face, or null while it is shut. */
export function lineNow(s: GameState): LineNow | null {
  if (s.senses.line.open === null || s.clock.phase !== 'live') return null
  const picked = tapped !== null
  return { typed: picked ? '' : typedText(), ready: typedText() === '' || picked ? ready(s) : null, picked, name: s.chat.rainbow?.name ?? null, to: picked ? null : typesTo(s) }
}

const shut: Action = { type: 'stream/line', open: false }

function sayReady(s: GameState): Action[] {
  untap()
  typesOn()
  word = null
  cutTyped(0)
  saidAt = performance.now()
  const here = happeningLine(s)
  const r = s.chat.rainbow
  // Shut first: his hands never left the game for it, and it waits for them only after a line he has typed (senses backAt).
  if (here) return [shut, ...sayReadyMade(here.text, here.to)]
  if (r) return [shut, ...sayReadyMade(ready(s), r.name)]
  // A call-out is about what the hands do (senses canCallOut). While they rest it is a line like any he types.
  return canCallOut(s) ? [{ type: 'stream/callout' }, shut] : [shut, ...sayReadyMade(ready(s))]
}

/** The same when its time has come: false when the line has been shut meanwhile. */
function sayNow(): boolean {
  const s = getState()
  const open = s.senses.line.open !== null
  if (open) sayReady(s).forEach(act)
  untap()
  return open
}

/** T, Alt+S or the button on the card, and a name waits: he shouts it, and his game goes on. What he has begun to write goes with it. `t`: letters may follow, and then it is the line after all. */
export function sayTheName(s: GameState, t = false): Action[] {
  if (typedText().trim() !== '') return sayKey('Enter', s) ?? []
  const out = sayReady(s)
  if (t) word = { text: '', at: performance.now() }
  return out
}
/** T in a game with nobody to answer. */
export function openTheLine(): Action[] {
  const now = performance.now()
  if (now - saidAt < DEAF_MS) return []
  word = null
  openedAt = now
  return [{ type: 'stream/line', open: true }]
}

/** A click on the game: his hands are there again. A line he has picked is said, and one he began waits for the next T. */
export const backToTheGame = (s: GameState): Action[] => (tapped ? sayReady(s) : [shut])

/** Any press but a letter's: he plays, and the t was no word's. */
export const noWord = (): void => void (word = null)

/**
 * Every press, before the game under his hands sees it: null when it is not for the line. The ready-made line has been said, and
 * here comes the h: he breaks off, and the line is open again with all he has typed.
 */
export function goesOn(k: { key: string; alt?: boolean; ctrl?: boolean; meta?: boolean; repeat?: boolean }, s: GameState): Action[] | null {
  if (!word) return null
  if (k.key === 'Shift' || k.key === 'CapsLock') return null
  const { text, at } = word
  const now = performance.now()
  word = null
  const game = handsOnGame(s)
  const key = k.key.toLowerCase()
  // A key held down walks.
  if (!game || s.senses.line.open !== null || now - at > WORD.ms || k.alt || k.ctrl || k.meta || k.repeat || !/^\p{L}$/u.test(key) || key === 't') return null
  if (PLAYS[game].includes(key)) {
    if (text.length < WORD.letters) word = { text: text + k.key, at: now }
    return null
  }
  breakOff(text)
  return [{ type: 'stream/line', open: true }, ...(sayKey(k.key, s) ?? typing())]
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
  if (!k.repeat) typesOn()
  const key = k.key.toLowerCase()
  // W held down in a line with nothing in it but what one walks with: he is walking. (An A held down is a scream.)
  if (k.repeat && 'wsd'.includes(key) && handsOnGame(s) !== 'gacha' && /^[wasd]*$/i.test(typedText())) {
    untap()
    cutTyped(0)
    return [shut]
  }
  const t = key === 't'
  if (tapped) {
    if (t || k.key === ' ') return k.repeat ? [] : sayReady(s)
    untap()
    if (handsOnGame(s) !== 'gacha' && WALKS.includes(key)) walks = { key, till: setTimeout(sayNow, HOLD_MS) }
  } else if (t && typedText() === '') {
    // The T that opened it, held down.
    if (k.repeat) return []
    const gap = performance.now() - openedAt
    tapped = setTimeout(() => {
      const text = typedText()
      if (sayNow()) word = { text, at: performance.now() }
    }, clamp(WAIT.beats * gap, WAIT.least, WAIT.most))
  }
  return sayKey(k.key, s)
}

onEvents((ev) => {
  if (ev.type === 'chat/askClosed' || ev.type === 'guests/answered') closed = { at: performance.now(), answered: !!ev.reply }
  if (ev.type !== 'clock/end') return
  untap()
  typesOn()
  noWord()
})
