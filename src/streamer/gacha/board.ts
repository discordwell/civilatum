// The board and each ball's fall, in board units: x in peg gaps from the middle, y in rows from the first row of pegs.
// Pure. The engine uses it to promise which bin a ball lands in; the view uses it to draw that same fall at any size.
import { floats } from './dice'
import type { GachaDrop, Side, Slot } from './types'

export const ROWS = 8
/** Seconds from the chute to the bin. The parent pays out at release + FALL_SEC, so the money lands with the ball. */
export const FALL_SEC = 1.6

/** Where a ball leaves the chute, above the first peg. Peg row r (0..7) sits at y = r + 1. */
export const Y_CHUTE = -0.25
/** The tops of the walls between bins. */
export const Y_RIM = 8.8
/** Where a ball comes to rest in its bin. */
export const Y_FLOOR = 9.6
/** Half the Jackpot bin's width: narrow, so a ball has to come straight down the middle. */
export const JACKPOT_HALF = 0.34

export interface Bin {
  slot: Slot
  left: number
  right: number
}

// Five slots drawn as nine bins, mirrored. Common sits beside the Jackpot, so a near miss can graze the Jackpot's rim
// and fall into Common; the rarer the slot, the farther out, as on a real board.
const LAYOUT: Slot[] = ['legendary', 'epic', 'rare', 'common', 'jackpot', 'common', 'rare', 'epic', 'legendary']
const MIDDLE = (LAYOUT.length - 1) / 2

/** Left to right. Each bin is one gap wide, except that the Jackpot's walls stand in from ±0.5 to ±JACKPOT_HALF. */
export const BINS: readonly Bin[] = LAYOUT.map((slot, i) => {
  const wall = (x: number) => (Math.abs(x) === 0.5 ? Math.sign(x) * JACKPOT_HALF : x)
  return { slot, left: wall(i - MIDDLE - 0.5), right: wall(i - MIDDLE + 0.5) }
})

/** The bin under x. */
export function binAt(x: number): number {
  const i = BINS.findIndex((b) => x < b.right)
  return i === -1 ? BINS.length - 1 : i
}

/** Row r's pegs, left to right. The two outer ones are rails that no ball touches. */
export function pegRow(r: number): number[] {
  return Array.from({ length: r + 3 }, (_, k) => k - r / 2 - 1)
}

/** What the ball touches at a key: it leaves the chute, strikes a peg, glances off the Jackpot's rim, or lands. */
export type Contact = 'chute' | 'peg' | 'rim' | 'floor'

export interface PathKey {
  /** Seconds after release. */
  t: number
  x: number
  y: number
  at: Contact
  /** The peg row for a peg strike, else -1. */
  row: number
}

export interface BallPath {
  /** The bin it ends in, an index into BINS. */
  bin: number
  /** From the chute (t 0) to the floor (t FALL_SEC). */
  keys: PathKey[]
}

/** How high the ball hops after each kind of contact, in rows. A heavy ball barely bounces; the rim kicks it up. */
const LIFT: Record<Contact, number> = { chute: 0, peg: 0.2, rim: 0.5, floor: 0 }

const BIN_FOR: Record<Slot, readonly [number, number]> = {
  legendary: [0, 8],
  epic: [1, 7],
  rare: [2, 6],
  common: [3, 5],
  jackpot: [4, 4],
}

/** The fall the engine promised for this drop: the same bounces into the same bin every time. */
export function ballPath({ pathId, slot, nearMiss }: Pick<GachaDrop, 'pathId' | 'slot' | 'nearMiss'>): BallPath {
  const r = floats(pathId)
  const [left, right] = BIN_FOR[slot]
  // A near miss heads for the Jackpot's gap and glances off its rim.
  const gap = nearMiss ? MIDDLE : r() < 0.5 ? left : right
  // On a fair board every route into a gap is equally likely, so shuffling the right number of rightward bounces
  // draws the route a real board would take into this gap.
  const rights = Array.from({ length: ROWS }, (_, i) => i < gap)
  for (let i = rights.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[rights[i], rights[j]] = [rights[j]!, rights[i]!]
  }

  const keys: PathKey[] = [{ t: 0, x: 0, y: Y_CHUTE, at: 'chute', row: -1 }]
  const legs: number[] = [0.26] // seconds for each leg before scaling to FALL_SEC
  let x = 0
  for (let row = 0; row < ROWS; row++) {
    keys.push({ t: 0, x, y: row + 1, at: 'peg', row })
    if (row > 0) legs.push(0.15 * (0.85 + 0.3 * r()))
    x += rights[row] ? 0.5 : -0.5
  }
  let bin = gap
  if (nearMiss) {
    // It comes in from the side of its last peg, so that is the rim it clips and the Common it falls into.
    const side = Math.sign(keys[keys.length - 1]!.x)
    keys.push({ t: 0, x: side * JACKPOT_HALF, y: Y_RIM, at: 'rim', row: -1 })
    keys.push({ t: 0, x: side * 0.92, y: Y_FLOOR, at: 'floor', row: -1 })
    legs.push(0.14, 0.32)
    bin = side < 0 ? MIDDLE - 1 : MIDDLE + 1
  } else {
    keys.push({ t: 0, x, y: Y_FLOOR, at: 'floor', row: -1 })
    legs.push(0.26)
  }
  const scale = FALL_SEC / legs.reduce((a, b) => a + b, 0)
  let t = 0
  for (let i = 1; i < keys.length; i++) {
    t += legs[i - 1]! * scale
    keys[i]!.t = i === keys.length - 1 ? FALL_SEC : t
  }
  return { bin, keys }
}

/** The side of the board a ball ends on, 0 for the Jackpot in the middle. */
export const sideOf = (d: Pick<GachaDrop, 'pathId' | 'slot' | 'nearMiss'>): Side | 0 => Math.sign(ballPath(d).bin - MIDDLE) as Side | 0

export interface BallPoint {
  x: number
  y: number
  /** Seconds since the last contact, for the squash. */
  since: number
  /** Index of the last key passed. */
  key: number
}

/** Where the ball is `t` seconds after release: a short hop off each contact, then gravity. */
export function ballAt(path: BallPath, t: number): BallPoint {
  const k = path.keys
  for (let i = 0; i < k.length - 1; i++) {
    const a = k[i]!
    const b = k[i + 1]!
    if (t < b.t) {
      const s = Math.max(0, (t - a.t) / (b.t - a.t))
      const lift = LIFT[a.at]
      // A parabola through both ends that first rises by about `lift` (none for a ball dropped from rest).
      const y = a.y + (b.y - a.y + 4 * lift) * s * s - 4 * lift * s
      return { x: a.x + (b.x - a.x) * s, y, since: Math.max(0, t - a.t), key: i }
    }
  }
  const last = k[k.length - 1]!
  return { x: last.x, y: last.y, since: t - last.t, key: k.length - 1 }
}
