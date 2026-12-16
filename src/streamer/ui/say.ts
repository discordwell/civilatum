// The Say box: the mouth for a player with no microphone (SPEC section 6, item 1; stream.md section 8). Mashing keys
// fills a line in xQc's voice about what is on stream; Enter says it, and saying it keeps the air alive for
// characters / 8 seconds. The characters live in the sim (senses.say.chars); which line is up is the screen's business,
// kept here. A shout-out puts its own line in the box, addressed to the rainbow name, and Enter sends the name along;
// a guest's open line puts the reply to it there, addressed to `guest:<line id>`, and Enter answers the guest.
import { useSyncExternalStore } from 'react'
import { SAY_LINES, SHOUTOUT_SAY } from '../content/chat'
import type { SayScene } from '../content/chat'
import type { Source } from '../sim/systems/desk/types'
import { SENSES } from '../sim/systems/senses'
import type { Action, GameState } from '../sim/types'

/** Characters one mashed key puts in the line: mashing about 9 keys a second fills 27, which buys 3.4 s of air. */
export const MASH_CHARS = 3

export interface SayLine {
  text: string
  to?: string // the rainbow name a shout-out is addressed to: the sim matches it as a name typed
}

/** The Say box's lines by what holds most of the frame. */
const SCENE: Record<Source, SayScene> = {
  terminal: 'code',
  gacha: 'gacha',
  overlock: 'overlock',
  roblox: 'game',
  chat: 'chatting',
  inbox: 'inbox',
  other: 'chatting',
  empty: 'empty',
}

export function sayScene(s: GameState): SayScene {
  const sh = s.audience.share
  const main = (Object.keys(sh) as Source[]).reduce((a, b) => (sh[b] > sh[a] ? b : a))
  return SCENE[main]
}

let index = 0
let scene: SayScene = 'empty' // the scene the last key was mashed in
let current: SayLine | null = null // the line being mashed: it holds still until Enter, whatever goes on air
let prefilled: SayLine | null = null
let ver = 0
const subs = new Set<() => void>()
function changed(): void {
  ver++
  for (const l of subs) l()
}

const lineOf = (sc: SayScene): SayLine => {
  const pool = SAY_LINES[sc]
  return { text: pool[index % pool.length]! }
}

/**
 * The line put in the box, while what it answers still waits: a shout-out while the rainbow name it greets is in chat,
 * a reply while the guest's line it answers is open. Once that viewer has left or was shouted out some other way, or
 * the guest's line was answered or ran out, the line is for no one and lapses. (verify-events-w3c-r2: a guest's reply
 * lapsed at once, as a shout-out to a name not in chat, so "send the Say line to them" never answered anyone.)
 */
function shoutUp(s?: GameState): SayLine | null {
  const to = prefilled?.to
  if (!prefilled || to === undefined || !s) return prefilled
  const open = s.guests.visit?.open
  const waiting = to === s.chat.rainbow?.name || (open ? to === `guest:${open.id}` : false)
  return waiting ? prefilled : null
}

/** The line the Say box is filling now: a shout-out, the line being mashed, or the next one about what is on stream. */
export function sayLine(s?: GameState): SayLine {
  return shoutUp(s) ?? current ?? lineOf(s ? sayScene(s) : scene)
}

/** A shout-out's line for a rainbow name, in turn: "yo quietwaffle, welcome in brother". */
export function shoutLine(name: string): string {
  return SHOUTOUT_SAY[index % SHOUTOUT_SAY.length]!.replaceAll('{name}', name)
}

/** Chat's shout-out puts its line in the box; Enter then says it to that name. */
export function prefillSay(text: string, to?: string): void {
  const line = text.slice(0, SENSES.sayMaxChars)
  prefilled = to === undefined ? { text: line } : { text: line, to }
  current = null
  changed()
}

/** The line, re-rendered when it changes. */
export function useSayLine(s: GameState): SayLine {
  useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    () => ver,
    () => ver,
  )
  return sayLine(s)
}

/** Keys that mash the line: letters and the space. Digits stay free for chat's answers, = and - for the face. */
const MASHES = /^[\p{L} ]$/u

/**
 * What a key does in the Say box: a letter or a space mashes the line, Enter says it. Null when the key is not the
 * Say box's. An empty list: the key is the box's but changes nothing (the line is already full).
 */
export function sayKey(key: string, s: GameState): Action[] | null {
  scene = sayScene(s)
  prefilled = shoutUp(s)
  const chars = s.senses.say.chars
  if (chars === 0) current = null // a line left half said when a stream ended: start a fresh one
  const line = sayLine(s)
  if (key === 'Enter') {
    if (chars === 0) return []
    if (prefilled) prefilled = null
    else index++
    current = null
    changed()
    return [line.to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to: line.to }]
  }
  if (!MASHES.test(key)) return null
  if (chars >= line.text.length) return []
  if (current === null && prefilled === null) {
    current = line
    changed()
  }
  return [{ type: 'stream/say', keys: Math.min(MASH_CHARS, line.text.length - chars) }]
}
