// "Yes, and don't ask again": this Claude asks nothing any more until midnight, and now and then allows himself
// something (content/allowed.ts). His card says what; some of it one sees on the desk. Everything is picked on the
// terminals' own dice.
import { PIVOT } from '../../../builds'
import { ALLOWED, ALLOWED_BY_ID, GUY_CHAT, HELLO, KEPT_GOING, KEPT_GOING_CHAT, PROMOTED, TRUSTED_REPLIES } from '../../../content/allowed'
import type { Allowed, Beat, Does } from '../../../content/allowed'
import { chance, pick, randRange } from '../../rng'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { donateAs, subscribeAs } from '../chat'
import { echo, notice, say as chatSays, wave } from '../chat/feed'
import { chatter } from '../chat/names'
import { stageOf } from '../chat/stage'
import { onAir, rowOf } from '../desk'
import { letterFrom, putAway } from '../inbox'
import { canAfford, charge, earn } from '../money'
import { handsFull, handsOnGame } from '../senses'
import { AGENTS } from './tuning'
import type { Terminal } from './types'
import { print, say, unsaid } from './words'

const T = AGENTS

// ---------- the third button ----------

/** The next permission prompt has it. */
export const mayTrust = (s: GameState): boolean => s.clock.day >= T.trustFromDay || s.agents.yes >= T.trustAfterYes

/** Pressed: he is told once. */
export function trust(s: GameState, t: Terminal): void {
  t.trust = { at: s.clock.sec, next: randRange(s.agents.dice, T.ownFirstSec[0], T.ownFirstSec[1]) }
  t.trustedOn = s.clock.day
  print(t, say(s, TRUSTED_REPLIES), 'reply')
}

/** "Same again today", to his letter: all who had it yesterday. */
export function trustAgain(s: GameState): void {
  for (const t of s.agents.terminals) if (!t.trust && t.trustedOn === s.clock.day - 1) trust(s, t)
}

/** Midnight takes all of it back, but not what he has done to the game. */
export function trustOver(s: GameState): void {
  const a = s.agents
  a.title = null
  a.tape = null
  a.acting = []
  for (const t of a.terminals) {
    t.trust = null
    t.slip = null
  }
}

// ---------- what he may do now ----------

const usedUp = (s: GameState, id: string): boolean => s.agents.own.some((o) => o.id === id)
const doesOf = (id: string): Does | undefined => ALLOWED_BY_ID[id]?.does

/** Chat has room for a scene: no big moment has it, nobody is on the phone, and the last one is over. */
const chatFree = (s: GameState): boolean => !stageOf(s) && !s.lights.on && !s.guests.visit && s.agents.acting.length === 0

/** Somebody gave money just now, and it still stands in chat. */
const lastDonation = (s: GameState) =>
  [...s.chat.log].reverse().find((l) => l.kind === 'alert' && l.alert === 'donation' && l.from !== 'claude' && s.clock.sec - l.at < 45)

/** It would be seen now, and be true. */
function can(s: GameState, d: Does): boolean {
  switch (d.do) {
    case 'title':
      return chatFree(s) && !lately(s, 'title', 120)
    case 'chat':
      return chatFree(s) && (d.needs === 'donation' ? lastDonation(s) !== undefined : d.needs === 'faster' ? s.chat.faster >= 20 : true)
    case 'money':
      return (d.amount > 0 && !d.as) || (canAfford(s, 10 * Math.abs(d.amount), 'claude') && (!d.as || chatFree(s)))
    case 'letter':
      return chatFree(s) && (d.mail === null || letterFrom(s, d.mail) !== null)
    case 'guy':
      return s.build.tier > 0 && !s.build.playtest && !s.agents.own.some((o) => o.day === s.clock.day && doesOf(o.id)?.do === 'guy')
    case 'tape': {
      if (s.agents.tape) return false
      switch (d.on) {
        case 'interest':
        case 'viewers':
        case 'money':
          return true
        case 'spin':
          return s.audience.share.gacha > 0
        default:
          return rowOf(s.desk).includes(d.on)
      }
    }
  }
}

/** One of these came within the last `sec` of today. */
const lately = (s: GameState, kind: Does['do'] | null, sec: number): boolean =>
  s.agents.own.some((o) => {
    const d = doesOf(o.id)
    return d && (!kind || d.do === kind) && o.day === s.clock.day && s.clock.sec - o.sec < sec
  })

