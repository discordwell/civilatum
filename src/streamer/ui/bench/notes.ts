// What waits for the player on the bench that the pace and its lever do not say (play3-holes): a terminal held on an
// Allow card (two days on one card built nothing and both benches said "Keep a prompt in every terminal"), a guest whose
// invite lapsed yesterday (the night said only "6 emails went unanswered"), the empty sleeves of a strap just bought
// (the Chest Rig kept the same gauges and forecast with no word that its new sleeves were empty), and a run with
// nothing built (day 30's bench said only "No pace yet: nothing is built."). Pure: the pace panel draws these.
import { BENCH_NOTE_TEXT as T } from '../../content/screens'
import { MAIL_BY_ID } from '../../content/mail'
import { STRAPS, harnessOf, presetHarness } from '../../sim/systems/agents'
import type { Harness } from '../../sim/systems/agents/types'
import { TOTAL_POINTS } from '../../sim/systems/build'
import { CLOCK } from '../../sim/systems/clock'
import type { PaneId } from '../../sim/systems/desk/types'
import { stakeSize } from '../../sim/systems/audience'
import { GACHA, nextBet } from '../../sim/systems/gacha'
import { SLOT_TABLE } from '../../gacha/engine'
import { waiting } from '../../sim/systems/inbox'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { keyCap } from '../KeyCap'
import { termState } from '../windows/terminal/view'
import { measure, setupOf } from './hands'
import { forecast, lastPointIn, workBetween } from './pace'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

/** A note: what it says, and the key that acts on it with what the key does, when there is one. */
export interface BenchNote {
  id: 'allow' | 'missed' | 'sleeves' | 'start' | 'burn'
  text: string
  key: string | null
  then: string
}

