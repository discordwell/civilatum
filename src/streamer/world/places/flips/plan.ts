import { clamp } from '../../../roll/math'
import type { V3 } from '../../types'

// Where everything in the stunt park is, in the metres of the map: for whoever builds it, draws it or plays on it.

/** The height of the floor. */
export const F = 8
/** The floor: a rectangle with round corners, seen from its middle. */
export const LOT = { x: 194, z: -152, half: [60, 54], round: 30 } as const
/** The quarter pipe round it, and the one gap in it: where, how wide, and which way one comes in. */
export const RIM = { r: 7, high: 3.6 }
/** How far out its lip is. */
export const LIP = Math.sqrt(RIM.r ** 2 - (RIM.r - RIM.high) ** 2)
/** `more`: so many metres wider on the side from which one comes along the ring road: there the end of the rim stood in the way of whoever turned to the gate as soon as he saw it (2026-12-31). */
export const GATE = { x: 140.4, z: -109.4, wide: 12, more: 7.5, yaw: 0.67 }
export const DECK = { x0: 134, x1: 142, z0: -194.5, z1: -146, high: 9 }
/** Up to the deck, from the gate along the rim. */
export const UP = { x0: 135.6, x1: 140.8, z0: -116, z1: -146 }
/** Down from it: the middle of each slide, and where they end. */
export const DOWN = { x0: 142, x1: 158, half: 4, line: -150, loop: -190.5 }
export const RAMP = { x0: 158, x1: 170, z: -150, half: 4, high: 4.5, lip: 38 }
export const CANVAS = { x: 195, z: -150, half: [13, 6], high: 1.2, edge: 0.8 } as const
export const LOOP = { x: 196, z0: -190.5, z1: -185.5, r: 7, wide: 4.5 }
/** Along x. Its sides are a part of a circle: 62 degrees at the lip, which is the steepest anybody can roll on. */
export const PIPE = { x0: 176, x1: 224, z: -118, flat: 2, r: 9.5, steep: 62, deck: 2.5 }
export const PIPE_LIP = PIPE.flat + PIPE.r * Math.sin((PIPE.steep * Math.PI) / 180)
export const PIPE_HIGH = PIPE.r * (1 - Math.cos((PIPE.steep * Math.PI) / 180))
export const CANNON = { x: 214, z: -174, turn: 5 }
export const BOX = { x: 186, z: -174 }
/** Years later somebody has pushed it aside to the canvas: it had stood in the way from the gate to the loop. */
export const BOX_LATER = { x: 177.5, z: -160.5 }
/** Behind the rim, or one would drive into it. */
/** (Its foot so high that its lowest line, the score, looks out over the pins: 2026-12-31.) */
export const BOARD = { x: 262, z: -150, wide: 16, high: 9, foot: 7.2 }
/** The lift keeps to this line. */
export const LANE = { z: -162, x0: 152, x1: 246 }
/** The first pin, and four rows behind it. */
export const PINS = { x: 230, z: -150, row: 4, side: 4.4 }
/** Years later they stand where whoever comes off the last seesaw rolls right into them, and he comes off it holding nothing but W. */
export const PINS_LATER = { ...PINS, z: -141 }
export const SEESAWS = [{ x: 194, long: 12 }, { x: 212, long: 10 }, { x: 228, long: 8 }] as const
export const SEESAW = { z: -136, wide: 2, high: 1.1 }
/** Put up later: a board to the first of them, whose near end an anvil on its far one holds up in the air; and how much wider the pipe's south deck is. */
export const RUNUP = { x0: 179.4, x1: 187.9 }
export const BALCONY = 2.5
/** On the level: nearer to the gate its road is still coming down to the floor. */
export const MACHINE = { x: 160, z: -106.5, yaw: 2.4 }

/** Metres to the edge of the floor: below 0 on it. */
export function edge(x: number, z: number): number {
  const [a, b] = [Math.abs(x - LOT.x) - LOT.half[0] + LOT.round, Math.abs(z - LOT.z) - LOT.half[1] + LOT.round]
  return Math.hypot(Math.max(0, a), Math.max(0, b)) + Math.min(0, Math.max(a, b)) - LOT.round
}

/** How high a slide down from the deck is, `x` metres along it: round at its top, so that the cheese stays on it, and at its foot. */
const SLIDE = (() => {
  const [long, high, a, b] = [DOWN.x1 - DOWN.x0, DECK.high, 8, 8.5]
  // The angle between the two bows, by halving.
  let [lo, hi] = [0.4, 1.2]
  for (let i = 0; i < 40; i++) {
    const t = (lo + hi) / 2
    const flat = (long - (a + b) * Math.sin(t)) / Math.cos(t)
    if ((a + b) * (1 - Math.cos(t)) + flat * Math.sin(t) < high) lo = t
    else hi = t
  }
  return { long, high, a, b, t: lo }
})()
export function slide(x: number): { y: number; m: number } {
  const { long, high, a, b, t } = SLIDE
  const [p, q] = [a * Math.sin(t), long - b * Math.sin(t)]
  if (x < p) return { y: high - a + Math.sqrt(a * a - Math.max(0, x) ** 2), m: -Math.max(0, x) / Math.sqrt(a * a - x * x) }
  if (x > q) {
    const d = Math.max(0, long - x)
    return { y: b - Math.sqrt(b * b - d * d), m: -d / Math.sqrt(b * b - d * d) }
  }
  return { y: high - a * (1 - Math.cos(t)) - (x - p) * Math.tan(t), m: -Math.tan(t) }
}
/** The ramp, `x` metres along it: flat at its foot, 38 degrees at its lip. */
export function kick(x: number): { y: number; m: number } {
  const long = RAMP.x1 - RAMP.x0
  const p = (Math.tan((RAMP.lip * Math.PI) / 180) * long) / RAMP.high
  const u = clamp(x / long)
  return { y: RAMP.high * u ** p, m: ((p * RAMP.high) / long) * u ** (p - 1) }
}

/** Where the ten pins stand. */
export const pins = (x: number = PINS.x, z: number = PINS.z): readonly (readonly [number, number])[] =>
  [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => [x + row * PINS.row, z + (i - row / 2) * PINS.side] as const))

/** The seven letters where they once came down. */
export const LETTERS: readonly (readonly [letter: string, x: number, z: number])[] =
  [['F', 150, -128], ['L', 160, -138], ['I', 240, -106], ['P', 246, -128], ['L', 230, -198], ['O', 170, -176], ['T', 248, -172]]
/** Where the bucket stands: one after another. */
export const BUCKETS: readonly (readonly [number, number])[] = [[176, -168], [236, -134], [160, -128], [240, -178]]

export const over = ([x, z]: readonly [number, number], y = 0): V3 => [x, F + y, z]
