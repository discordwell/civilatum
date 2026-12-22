// Gacha Gamblor's machine: pure and seeded, with no DOM and no timers. A spin decides every ball's slot, payout and
// fall the moment the money is spent, so the simulation charges the bet and knows the result at once; the view only
// replays the fall. Functions change the machine in place, as the simulation's systems change their state.
import { FALL_SEC } from './board'
import { out, step } from './dice'
import type { DropRate, GachaDrop, GachaMachine, GachaSpin, Slot } from './types'

export interface SlotRow {
  chance: number
  /** Multiple of the bet paid back. */
  pays: number
  /** Size of the stream moment it raises (stream.md section 6). */
  moment: number
}

/** stream.md section 10. The board returns 0.76 of what is bet. */
export const SLOT_TABLE: Record<Slot, SlotRow> = {
  common: { chance: 0.7, pays: 0.2, moment: 0 },
  rare: { chance: 0.22, pays: 1, moment: 0 },
  epic: { chance: 0.07, pays: 3, moment: 1 },
  legendary: { chance: 0.009, pays: 10, moment: 3 },
  jackpot: { chance: 0.001, pays: 100, moment: 5 },
}
/** 3% of Commons graze the Jackpot's rim first: a near miss, moment −1. */
export const NEAR_MISS = { share: 0.03, moment: -1 }

/**
 * The odds are dealt from a shuffled deck of this many tickets, so every 1,000 drops hold exactly the table's
 * share of each slot (a gacha's pity). With independent draws, the Jackpot's 100× makes one drop's return swing
 * so far (sd 3.3 of the bet) that a player's whole run could end far from the 0.76 the economy is tuned on.
 */
export const DECK = 1000
/** Fewest seconds between two balls leaving the chute: at most 8 fall at once, 5 a second. */
export const GAP_SEC = 0.2
/** A spin whose last ball would wait longer than this in the chute is refused, and costs nothing. */
export const MAX_WAIT_SEC = 2.4
/** The drop-rate average's time constant: a steady 1 a second falls to 0.37 four seconds after it stops. */
export const RATE_TAU_SEC = 4
/** Under this many drops a second the machine is idle. */
export const IDLE_RATE = 0.1

const ORDER: Slot[] = ['common', 'rare', 'epic', 'legendary', 'jackpot']
const TICKETS = ORDER.map((s) => Math.round(SLOT_TABLE[s].chance * DECK))
const NEAR_MISSES = Math.round(NEAR_MISS.share * TICKETS[0]!)

function roll(m: GachaMachine): number {
  m.dice = step(m.dice)
  return out(m.dice)
}

/** A permutation of 0..1023: four rounds of a Feistel network on two 5-bit halves. */
function feistel(x: number, key: number): number {
  let l = x >>> 5
  let r = x & 31
  for (let round = 1; round <= 4; round++) {
    const f = out(key ^ Math.imul(r + 1, 0x9e3779b1) ^ Math.imul(round, 0x85ebca6b)) & 31
    ;[l, r] = [r, l ^ f]
  }
  return (l << 5) | r
}

/** The deck's i-th ticket: the permutation, walked until it lands inside the deck (cycle walking keeps it 1:1). */
function ticket(i: number, key: number): number {
  let x = feistel(i, key)
  while (x >= DECK) x = feistel(x, key)
  return x
}

function deal(m: GachaMachine): { slot: Slot; nearMiss: boolean } {
  if (m.deck.drawn >= DECK) m.deck = { key: roll(m), drawn: 0 }
  const t = ticket(m.deck.drawn++, m.deck.key)
  let edge = 0
  for (let i = 0; i < ORDER.length; i++) {
    edge += TICKETS[i]!
    if (t < edge) return { slot: ORDER[i]!, nearMiss: i === 0 && t < NEAR_MISSES }
  }
  throw new Error(`the slot table deals ${edge} tickets, not ${DECK}`)
}

export function createMachine(seed: number): GachaMachine {
  const m: GachaMachine = { dice: seed | 0, deck: { key: 0, drawn: 0 }, nextId: 1, lastRelease: null, rate: { v: 0, at: null }, balls: [] }
  m.deck.key = roll(m)
  return m
}

/**
 * Spend `count` bets of `bet` dollars. Each ball's slot, payout and fall are decided here, and it leaves the chute
 * GAP_SEC after the one before. Null when the chute is too full; nothing is decided or owed then. Whether the
 * player has the money is the caller's question, asked first.
 */
export function spin(m: GachaMachine, bet: number, count: number, now: number): GachaSpin | null {
  const first = m.lastRelease === null ? now : Math.max(now, m.lastRelease + GAP_SEC)
  if (first + (count - 1) * GAP_SEC > now + MAX_WAIT_SEC + 1e-9) return null
  const drops: GachaDrop[] = []
  for (let i = 0; i < count; i++) {
    const { slot, nearMiss } = deal(m)
    const releaseAt = first + i * GAP_SEC
    const drop: GachaDrop = {
      id: m.nextId++,
      bet,
      slot,
      payout: Math.round(bet * SLOT_TABLE[slot].pays * 100) / 100,
      nearMiss,
      pathId: roll(m),
      releaseAt,
      landsAt: releaseAt + FALL_SEC,
    }
    drops.push(drop)
    m.balls.push(drop)
    m.lastRelease = releaseAt
  }
  return { cost: bet * count, drops }
}

/** A free ball of a chosen slot, leaving the chute at `at`: for a page that is there to show the win. */
export function rig(m: GachaMachine, slot: Slot, bet: number, at: number): void {
  m.balls.push({ id: m.nextId++, bet, slot, payout: bet * SLOT_TABLE[slot].pays, nearMiss: false, pathId: roll(m), releaseAt: at, landsAt: at + FALL_SEC })
  m.lastRelease = at
}

/** The balls that have landed by `now`, in order, taken off the board. The caller banks their payouts. */
export function land(m: GachaMachine, now: number): GachaDrop[] {
  const landed: GachaDrop[] = []
  while (m.balls.length > 0 && m.balls[0]!.landsAt <= now) {
    const d = m.balls.shift()!
    const decay = m.rate.at === null ? 0 : Math.exp(-(d.releaseAt - m.rate.at) / RATE_TAU_SEC)
    m.rate = { v: m.rate.v * decay + 1 / RATE_TAU_SEC, at: d.releaseAt }
    landed.push(d)
  }
  return landed
}

/** How busy the machine looks at `now`: every release so far, each fading with RATE_TAU_SEC. */
export function dropRate(m: GachaMachine, now: number): DropRate {
  const fade = (at: number) => Math.exp(-(now - at) / RATE_TAU_SEC)
  let perSec = m.rate.at === null ? 0 : m.rate.v * fade(m.rate.at)
  let last = m.rate.at
  for (const b of m.balls) {
    if (b.releaseAt > now) break
    perSec += fade(b.releaseAt) / RATE_TAU_SEC
    last = b.releaseAt
  }
  return { perSec, idle: perSec < IDLE_RATE, sinceLast: last === null ? null : now - last }
}

/** Auto-spin's turn: no ball has left the chute, or is waiting in it, for 1 / rate seconds. */
export function autoDue(m: GachaMachine, rate: number, now: number): boolean {
  return rate > 0 && (m.lastRelease === null || now + 1e-9 >= m.lastRelease + 1 / rate)
}
