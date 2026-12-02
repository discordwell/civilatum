// Type mode, the pure rules (user, 2026-11-30): "I'd like to try a system where you have to type the words instead of
// keyboard mashing--slow the game progression down proportionately." Which characters of a text take a key, which
// fill themselves in, and what one key does at a place in the text. hands.ts keeps the little state it needs; the
// screens draw it with TypeText.

export type InputMode = 'mash' | 'type'
export const INPUT_MODES: readonly InputMode[] = ['mash', 'type']
export const isInputMode = (x: unknown): x is InputMode => x === 'mash' || x === 'type'

const LETTER = /\p{L}/u
const EPS = 1e-9
const SPACE = /\s/

/** A letter as a typist means it: lower case, accents off. "É" and "e" are the same key. */
export function fold(ch: string): string {
  return ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/**
 * The forgiving rule, for each character of `text`: does it take a key? Every letter does, in either case, and one
 * space between two words does. Everything else fills itself in as the cursor reaches it: punctuation, digits (they
 * choose options and never type), symbols, a second space, a space before the first word or after the last.
 */
export function keyedChars(text: string): boolean[] {
  const letterAfter: boolean[] = new Array<boolean>(text.length + 1).fill(false)
  for (let i = text.length - 1; i >= 0; i--) letterAfter[i] = letterAfter[i + 1]! || LETTER.test(text[i]!)
  const out: boolean[] = []
  let afterLetter = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (LETTER.test(ch)) {
      out.push(true)
      afterLetter = true
    } else if (SPACE.test(ch) && afterLetter && letterAfter[i + 1]) {
      out.push(true)
      afterLetter = false
    } else out.push(false)
  }
  return out
}

/** The first index at or after `at` that takes a key: where the cursor rests. text.length when none is left. */
function nextKeyed(keyed: readonly boolean[], at: number): number {
  let i = Math.max(0, at)
  while (i < keyed.length && !keyed[i]) i++
  return i
}

/** Where the cursor rests in `text` with `at` characters of it typed: punctuation in front of it is already in. */
export function cursorAt(text: string, at: number): number {
  return nextKeyed(keyedChars(text), at)
}

/** A character a key can type: a letter or a space. */
export function typesText(key: string): boolean {
  return key.length === 1 && (LETTER.test(key) || key === ' ')
}

/**
 * The rest of the word the cursor is in, when at least one of its letters is typed: from the cursor through the space
 * after it (or the end of the text). `keys` is how many keys that takes, `end` where the word's letters end (the
 * space, or the end of the text), `to` where typing it all leaves the cursor. Null at the start of a word or on a
 * space.
 */
export function restOfWord(text: string, at: number): { keys: number; end: number; to: number } | null {
  const keyed = keyedChars(text)
  const q = nextKeyed(keyed, at)
  if (q >= text.length || !LETTER.test(text[q]!)) return null
  let prev = q - 1
  while (prev >= 0 && !keyed[prev]) prev--
  if (prev < 0 || !LETTER.test(text[prev]!)) return null
  let keys = 0
  let i = q
  for (; i < text.length; i++) {
    if (!keyed[i]) continue
    keys++
    if (!LETTER.test(text[i]!)) break // the space that ends the word
  }
  return { keys, end: i, to: i >= text.length ? text.length : nextKeyed(keyed, i + 1) }
}

/**
 * What one key does in type mode. `credit` is what the typist's speed has banked: each right key earns `ratio`
 * characters (1 at the game's base typing speed; research and coffee raise it: see hands.ts) and every character
 * typed spends one.
 *   right      the text is typed up to `to`, with the punctuation after it filled in
 *   complete   a space that finished the word for you: the bank covered its other letters (Prompt Snippets, Voice
 *              Prompting, coffee: what makes a masher type more makes a typist type less)
 *   wrong      not the next letter: nothing goes in, and the screen marks it
 *   harmless   punctuation, or a second space: nothing goes in, nothing is marked
 *   done       nothing is left to type
 * A right key always types (user, 2026-12-01: "I hit keys and they weren't being registered"). Below 1 the bank
 * stays empty: hunger slows a typist by hiding the text ahead (clearTo), never by eating a key, which left the cursor
 * a letter behind a typist's fingers and turned every key after it into a typo.
 */
export type KeyResult = { kind: 'right' | 'complete'; to: number; credit: number } | { kind: 'wrong' | 'harmless' | 'done' }

export function pressKey(text: string, at: number, key: string, credit = 0, ratio = 1): KeyResult {
  const keyed = keyedChars(text)
  const q = nextKeyed(keyed, at)
  const land = (to: number, cost: number, kind: 'right' | 'complete' = 'right'): KeyResult => ({ kind, to, credit: Math.max(0, credit + ratio - cost) })
  if (!typesText(key)) return { kind: 'harmless' } // the full stop after the last word, too: its letter filled it in
  if (q >= text.length) return at < text.length ? land(text.length, 1) : { kind: 'done' }
  const want = text[q]!
  if (key === ' ') {
    if (SPACE.test(want)) return land(nextKeyed(keyed, q + 1), 1)
    const rest = restOfWord(text, at)
    if (rest && credit + ratio >= rest.keys - EPS) return land(rest.to, rest.keys, 'complete')
    return rest ? { kind: 'wrong' } : { kind: 'harmless' } // a space at the start of a word is one too many
  }
  if (LETTER.test(want) && fold(key) === fold(want)) return land(nextKeyed(keyed, q + 1), 1)
  return { kind: 'wrong' }
}

/** Where the letters a Space would finish for you now end (the cursor to there), or null when it would not. */
export function completesTo(text: string, at: number, credit: number, ratio: number): number | null {
  const rest = restOfWord(text, at)
  return rest && credit + ratio >= rest.keys - EPS ? rest.end : null
}

/** Does the cursor wait on the space between two words? */
export function waitsOnSpace(text: string, at: number): boolean {
  const c = cursorAt(text, at)
  return c < text.length && SPACE.test(text[c]!)
}

/**
 * Where the text a hangry typist can read ends: the word the cursor is in, or the next one when it waits on a space,
 * with the punctuation that ends it. Hangry, everything after is fog: you type a word at a time, without reading ahead.
 */
export function clearTo(text: string, at: number): number {
  let i = cursorAt(text, at)
  while (i < text.length && !LETTER.test(text[i]!)) i++
  while (i < text.length && !SPACE.test(text[i]!)) i++
  return i
}
