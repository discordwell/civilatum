// The Say box: the line at the bottom of chat, and the mouth for a player with no microphone. (user, 2026-12-22) "you
// can type and it'll read your 'responses' live to you": the words are the player's own, really typed, and Enter has
// them said out loud (ui/senses/typed.ts). While they are being typed they are the screen's, kept here; said, the
// line keeps the air alive for its characters / 8 seconds (stream.md section 8) and the game hears each word. The box
// offers a line where there is one worth saying: a shout-out's greeting, the reply to a guest's open line, the slogan
// of the ad read being talked, the bug on screen in a playtest. Typed as offered, it is addressed where it belongs.
// While a game has the keys the box is out of reach, and T calls out instead: the sim says when (senses handsOnGame);
// the line it says is kept here, for the Say row and the face to show. And an answer picked for a viewer or a guest is said
// here too, by the same voice: who asked what, his words as they come, and what they say to that (exchangeNow).
import { useSyncExternalStore } from 'react'
import { CALLOUT_LINES, SHOUTOUT_SAY } from '../content/chat'
import { MAIL_BY_ID } from '../content/mail'
import { fillChannel } from '../identity/channel'
import { channel } from '../identity/record'
import { canSay } from '../sim/systems/chat/needs'
import { keyedReply, openLine } from '../sim/systems/guests'
import { nextRead } from '../sim/systems/inbox'
import { SENSES } from '../sim/systems/senses'
import type { HandsGame } from '../sim/systems/senses/types'
import type { Action, GameState } from '../sim/types'
import { sample, sayTyped, speaking } from './senses/typed'
import { onEvents } from './store'

/** The longest line the box takes: about ten seconds of talking. */
const MOST_CHARS = 140

export interface SayLine {
  text: string
  to?: string // the rainbow name a shout-out is addressed to: the sim matches it as a name typed
}

let typed = '' // what the player has typed and not said yet
let shouts = 0 // shout-outs offered so far: each takes the next greeting
let prefilled: SayLine | null = null // a line the player asked for: a shout-out
let ver = 0
const subs = new Set<() => void>()
function changed(): void {
  ver++
  for (const l of subs) l()
}

/**
 * The line put in the box. A shout-out stays while the rainbow name it greets is in chat; once that viewer has left or
 * was shouted out some other way, the line is for no one and lapses.
 */
function shoutUp(s: GameState): SayLine | null {
  return prefilled && prefilled.to === s.chat.rainbow?.name ? prefilled : null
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
  return { text: line.def.ask.replies[keyedReply(line.def)]!.slice(0, SENSES.sayMaxChars), to: `guest:${line.id}` }
}

/**
 * The slogan of the ad read being talked (the sim's deal.reading), or of the one that waits to be: said, it is the read. Read
 * from the sim each time, as a
 * guest's reply is: verify-hands-w3h-r2 found that after a typed pass that did not finish the read, the box offered an
 * ordinary line while the deal's tag still said "type it, then ↵".
 */
function sloganUp(s: GameState): SayLine | null {
  const read = s.inbox.deals.find((d) => d.kind === 'adRead' && d.reading) ?? nextRead(s)
  const slogan = read && MAIL_BY_ID[read.def]?.slogan
  return slogan ? { text: slogan.slice(0, SENSES.sayMaxChars) } : null
}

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
 * The line the Say box offers now, or null: a shout-out the player asked for, the reply to a guest's open line, the
 * slogan of the ad read being talked, or the report of a bug on screen in a playtest. The slogan comes before the bug
 * on purpose: an ad read is paid only if it is talked through before it is due, while a bug stays on screen to report
 * once the read is done.
 */
export const sayLine = (s: GameState): SayLine | null => shoutUp(s) ?? guestReply(s) ?? sloganUp(s) ?? bugLine

/** What the player has typed and not said. */
export const typedText = (): string => typed

/** Take the typed line back to its first `to` characters. */
export function cutTyped(to: number): void {
  typed = typed.slice(0, to)
  changed()
}

/** A shout-out's line for a rainbow name, in turn: "yo quietwaffle, welcome in brother". */
export function shoutLine(name: string): string {
  return SHOUTOUT_SAY[shouts++ % SHOUTOUT_SAY.length]!.replaceAll('{name}', name)
}

/** Chat's shout-out has the box offer its line: any words with the name in them greet it. */
export function prefillSay(text: string, to: string): void {
  prefilled = { text: text.slice(0, SENSES.sayMaxChars), to }
  changed()
}

/** Day 1's lesson puts a line in the box, in place of whatever was begun there. */
export function offerName(text: string, to: string): void {
  typed = ''
  prefillSay(text, to)
}

/** The offered line writes itself: its next letter, whichever key was pressed. */
export function writeOffered(): void {
  if (!prefilled || typed.length >= prefilled.text.length) return
  const { text } = prefilled
  let to = typed.length + 1
  while (text[to - 1] === ' ') to++
  typed = text.slice(0, to)
  changed()
}

/** Say the offered line, all of it, however far it is written. */
export function sayOffered(s: GameState): Action[] {
  if (prefilled) typed = prefilled.text
  return sayKey('Enter', s) ?? []
}

// ---------- call-outs ----------

let calls = 0
let callout: { text: string; day: number; until: number } | null = null

