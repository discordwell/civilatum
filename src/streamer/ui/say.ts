// The Say box: the line at the bottom of chat, and the mouth for a player with no microphone. (user, 2026-12-22) "you
// can type and it'll read your 'responses' live to you": the words are the player's own, really typed, and Enter has
// them said out loud (ui/senses/typed.ts). While they are being typed they are the screen's, kept here; said, the
// line keeps the air alive for its characters / 8 seconds (stream.md section 8) and the game hears each word. The box
// offers a line where there is one worth saying: a shout-out's greeting, the reply to a guest's open line, the slogan
// of the ad read being talked, the bug on screen in a playtest. Typed as offered, it is addressed where it belongs.
// While a game has the keys the same line opens over his face (line.ts), with a call-out ready in it: the sim says when it goes
// on the air (senses handsOnGame), and it is kept here, for the Say row and the face to show. And an answer picked for a viewer or a guest is said
// here too, by the same voice: who asked what, his words as they come, and what they say to that (exchangeNow).
import { useSyncExternalStore } from 'react'
import { CALLOUT_ENDED, CALLOUT_LINES, SHOUTOUT_SAY } from '../content/chat'
import { MAIL_BY_ID } from '../content/mail'
import { fillChannel } from '../identity/channel'
import { channel } from '../identity/record'
import { canSay } from '../sim/systems/chat/needs'
import { endingNow } from '../sim/systems/deadwatch'
import { shownOn } from '../sim/systems/desk'
import type { PaneId } from '../sim/systems/desk/types'
import { keyedReply, openLine } from '../sim/systems/guests'
import { askedNow, readyOf } from '../sim/systems/happening'
import { readToSay } from '../sim/systems/inbox'
import { SENSES } from '../sim/systems/senses'
import type { HandsGame } from '../sim/systems/senses/types'
import type { Action, GameState } from '../sim/types'
import { hush, sample, sayTyped, speaking } from './senses/typed'
import { act, onEvents } from './store'
import { birdHeard } from './stuff/bird'
import { fillHeard, noteLine } from './windows/chat/heard'

/** The longest line the box takes: about ten seconds of talking. */
const MOST_CHARS = 140

export interface SayLine {
  text: string
  to?: string // the rainbow name a shout-out is addressed to: the sim matches it as a name typed
  from?: PaneId // the game that lent its keys for a shout-out, and has them back as soon as it is said
}

let typed = '' // what the player has typed and not said yet
/** The page's clock when the last question closed, and for how long after it a number was still meant for that. */
let closedAt = -Infinity
const LATE_MS = 3000
let shouts = Math.floor(Math.random() * SHOUTOUT_SAY.length) // each shout-out takes the next greeting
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
 * The sponsor's line he can say now (the sim's readToSay): said, it is the read. Read from the sim each time, as a guest's reply
 * is: verify-hands-w3h-r2 found that after a typed pass that did not finish the read, the box offered an ordinary line.
 */
function sloganUp(s: GameState): SayLine | null {
  const read = readToSay(s)
  const slogan = read && MAIL_BY_ID[read.def]?.slogan
  return slogan ? { text: slogan.slice(0, SENSES.sayMaxChars) } : null
}

