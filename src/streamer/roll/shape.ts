import { TAU } from './math'

/** Where the way runs, seen from above: the angle round the axis at x, how far out, how high, and back to x. */
export interface Shape {
  bearing(x: number): number
  rad(x: number): number
  rise(x: number): number
  xAt(turn: number): number
  /** Where the round part ends and the tower begins; no tower, no end. */
  tower: number
}

// The Heap: three turns, each nearer the axis than the last, then a tower of one radius. Never under 6.5: less than 2.4 s
// of the way would be in sight.
const START = 18.5, STEP = 4, TURNS = 3, PITCH = 7
const TOP = { long: 22, rise: 6 }
const END = TURNS * TAU
const spiral = (a: number) => START * a - (STEP * a * a) / (2 * TAU)
const FOOT = spiral(END)
const SLIM = START - STEP * TURNS
/** The first metres are level. */
const LEVEL = 6
const climb = (a: number) => (PITCH * (a - HEAP.bearing(LEVEL))) / TAU

export const HEAP: Shape = {
  tower: FOOT,
  bearing(x) {
    if (x < 0) return x / START
    if (x > FOOT) return END + (x - FOOT) / SLIM
    return (TAU / STEP) * (START - Math.sqrt(Math.max(0, START * START - (STEP * x) / Math.PI)))
  },
  rad(x) {
    return x < 0 ? START : x > FOOT ? SLIM : START - (STEP * HEAP.bearing(x)) / TAU
  },
  rise(x) {
    return x < LEVEL ? 0 : x > FOOT ? climb(END) + ((x - FOOT) * TOP.rise) / TOP.long : climb(HEAP.bearing(x))
  },
  xAt: (a) => a < 0 ? a * START : a > END ? FOOT + (a - END) * SLIM : spiral(a),
}

/** The test course: one circle. */
const RADIUS = 14
export const RING: Shape = {
  tower: Infinity,
  bearing: (x) => x / RADIUS,
  rad: () => RADIUS,
  rise: () => 0,
  xAt: (a) => a * RADIUS,
}

/** The same place one turn up or down. */
export const above = (s: Shape, x: number) => s.xAt(s.bearing(x) + TAU)
export const below = (s: Shape, x: number) => s.xAt(s.bearing(x) - TAU)
