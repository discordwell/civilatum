// The Say box: the mouth for a player with no microphone (SPEC section 6, item 1; stream.md section 8). Mashing keys
// fills a line in xQc's voice; Enter says it, and saying it keeps the air alive for characters / 8 seconds. The
// characters live in the sim (senses.say.chars); which line is up is the screen's business, kept here.
import { useSyncExternalStore } from 'react'
import { SENSES } from '../sim/systems/senses'
import type { Action, GameState } from '../sim/types'

/** Characters one mashed key puts in the line: mashing about 9 keys a second fills 27, which buys 3.4 s of air. */
export const MASH_CHARS = 3

/**
 * Filler lines in his style, written for the game (none is a quote). Each fits one 60-character Say line. The
 * content unit may replace them with curated ones.
 */
export const SAY_LINES: readonly string[] = [
  'chat this machine is RIGGED dude',
  'okay okay okay, we are actually cooking now',
  'chat, chat, listen. listen to me',
  'bro the agents are locked in right now',
  'no way. no way. NO WAY chat',
  'we are so back. it is so over. we are so back',
  'who is making this game? me. I am',
  'one more spin, one more, I can feel it',
  'chat is this good? be honest. be HONEST',
  'this is the greatest game ever made, trust',
]

export interface SayLine {
  text: string
  to?: string // the chat message a shout-out answers
}

let index = 0
let prefilled: SayLine | null = null
let ver = 0
const subs = new Set<() => void>()
function changed(): void {
  ver++
  for (const l of subs) l()
}

/** The line the Say box is filling now. */
export function sayLine(): SayLine {
  return prefilled ?? { text: SAY_LINES[index % SAY_LINES.length]! }
}

/** Chat's shout-out puts its line in the box ("Yo MoonDad, welcome in"); Enter then says it to that message. */
export function prefillSay(text: string, to?: string): void {
  prefilled = to === undefined ? { text: text.slice(0, SENSES.sayMaxChars) } : { text: text.slice(0, SENSES.sayMaxChars), to }
  changed()
}

/** Re-renders when the line changes. */
export function useSayLine(): SayLine {
  useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    () => ver,
    () => ver,
  )
  return sayLine()
}

/** Keys that mash the line: letters and the space. Digits stay free for chat's answers, = and - for the face. */
const MASHES = /^[\p{L} ]$/u

/**
 * What a key does in the Say box: a letter or a space mashes the line, Enter says it. Null when the key is not the
 * Say box's. An empty list: the key is the box's but changes nothing (the line is already full).
 */
export function sayKey(key: string, s: GameState): Action[] | null {
  const line = sayLine()
  const chars = s.senses.say.chars
  if (key === 'Enter') {
    if (chars === 0) return []
    if (prefilled) prefilled = null
    else index++
    changed()
    return [line.to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to: line.to }]
  }
  if (!MASHES.test(key)) return null
  if (chars >= line.text.length) return []
  return [{ type: 'stream/say', keys: Math.min(MASH_CHARS, line.text.length - chars) }]
}