/** What stands ready to be said to what the day has of its own: any other words answer it too. */
export function happeningLine(s: GameState): SayLine | null {
  const ask = askedNow(s)
  return ask ? { text: fillHeard(ask.choices[readyOf(ask)]!.say), to: `happening:${ask.id}` } : null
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
export const sayLine = (s: GameState): SayLine | null => shoutUp(s) ?? guestReply(s) ?? happeningLine(s) ?? sloganUp(s) ?? bugLine

/** What the player has typed and not said. */
export const typedText = (): string => typed

/** The name that waited when he began to type. */
let meant: number | null = null
/** Nobody else is who he answers now. */
const alone = (s: GameState): boolean => !s.chat.ask && !openLine(s) && !askedNow(s)
/**
 * Whoever waits for a shout-out gets what he types, whatever it is, with their name before it. The lesson has any key write a ready line, so five newcomers
 * mashed keys at the next name, or wrote to it, and it was said to nobody (2026-12-29).
 */
export function typesTo(s: GameState): string | null {
  const r = s.chat.rainbow
  return r && typed !== '' && r.id === meant ? r.name : null
}

/** Take the typed line back to its first `to` characters. */
export function cutTyped(to: number): void {
  typed = typed.slice(0, to)
  changed()
}

/** A shout-out's line for a rainbow name, in turn: "yo quietwaffle, welcome in brother". */
export function shoutLine(name: string): string {
  return SHOUTOUT_SAY[shouts++ % SHOUTOUT_SAY.length]!.replaceAll('{name}', name)
}

/** Chat's shout-out has the box offer its line. A second press on it is from chat, and the keys are still that game's. */
export function prefillSay(text: string, to: string, from = prefilled?.to === to ? prefilled.from : undefined): void {
  prefilled = { text: text.slice(0, SENSES.sayMaxChars), to, from }
  changed()
}

/** The game's keys again, if it is still on the stream (user of 2026-12-29: X X for the machine became "xx" in the Say box). */
const keysBack = (s: GameState, from: PaneId | undefined): Action[] =>
  from && s.desk.focus === 'chat' && shownOn(s.desk).includes(from) ? [{ type: 'desk/focus', pane: from }] : []

/** Day 1's lesson puts a line in the box, in place of whatever was begun there. */
export function offerName(text: string, to: string): void {
  typed = ''
  prefillSay(text, to)
}

/** A shout-out's line stands in the box, and nothing else has been begun there: it writes itself. */
export function offered(s: GameState): SayLine | null {
  const line = shoutUp(s)
  return line?.text.toLowerCase().startsWith(typed.toLowerCase()) ? line : null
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
/** What he calls out over a game: how a match went, while its last scene plays. */
export const calloutsNow = (s: GameState, game: HandsGame): readonly string[] => {
  const end = game === 'deadwatch' ? endingNow(s) : null
  return end ? CALLOUT_ENDED[end] : CALLOUT_LINES[game].filter((x) => canSay(s, x))
}
/** The next of these to be called out. */
export const nextCallout = (pool: readonly string[]): string => pool[calls % pool.length]!

let callout: { text: string; day: number; until: number } | null = null

/** A call-out went on the air: the next line about the game the hands are on, until its air runs out. */
export function noteCallout(s: GameState, game: HandsGame, until: number): void {
  callout = { text: nextCallout(calloutsNow(s, game)), day: s.clock.day, until }
  calls++
  birdHeard(callout.text)
  exchange = null
  if (s.senses.config.mic === 'off') sample(callout.text)
  changed()
}

/** He breaks off what he is saying: the line has been `begun` instead. */
export function breakOff(begun: string): void {
  hush()
  callout = null
  typed = begun
  changed()
}

/** The call-out on the air now, or null. */
export function calloutLine(s: GameState): string | null {
  const c = callout
  return c && s.clock.phase === 'live' && s.clock.day === c.day && s.clock.sec < c.until ? c.text : null
}

// ---------- answers ----------

/**
 * Somebody asked, he answers, and they have the last word. `asker`: a viewer; a guest stands there himself. Or, `ad`, he says a
 * sponsor's line, and nobody asked.
 */
interface Exchange {
  asker: { from: string; hue: number; asked: string; back: string } | null
  ad: boolean
  says: string
  misheard: boolean
  day: number
  at: number // clock sec he began
  done: number | null // clock sec of his last word
}
let exchange: Exchange | null = null

/** The asker's last word comes this long after his, and it all goes this long after it. */
const BACK_SEC = 0.5
const STAYS_SEC = 3.2

/** Picked and not spoken, it is said by the voice he chose, a microphone on or not. */
function answers(s: GameState, reply: string, misheard: boolean, asker: Exchange['asker'] = null, ad = false): void {
  const says = fillChannel(reply, channel())
  callout = null
  exchange = { asker, ad, says, misheard, day: s.clock.day, at: s.clock.sec, done: null }
  birdHeard(says)
  sample(says)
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
  if (!said) e.done ??= now
  return { ...e, upto: said ? said.upto : e.says.length, back: e.done !== null && now - e.done >= BACK_SEC }
}

// Whoever sent it (the T key, a click, a script), the line follows the sim's event.
onEvents((ev, s) => {
  if (ev.type === 'stream/calledOut' && ev.to === undefined) noteCallout(s, ev.game, ev.until)
  if (ev.type === 'inbox/adSaid') answers(s, MAIL_BY_ID[ev.def]!.slogan!, false, null, true)
  if (ev.type === 'shop/reads') answers(s, ev.text, false)
  if (ev.type === 'chat/askClosed' || ev.type === 'guests/answered') closedAt = performance.now()
  if (ev.type === 'chat/askClosed' && ev.reply) {
    const { from, hue, text } = ev.ask
    answers(s, ev.reply.say, ev.reply.how === 'misheard', { from, hue, asked: text, back: ev.reply.back })
  }
  if (ev.type === 'happening/answered' && ev.say) answers(s, fillHeard(ev.say), false)
  if (ev.type === 'guests/answered' && ev.reply) answers(s, ev.reply.say, ev.reply.quote !== null)
  if (ev.type === 'clock/end') cutTyped(0)
  // The name was greeted, some other way perhaps, or has left: the offer is for nobody.
  if ((ev.type === 'chat/shoutout' || ev.type === 'chat/rainbowLeft') && prefilled?.to === ev.name) {
    if (ev.type === 'chat/rainbowLeft') lapsed = { name: ev.name, day: s.clock.day, sec: s.clock.sec }
    const back = typed === '' ? keysBack(s, prefilled.from) : []
    prefilled = null
    changed()
    if (back.length > 0) queueMicrotask(() => back.forEach(act))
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
    const offer = sayLine(s)
    // With nothing typed Enter says the line that stands there, as T does in a game: to those who have come, or a sponsor's.
    if (text === '' && offer?.to?.startsWith('happening:')) return sayReadyMade(offer.text, offer.to)
    if (text === '') return offer && offer.text === sloganUp(s)?.text ? [{ type: 'inbox/adRead', aloud: true }] : []
    const name = offer && same(text, offer.text) ? null : typesTo(s)
    const says = name && !text.toLowerCase().includes(name.toLowerCase()) ? `${name}! ${text}` : text
    sent = { text, day: s.clock.day, sec: s.clock.sec }
    typed = ''
    changed()
    sayTyped(says)
    if (!offer || !same(text, offer.text)) noteLine(text)
    const to = name ?? (offer && same(text, offer.text) ? offer.to : undefined)
    const enter: Action = to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to }
    const back = keysBack(s, prefilled?.from)
    const reads: Action[] = offer && same(text, offer.text) && offer.text === sloganUp(s)?.text ? [{ type: 'inbox/adRead' }] : []
    return [...reads, { type: 'stream/say', keys: says.length }, enter, ...back]
  }
  if ([...key].length !== 1 || key === '=' || key === '-') return null
  // The number of an answer to somebody who has just gone is no sentence.
  if (typed === '' && /[1-3]/.test(key) && performance.now() - closedAt < LATE_MS) return []
  if (typed.length < MOST_CHARS && !(key === ' ' && typed === '')) {
    if (typed === '') meant = shoutUp(s) || alone(s) ? (s.chat.rainbow?.id ?? null) : null
    typed += key
    changed()
  }
  return typing()
}

/** Tells the game that a key went into the line, and whether there are words in it now. */
export const typing = (): Action[] => [{ type: 'stream/typing', words: typed !== '' }]

/** Say a line that stood ready, as if he had typed it: to the viewer of that name, or to everybody. */
export function sayReadyMade(text: string, to?: string): Action[] {
  if (to === undefined) calls++
  sayTyped(text)
  return [{ type: 'stream/say', keys: text.length }, to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to }]
}
