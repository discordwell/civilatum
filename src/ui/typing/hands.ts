// Type mode's hands (user, 2026-11-30: "type the words instead of keyboard mashing"): the little a typist's keys
// remember between presses, one hand per laptop. The bank of typing speed (model.ts pressKey `credit`), the wrong key
// marked at the cursor until a right key or Backspace takes it away, and the last fumble. The screens send the sim
// what a key typed (agents/typeText, work/typeReplyText) and draw it all with TypeText.
import { useSyncExternalStore } from 'react'
import { promptAhead, promptCharsPerKey } from '../../sim/systems/agents'
import { BASE_MODS } from '../../sim/systems/upgrades'
import { replyPerKey } from '../../sim/systems/work'
import type { Agent, Email, GameState } from '../../sim/types'
import { pressKey } from './model'
import type { KeyResult } from './model'

export type Side = 'home' | 'work'

/** A wrong key, drawn over the character it missed until a right key or Backspace. `n` re-keys its shake. */
export interface Mark {
  at: number
  key: string
  n: number
}

interface Hand {
  /** The agent or email the mark and the fumble belong to. Another target drops them. */
  target: string | null
  credit: number
  mark: Mark | null
  fumble: { at: number; n: number } | null
}

const fresh = (): Hand => ({ target: null, credit: 0, mark: null, fumble: null })
const hands: Record<Side, Hand> = { home: fresh(), work: fresh() }
let seq = 0
let version = 0
const listeners = new Set<() => void>()
function changed(): void {
  version++
  for (const l of listeners) l()
}

/**
 * How many characters one right key is worth on this side, against the game's base: what research, coffee and hunger
 * do to a masher's keys (promptCharsPerKey, replyPerKey) they do to a typist's. Above 1 the bank fills and Space
 * finishes words; below 1 some right keys fumble.
 */
export function typingRatio(s: GameState, side: Side): number {
  return side === 'home' ? promptCharsPerKey(s) / BASE_MODS.charsPerKey : replyPerKey(s) / BASE_MODS.replyCharsPerKey
}

/** A text to type and how much of it is in. */
export interface Typed {
  text: string
  at: number
}

/** An agent's prompt in type mode: its draft, then the prompt text typing grows it into (promptAhead). */
export function typedPrompt(s: GameState, a: Agent): Typed {
  return { text: a.draft + promptAhead(s, a), at: a.draft.length }
}

/** An email's reply in type mode. */
export function typedReply(e: Email): Typed {
  return { text: e.replyText, at: Math.min(e.replyText.length, Math.floor(e.replyTyped + 1e-6)) }
}

function handFor(side: Side, target: string): Hand {
  const h = hands[side]
  if (h.target !== target) {
    h.target = target
    h.mark = null
    h.fumble = null
  }
  return h
}

/**
 * One typed key into `text`, of which `at` characters are typed, on `target`. Returns what it did; the caller sends
 * the sim the characters a right or complete key typed (`to - at`), and plays the sound.
 */
export function typeKey(side: Side, target: string, text: string, at: number, key: string, ratio: number): KeyResult {
  const h = handFor(side, target)
  const r = pressKey(text, at, key, h.credit, ratio)
  switch (r.kind) {
    case 'right':
    case 'complete':
      h.credit = r.credit
      h.mark = null
      h.fumble = null
      break
    case 'fumble':
      h.credit = r.credit
      h.fumble = { at, n: ++seq }
      break
    case 'wrong':
      h.mark = { at, key, n: ++seq }
      break
    case 'harmless':
    case 'done':
      return r
  }
  changed()
  return r
}

/** Backspace on a marked wrong key: takes the mark away. False when there was none on this target. */
export function clearMark(side: Side, target: string): boolean {
  const h = hands[side]
  if (h.target !== target || !h.mark) return false
  h.mark = null
  changed()
  return true
}

/** What the hand shows on `target` with `at` characters typed: a mark or a fumble only where it was made. */
export function handOn(side: Side, target: string, at: number): { credit: number; mark: Mark | null; fumble: number | null } {
  const h = hands[side]
  const here = h.target === target
  return {
    credit: h.credit,
    mark: here && h.mark?.at === at ? h.mark : null,
    fumble: here && h.fumble?.at === at ? h.fumble.n : null,
  }
}

/** Is a wrong key marked on `target`? Backspace then takes it away instead of doing its own thing. */
export function marked(side: Side, target: string | null | undefined, at: number): boolean {
  return target != null && handOn(side, target, at).mark !== null
}

/**
 * The agent or email this side's last key went to, right or wrong (or null). A reply you pressed a key on is one you
 * started, though a typo on its first letter typed nothing: Backspace keeps it (work/model keepsReply).
 */
export function keyedOn(side: Side): string | null {
  return hands[side].target
}

/** A new run or a loaded one: nothing banked, nothing marked. */
export function resetHands(): void {
  hands.home = fresh()
  hands.work = fresh()
  changed()
}

/** Re-render the caller when a key changes a hand (a mark, a fumble), which the sim does not publish. */
export function useHands(): number {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => version,
    () => version,
  )
}