/** Of the kinds one sees, the one that has come least, and of those the one that came longest ago. */
function seenNext(s: GameState): Allowed | null {
  // More of him come one after the other.
  const guy = ALLOWED.find((x) => x.does?.do === 'guy' && !usedUp(s, x.id))
  const rows = ALLOWED.filter((x) => x.does && x.id !== HELLO && !usedUp(s, x.id) && (x.does.do !== 'guy' || x === guy) && can(s, x.does))
  if (rows.length === 0) return null
  const came = s.agents.own.map((o) => doesOf(o.id)?.do)
  const rank = (d: Does): number => came.filter((k) => k === d.do).length * 1000 + came.lastIndexOf(d.do)
  const least = Math.min(...rows.map((x) => rank(x.does!)))
  return pick(s.agents.dice, rows.filter((x) => rank(x.does!) === least))
}

/** Something about his work: about what he is on, half the time, while there is something. */
function saidNext(s: GameState, t: Terminal): Allowed | null {
  const game = s.build.tier >= PIVOT ? 'mouse' : s.build.tier > 0 ? 'cars' : null
  const rows = ALLOWED.filter(
    (x) => !x.does && !usedUp(s, x.id) && (!x.game || x.game === game) && (!x.feature || x.feature === t.job?.feature),
  )
  const own = rows.filter((x) => x.game || x.feature)
  const from = own.length > 0 && chance(s.agents.dice, 0.4) ? own : rows
  return from.length > 0 ? pick(s.agents.dice, from) : null
}

/** What he allows himself next, or null when he is out of ideas. In a run chat meets him first, and then his hat is explained. */
function next(s: GameState, t: Terminal): Allowed | null {
  const first = ALLOWED_BY_ID[HELLO]!
  if (!usedUp(s, HELLO) && can(s, first.does!)) return first
  if (!usedUp(s, PROMOTED)) return ALLOWED_BY_ID[PROMOTED]!
  const seen = !lately(s, null, T.ownSeenGapSec) && chance(s.agents.dice, T.ownSeen) ? seenNext(s) : null
  return seen ?? saidNext(s, t) ?? seenNext(s)
}

// ---------- and he does it ----------

/** His card says it, and so does the log. */
export function slip(s: GameState, t: Terminal, text: string, sum = 0): void {
  t.slip = { text, at: s.clock.sec, ...(sum !== 0 && { sum }) }
  print(t, text, 'own')
}

/** He begins the next thing by himself (jobs.ts goOn), and says so, about what your hands are at if he can: each line once a run. */
export function goesOn(s: GameState, t: Terminal): void {
  const left = (lines: readonly string[]): readonly string[] => lines.filter((x) => unsaid(s, x))
  const game = handsOnGame(s)
  const [first] = KEPT_GOING.any
  const any = left(KEPT_GOING.any)
  const about = game && any[0] !== first ? left(KEPT_GOING[game]) : []
  const from = about.length > 0 && (any.length === 0 || chance(s.agents.dice, 0.5)) ? about : any[0] === first ? [first!] : any
  if (from.length > 0) slip(s, t, say(s, from))
  // What he allows himself comes after that has been read.
  t.trust!.next = Math.max(t.trust!.next, T.ownGapSec)
  if ((onAir(s.desk).panes[`term:${t.id}`] ?? 0) > 0) echo(s, KEPT_GOING_CHAT, 1, { delay: [2, 6], rest: Infinity })
}

/** A scene in chat: what a crowd was shouting stops (chat/feed.ts sceneInChat has the rest). */
function act(s: GameState, beats: readonly Beat[], who = { a: chatter(s), b: chatter(s) }): void {
  s.chat.waves = []
  for (const beat of beats) s.agents.acting.push({ at: s.clock.sec + beat.at, beat, who })
}

