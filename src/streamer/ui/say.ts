// The Say box: the mouth for a player with no microphone (SPEC section 6, item 1; stream.md section 8). Mashing keys
// fills a line in xQc's voice about what is on stream; Enter says it, and saying it keeps the air alive for
// characters / 8 seconds. The characters live in the sim (senses.say.chars); which line is up is the screen's business,
// kept here. A shout-out puts its own line in the box, addressed to the rainbow name, and Enter sends the name along.
// While a guest's line is open, the box's next free line is the reply to it, addressed to `guest:<line id>`, and Enter
// answers the guest. While a game has the keys the box is out of reach, and T calls out instead: the sim says when
// (senses handsOnGame); the line it says is kept here, for the Say row and the face to show. With a guest's line open,
// T sends the same reply the box would.
import { useSyncExternalStore } from 'react'
import { CALLOUT_LINES, SAY_LINES, SHOUTOUT_SAY } from '../content/chat'
import { GUEST_PARTS, MAIL_BY_ID } from '../content/mail'
import type { GuestLine } from '../content/mail'
import type { SayScene } from '../content/chat'
import type { Source } from '../sim/systems/desk/types'
import { openLine } from '../sim/systems/guests'
import { SENSES } from '../sim/systems/senses'
import type { HandsGame } from '../sim/systems/senses/types'
import type { Action, GameState } from '../sim/types'
import { onEvents } from './store'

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
  deadwatch: 'deadwatch',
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
let current: SayLine | null = null // the scene's line being mashed: it holds still until Enter, whatever goes on air
let prefilled: SayLine | null = null // a line the player asked for: a shout-out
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
 * The line put in the box. A shout-out stays while the rainbow name it greets is in chat; once that viewer has left or
 * was shouted out some other way, the line is for no one and lapses.
 */
function shoutUp(s?: GameState): SayLine | null {
  const to = prefilled?.to
  if (!prefilled || to === undefined || !s) return prefilled
  return to === s.chat.rainbow?.name ? prefilled : null
}

/**
 * The reply to the guest's open line, addressed to it, for as long as the line is open. It is read from the sim each
 * time and never stored, so it is up whenever the box is free during the line's window, and gone the moment the line
 * closes another way. (verify-polish-w3e-r1: the call layer put it in the box once, as the line opened, and only into
 * an empty box; a player mid-line when the guest spoke never saw it, and the line ran out.)
 */
function guestReply(s: GameState): SayLine | null {
  const line = openLine(s)
  if (!line) return null
  return { text: replyText(line.def), to: `guest:${line.id}` }
}

/** Which of a guest line's three replies the keys send (the Say box, and T in a game): the first that reads it right. */
export const keyedReply = (wrong: 0 | 1 | 2): 0 | 1 | 2 => (wrong === 0 ? 1 : 0)

/**
 * The slogan of the ad read being talked, while it is (the sim's deal.reading). Read from the sim each time, as a
 * guest's reply is: verify-hands-w3h-r2 found that after a typed pass that did not finish the read, the box offered an
 * ordinary line while the deal's tag still said "type it, then ↵".
 */
function sloganUp(s: GameState): SayLine | null {
  const read = s.inbox.deals.find((d) => d.kind === 'adRead' && d.reading)
  const slogan = read && MAIL_BY_ID[read.def]?.slogan
  return slogan ? { text: slogan.slice(0, SENSES.sayMaxChars) } : null
}

const replyText = (def: GuestLine): string => def.ask.replies[keyedReply(def.ask.wrong)]!.slice(0, SENSES.sayMaxChars)

const GUEST_LINES: ReadonlyMap<string, GuestLine> = new Map(
  Object.values(GUEST_PARTS).flatMap((p) => [...p.hello, ...p.lines]).map((l) => [l.id, l]),
)

let bugLine: SayLine | null = null // a bug on screen in a playtest, offered by the Roblox window
let lapsed: { name: string; day: number; sec: number } | null = null // a shout-out line whose name left before Enter

/** How long the Say box says a shout-out's name left, in stream seconds, unless a key comes first. */
const LAPSE_SEC = 3

