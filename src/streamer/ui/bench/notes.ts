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
import type { PaneId } from '../../sim/systems/desk/types'
import { betsOpen } from '../../sim/systems/gacha'
import { SLOT_TABLE } from '../../gacha/engine'
import { waiting } from '../../sim/systems/inbox'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { keyCap } from '../KeyCap'
import { termState } from '../windows/terminal/view'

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

/**
 * With every point in, tokens have nothing left to build, and chat goes on paying through the last playtests: the
 * biggest bet the fans have opened that the money loses at a busy stream's pace, when it is bigger than the machine's.
 * (user, 2026-12-21) "Gacha is good when you have money and an audience, because spending a lot playing Gacha for a
 * decently-sized audience works as a loop." (build-money-w3t: runs ended with two to four days of income and nothing on
 * the last benches to spend it on.)
 */
export function betToBurn(s: GameState): number | null {
  if (s.build.points < TOTAL_POINTS || s.build.published) return null
  const fits = betsOpen(s).filter((b) => b > s.gacha.bet && b * LOST * BALLS_A_STREAM <= s.money.balance)
  return fits.at(-1) ?? null
}

function burnNote(s: GameState): BenchNote | null {
  const bet = betToBurn(s)
  return bet === null ? null : { id: 'burn', text: fill(T.burn, { bet: fmtMoney(bet) }), key: keyCap('gacha'), then: T.burnKey }
}

/** Every note this bench has, most urgent first. */
export function benchNotes(s: GameState): BenchNote[] {
  return [startNote(s), allowNote(s), sleevesNote(s), missedNote(s), burnNote(s)].filter((n): n is BenchNote => n !== null)
}

/** A note as one line of text: "claude 1 waits on an Allow card ... ⌥4 goes there, then 1 or 2." */
export const noteLine = (n: BenchNote): string => [n.text, n.key, n.then].filter(Boolean).join(' ')