/** A call-out went on the air: the next line about the game the hands are on, until its air runs out. */
export function noteCallout(s: GameState, game: HandsGame, until: number): void {
  const pool = CALLOUT_LINES[game].filter((x) => canSay(s, x))
  callout = { text: sloganUp(s)?.text ?? pool[calls++ % pool.length]!, day: s.clock.day, until }
  exchange = null
  changed()
}

/** The call-out on the air now, or null. */
export function calloutLine(s: GameState): string | null {
  const c = callout
  return c && s.clock.phase === 'live' && s.clock.day === c.day && s.clock.sec < c.until ? c.text : null
}

// ---------- answers ----------

/** Somebody asked, he answers, and they have the last word. `asker`: a viewer; a guest stands there himself. */
interface Exchange {
  asker: { from: string; hue: number; asked: string; back: string } | null
  says: string
  misheard: boolean
  day: number
  at: number // clock sec he began
  heard: boolean // the voice has begun it
  done: number | null // clock sec of his last word
}
let exchange: Exchange | null = null

/** With a microphone on nobody reads his lines: their words come at a normal voice's pace. */
const PACE = 15
/** A voice that has not begun by now will not. */
const BEGINS_SEC = 2
/** The asker's last word comes this long after his, and it all goes this long after it. */
const BACK_SEC = 0.5
const STAYS_SEC = 3.2

function answers(s: GameState, reply: string, misheard: boolean, asker: Exchange['asker'] = null): void {
  const says = fillChannel(reply, channel())
  callout = null
  exchange = { asker, says, misheard, day: s.clock.day, at: s.clock.sec, heard: false, done: null }
  if (s.senses.config.mic === 'off') sample(says)
  changed()
}

/** What stands over his head while he answers somebody; `upto`: the letters he has said. */
export interface ExchangeNow extends Exchange {
  upto: number
  back: boolean // they have answered
}

/** The answer on the air, or null. */
export function exchangeNow(s: GameState): ExchangeNow | null {
  const e = exchange
  if (!e) return null
  const now = s.clock.sec
  const said = speaking()
  const over = e.done !== null && now - e.done > STAYS_SEC
  if (s.clock.phase !== 'live' || s.clock.day !== e.day || over || (said && said.line !== e.says)) return (exchange = null)
  if (said) e.heard = true
  const silent = !e.heard && (s.senses.config.mic !== 'off' || now - e.at > BEGINS_SEC)
  const word = e.says.indexOf(' ', Math.floor((now - e.at) * PACE))
  const upto = said ? said.upto : e.heard || (silent && word < 0) ? e.says.length : silent ? word : 0
  if (!said && upto >= e.says.length) e.done ??= now
  return { ...e, upto, back: e.done !== null && now - e.done >= BACK_SEC }
}

// Whoever sent it (the T key, a click, a script), the line follows the sim's event.
onEvents((ev, s) => {
  if (ev.type === 'stream/calledOut' && ev.to === undefined) {
    noteCallout(s, ev.game, ev.until)
    if (s.senses.config.mic === 'off') sample(callout!.text)
  }
  if (ev.type === 'chat/askClosed' && ev.reply) {
    const { from, hue, text } = ev.ask
    answers(s, ev.reply.say, ev.reply.how === 'misheard', { from, hue, asked: text, back: ev.reply.back })
  }
  if (ev.type === 'guests/answered' && ev.reply) answers(s, ev.reply.say, ev.reply.quote !== null)
  if (ev.type === 'clock/end') cutTyped(0)
  if (ev.type === 'chat/rainbowLeft' && prefilled?.to === ev.name) {
    lapsed = { name: ev.name, day: s.clock.day, sec: s.clock.sec }
    prefilled = null
    changed()
  }
})

/** The line offered and the line typed, re-rendered when either changes. */
export function useSayLine(s: GameState): { offer: SayLine | null; typed: string } {
  useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    () => ver,
    () => ver,
  )
  return { offer: sayLine(s), typed }
}

/** The same words, whatever their capitals and punctuation. */
const same = (a: string, b: string): boolean => {
  const words = (t: string): string => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  return words(a) === words(b)
}

/**
 * What a key does in the Say box: whatever it types goes in the line, but for = and -, which are the face's; Enter says
 * the line. Null when the key is not the Say box's. An empty list: the key was the box's and sends nothing.
 */
export function sayKey(key: string, s: GameState): Action[] | null {
  if (lapsed) {
    lapsed = null
    changed()
  }
  prefilled = shoutUp(s)
  if (key === 'Enter') {
    const text = typed.trim()
    if (text === '') return []
    const offer = sayLine(s)
    sent = { text, day: s.clock.day, sec: s.clock.sec }
    typed = ''
    changed()
    sayTyped(text)
    const to = offer && same(text, offer.text) ? offer.to : undefined
    const enter: Action = to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to }
    const reads: Action[] = nextRead(s) && offer && same(text, offer.text) && offer.text === sloganUp(s)?.text ? [{ type: 'inbox/adRead' }] : []
    return [...reads, { type: 'stream/say', keys: text.length }, enter]
  }
  if ([...key].length !== 1 || key === '=' || key === '-') return null
  if (typed.length < MOST_CHARS && !(key === ' ' && typed === '')) {
    typed += key
    changed()
  }
  return []
}