/**
 * The rainbow name whose shout-out line was in the box when they left chat, for the box to say so for a moment
 * (play-first10: the line turned silently into an ordinary one, which read as if the shout-out had worked).
 */
export const shoutLapsed = (s: GameState): string | null =>
  lapsed && lapsed.day === s.clock.day && s.clock.sec - lapsed.sec <= LAPSE_SEC ? lapsed.name : null
let sent: { text: string; day: number; sec: number } | null = null // the last line Enter said, and when

/**
 * The Roblox window, while a playtest runs: a line that reports the bug on screen, as the box's free line, or null
 * when none is there to report (play-w3f: a Say line could report no bug on the desk).
 */
export function offerBugLine(text: string | null): void {
  if ((bugLine?.text ?? null) === text) return
  bugLine = text === null ? null : { text: text.slice(0, SENSES.sayMaxChars) }
  changed()
}

/**
 * The words of the line the box said just now, for the playtest to hear as a typed report; null when the last Say line
 * went out some other way (a script's stream/sayEnter) or a while ago.
 */
export const lastSaid = (s: GameState): string | null =>
  sent && sent.day === s.clock.day && Math.abs(s.clock.sec - sent.sec) <= 0.5 ? sent.text : null

/**
 * The line the Say box is filling now: a shout-out the player asked for, the line being mashed, the reply to a guest's
 * open line, the slogan of the ad read being talked, the report of a bug on screen in a playtest, or the next one about
 * what is on stream. The slogan comes before the bug on purpose: an ad read is paid only if it is talked through before
 * it is due, while a bug stays on screen to report once the read is done.
 */
export function sayLine(s?: GameState): SayLine {
  const held = s && s.senses.say.chars === 0 ? null : current // a line is being mashed only while some of it is
  return shoutUp(s) ?? held ?? (s && (guestReply(s) ?? sloganUp(s))) ?? bugLine ?? lineOf(s ? sayScene(s) : scene)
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

// ---------- call-outs ----------

let calls = 0
let callout: { text: string; day: number; until: number } | null = null

/**
 * A call-out went on the air: the next line about the game the hands are on, or, when it answered a guest's line
 * (`line`, its GuestLine id), the reply the keys send, until its air runs out.
 */
export function noteCallout(s: GameState, game: HandsGame, until: number, line?: string): void {
  const pool = CALLOUT_LINES[game]
  const reply = line === undefined ? undefined : GUEST_LINES.get(line)
  callout = { text: reply ? replyText(reply) : pool[calls++ % pool.length]!, day: s.clock.day, until }
  changed()
}

/** The call-out on the air now, or null. */
export function calloutLine(s: GameState): string | null {
  const c = callout
  return c && s.clock.phase === 'live' && s.clock.day === c.day && s.clock.sec < c.until ? c.text : null
}

// Whoever sent it (the T key, a click, a script), the line follows the sim's event.
onEvents((ev, s) => {
  if (ev.type === 'stream/calledOut') noteCallout(s, ev.game, ev.until, ev.line)
  if (ev.type === 'chat/rainbowLeft' && prefilled?.to === ev.name) {
    lapsed = { name: ev.name, day: s.clock.day, sec: s.clock.sec }
    prefilled = null
    changed()
  }
})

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
  if (lapsed) {
    lapsed = null
    changed()
  }
  scene = sayScene(s)
  prefilled = shoutUp(s)
  const chars = s.senses.say.chars
  if (chars === 0) current = null // a line left half said when a stream ended: start a fresh one
  const line = sayLine(s)
  if (key === 'Enter') {
    if (chars === 0) return []
    if (prefilled) prefilled = null
    else if (line.to === undefined && line !== bugLine) index++
    sent = { text: line.text.slice(0, chars), day: s.clock.day, sec: s.clock.sec }
    current = null
    changed()
    return [line.to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to: line.to }]
  }
  if (!MASHES.test(key)) return null
  if (chars >= line.text.length) return []
  // Only the scene's line is held: a guest's reply is the sim's, and must lapse with the line it answers.
  if (current === null && prefilled === null && line.to === undefined) {
    current = line
    changed()
  }
  return [{ type: 'stream/say', keys: Math.min(MASH_CHARS, line.text.length - chars) }]
}