export const and = (xs: string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

/** Terminals whose job waits on an Allow card: nothing builds there until it is answered, and nothing answers overnight. */
function allowNote(s: GameState): BenchNote | null {
  const held = s.agents.terminals.filter((t) => termState(s, t) === 'ask')
  if (held.length === 0) return null
  const names = held.map((t) => `claude ${t.id}`)
  const pane: PaneId = `term:${held[0]!.id}`
  return {
    id: 'allow',
    text: fill(held.length === 1 ? T.allowOne : T.allowMany, { names: and(names) }),
    key: keyCap(pane),
    then: T.allowKey,
  }
}

/** The credit a guest's invite brings when accepted, as its mail says (content/mail.ts). */
export function guestCredit(guest: string): number {
  const def = MAIL_BY_ID[`invite-${guest}`]
  const e = def?.choices[0]?.effects.find((x) => x.do === 'guests')
  return e && e.do === 'guests' ? e.credit : 0
}

/**
 * A guest whose invite comes today: the meter filled too late yesterday and the invite goes out at go-live, or it came
 * overnight and waits in the inbox. Null when no guest is coming.
 */
export function guestComing(s: GameState): { guest: string; credit: number; when: 'golive' | 'inbox' } | null {
  const g = s.guests
  if (g.visit) return null
  if (g.invite === 'due') return { guest: g.next, credit: guestCredit(g.next), when: 'golive' }
  const mail = waiting(s).find((m) => MAIL_BY_ID[m.def]?.guest)
  const guest = mail ? MAIL_BY_ID[mail.def]!.guest! : null
  return guest ? { guest, credit: guestCredit(guest), when: 'inbox' } : null
}

/** An invite that lapsed yesterday: the guest was missed, the meter fell, and the next guest writes when it fills. */
function missedNote(s: GameState): BenchNote | null {
  const m = s.inbox.mail.find((x) => x.state === 'lapsed' && x.due.day === s.clock.day - 1 && MAIL_BY_ID[x.def]?.guest)
  if (!m) return null
  const g = s.guests
  return {
    id: 'missed',
    text: fill(T.missed, { guest: MAIL_BY_ID[m.def]!.guest!, meter: fmtInt(g.meter), next: g.next }),
    key: null,
    then: '',
  }
}

/**
 * Sleeves of a bought strap left empty on the harness the terminals run, while a card owned would go in them: the
 * recipe of its spell fills more of them. Only a strap bought in the shop is told: a new run's Lanyard comes full
 * (Builder + Builder), and a Lanyard sleeve emptied on the bench is the player's own choice.
 */
function sleevesNote(s: GameState): BenchNote | null {
  const a = s.agents
  if (a.strap === 'lanyard') return null
  const chip = a.terminals[0]?.chip ?? 1
  const h: Harness | undefined = a.harnesses[chip - 1]
  if (!h || harnessOf(s, chip) !== h) return null
  const empty = h.slots.flatMap((c, i) => (c === null ? [i + 1] : []))
  const recipe = presetHarness(h.spell, a.cards, a.strap)
  const fills = recipe.slots.filter((c) => c !== null).length > h.slots.filter((c) => c !== null).length
  if (empty.length === 0 || !fills) return null
  return {
    id: 'sleeves',
    text: fill(empty.length === 1 ? T.sleevesOne : T.sleevesMany, {
      strap: STRAPS[a.strap].name,
      sleeves: and(empty.map(String)),
      spell: h.spell,
    }),
    key: null,
    then: '',
  }
}

/** Nothing built yet past day 1: what starts the build, with a terminal's key (day 1 has its goal panel instead). */
function startNote(s: GameState): BenchNote | null {
  if (s.build.points > 0 || !s.build.yesterday) return null
  const t = s.agents.terminals[0]
  return t ? { id: 'start', text: T.start, key: keyCap(`term:${t.id}`), then: T.startKey } : null
}

/** What a ball costs on average, past what the machine pays back. */
const LOST = 1 - Object.values(SLOT_TABLE).reduce((a, r) => a + r.chance * r.pays, 0)
/** Balls a busy stream drops: a hand on Space with a ten now and then. */
const BALLS_A_STREAM = 1_000
/** What a day of fix prompts takes once every point is in: up to $7,134 (follower, seeds 6101-6116). */
const FIX_MONEY = 8_000
/** A bet is worth going to when the money lasts this share of a stream at it: two hours of the twelve. */
const BURN_SHARE = 1 / 6

/** The bets over the machine's that the fans have opened and that chat gets something more for (audience stakeSize). */
function biggerBets(s: GameState): number[] {
  const wasted = (bet: number): boolean => stakeSize({ ...s, gacha: { ...s.gacha, bet } }) === 'wasted'
  const open = GACHA.bets.filter((_, i) => i < s.gacha.open || s.audience.fans >= GACHA.betFans[i]!)
  return open.filter((b) => b > s.gacha.bet && !wasted(b))
}

/** What the points still to build cost on this desk; null while the last of them is more than a stream away. */
function lastBill(s: GameState): number | null {
  const left = workBetween(s.build.points, TOTAL_POINTS)
  if (left <= 1e-6) return 0
  const f = forecast(s)
  const end = f && lastPointIn(s, f.perDay)
  return end !== null && end <= 1 ? left * measure(setupOf(s)).costPerPoint : null
}

interface Burn {
  bet: number
  share: number // the share of a busy stream the money lasts at it
  bill: number // what the points still to build cost
}

/** The money left over once the last points and their fixes are paid, at `bet` a ball; null before the last stretch. */
function burnAt(s: GameState, bet: number): Burn | null {
  const bill = s.build.published ? null : lastBill(s)
  if (bill === null) return null
  const share = (s.money.balance - FIX_MONEY - bill) / (bet * LOST * BALLS_A_STREAM)
  return share < BURN_SHARE ? null : { bet, share: Math.min(1, share), bill }
}

/**
 * With the last points a stream away or in, tokens have little left to pay for, and chat goes on paying through the last
 * playtests: the biggest bet over the machine's that the fans have opened and the money lasts a good while at. (user,
 * 2026-12-21) "Gacha is good when you have money and an audience, because spending a lot playing Gacha for a
 * decently-sized audience works as a loop." (build-money-w3t: runs ended with two to four days of income and nothing on
 * the last benches to spend it on.)
 */
export const betToBurn = (s: GameState): Burn | null =>
  biggerBets(s).reduce<Burn | null>((x, bet) => burnAt(s, bet) ?? x, null)

/**
 * What the money is for at the end: the bet to go to, or the machine's own while the money lasts at it; else, with every
 * point in, the next one up, which the money or the fans do not reach yet (verify-money-w3t-r1: $159,524 on day 10 and
 * not a word of what to do with it).
 */
function burnNote(s: GameState): BenchNote | null {
  const have = fmtMoney(s.money.balance)
  const up = betToBurn(s)
  const b = up ?? burnAt(s, s.gacha.bet)
  if (b) {
    const hours = b.share >= 1 ? T.burnStream : fill(T.burnHours, { n: Math.round((b.share * CLOCK.liveSec * CLOCK.minPerSec) / 60) })
    const lead = b.bill > 0 ? fill(T.burnLast, { bill: fmtMoney(b.bill) }) : T.burnBuilt
    const text = `${lead} ${fill(T.burn, { have, hours, bet: fmtMoney(b.bet) })}`
    return { id: 'burn', text, key: keyCap('gacha'), then: up ? T.burnKey : T.burnTens }
  }
  if (s.build.published || s.build.points < TOTAL_POINTS) return null
  const bigger = biggerBets(s)[0]
  if (bigger !== undefined) {
    const text = fill(T.burnUp, { bet: fmtMoney(bigger), have, n: fmtInt(s.money.balance / (bigger * LOST)) })
    return s.money.balance < bigger ? null : { id: 'burn', text: `${T.burnBuilt} ${text}`, key: keyCap('gacha'), then: T.burnKey }
  }
  const next = nextBet(s)
  if (!next || s.audience.fans >= next.fans) return null
  const v = { bet: fmtMoney(next.bet), fans: fmtInt(next.fans), now: fmtInt(s.audience.fans) }
  return { id: 'burn', text: `${T.burnBuilt} ${fill(T.burnNext, v)}`, key: null, then: '' }
}

/** Every note this bench has, most urgent first. */
export function benchNotes(s: GameState): BenchNote[] {
  return [startNote(s), allowNote(s), sleevesNote(s), missedNote(s), burnNote(s)].filter((n): n is BenchNote => n !== null)
}

/** A note as one line of text: "claude 1 waits on an Allow card ... ⌥4 goes there, then 1 or 2." */
export const noteLine = (n: BenchNote): string => [n.text, n.key, n.then].filter(Boolean).join(' ')