function perform(s: GameState, d: Does): void {
  const a = s.agents
  switch (d.do) {
    case 'title':
      a.title = { text: d.title, at: s.clock.sec }
      echo(s, d.chat, d.chat.length, { delay: [4, 9] })
      return
    case 'tape':
      a.tape = { on: d.on, text: d.text, until: s.clock.sec + T.tapeSec }
      if (d.chat) echo(s, d.chat, d.chat.length, { delay: [2, 7] })
      return
    case 'chat': {
      const gave = d.needs === 'donation' ? lastDonation(s) : undefined
      act(s, d.beats, { a: gave?.kind === 'alert' ? gave.from : chatter(s), b: chatter(s) })
      if (d.needs === 'slow') s.chat.slow = { from: s.clock.sec + 1.6, until: s.clock.sec + 1.6 + T.slowSec }
      return
    }
    case 'money':
      if (d.as === 'donation') {
        charge(s, d.amount, 'claude')
        donateAs(s, 'claude', d.amount, 'Keep it up. This is your own money.')
      } else if (d.as === 'sub') {
        charge(s, -d.amount, 'claude')
        subscribeAs(s, 'claude')
      } else if (d.amount > 0) earn(s, d.amount, 'payouts')
      else charge(s, -d.amount, 'claude')
      if (d.beats) act(s, d.beats)
      return
    case 'letter':
      if (d.mail !== null) putAway(s, d.mail)
      act(s, d.beats)
      return
    case 'guy':
      a.guys++
      return
  }
}

/** He allows himself the next thing. False while there is nothing he could do now. */
function allowHimself(s: GameState, t: Terminal): boolean {
  const x = next(s, t)
  if (!x) return false
  s.agents.own.push({ id: x.id, day: s.clock.day, sec: s.clock.sec })
  slip(s, t, x.says, x.does?.do === 'money' && x.does.as !== 'donation' ? x.does.amount : 0)
  if (x.does) perform(s, x.does)
  emit(s, { type: 'agents/own', term: t.id, id: x.id })
  return true
}

/** A Claude who need not ask has worked `dt` seconds. */
export function tickOwn(s: GameState, t: Terminal, dt: number): void {
  const mine = t.trust
  if (!mine || (mine.next -= dt) > 0) return
  // Nothing of it needs his hands, but he should see it, and chat has one thing to talk about.
  if (s.happening.on) return
  if ((handsFull(s) || s.lights.on) && mine.next > -T.ownWaitSec) return
  const last = s.agents.own.at(-1)
  if (last?.day === s.clock.day && s.clock.sec - last.sec < T.ownGapSec) return
  mine.next = allowHimself(s, t) ? randRange(s.agents.dice, T.ownEverySec[0], T.ownEverySec[1]) : T.ownAgainSec
}

/** He stands in the game that has just been started: viewers have something to say about that. */
export function metInGame(s: GameState): void {
  if (s.agents.guys > 0 && s.audience.share.roblox > 0) echo(s, GUY_CHAT[s.agents.guys > 1 ? 'more' : 'one'], 2, { delay: [2.5, 7], rest: 'day' })
}

/** His scene in chat goes on. A light and a big moment have chat to themselves: they wait until it is over. */
export function tickActing(s: GameState, dt: number): void {
  const a = s.agents
  if (a.tape && s.clock.sec >= a.tape.until) a.tape = null
  if (a.acting.length === 0) return
  if (s.lights.on || stageOf(s)) for (const c of a.acting) c.at += dt
  const due = a.acting.filter((c) => c.at <= s.clock.sec)
  a.acting = a.acting.filter((c) => c.at > s.clock.sec)
  for (const { beat, who } of due) {
    const gave = lastDonation(s)
    const amount = gave?.kind === 'alert' ? gave.amount : 0
    const vars: Record<string, string> = {
      a: who.a,
      b: who.b,
      n: s.chat.faster.toLocaleString('en-US'),
      amount: amount.toLocaleString('en-US'),
      sec: (amount / T.costPerSec).toFixed(1),
    }
    const text = beat.text.replace(/\{(a|b|n|amount|sec)\}/g, (_, k: string) => vars[k]!)
    if (beat.who === 'channel') notice(s, text)
    else if (beat.who === 'crowd') wave(s, { tokens: text.split('|'), repeat: [1, 1] }, 0.8)
    else if (beat.who === 'claude') chatSays(s, text, 'claude', 'claude')
    else if (typeof beat.who === 'object') chatSays(s, text, beat.who.name, 'letter')
    else chatSays(s, text, beat.who === 'any' ? chatter(s) : who[beat.who], 'scene')
  }
}
