// The lower half of the Heap: four long shelves, one behind and above the other, and a turn at each end, so the way up is
// one line. The wheel lives on that line (`s`, along it), and only the picture and a fall know that it is folded.
//
// The ground is a list of points per shelf. A wheel does not feel points, it feels a circle over them: `middle` is the
// height of its middle everywhere along the line, worked out once.

/** A shelf's length, how far back the next one is, and the turn between them. */
export const LONG = 25
export const DEEP = 3.2
export const TURN = DEEP / 2
export const BEND = Math.PI * TURN
export const SHELVES = 4

export type Ground = 'plate' | 'brick' | 'dirt' | 'canvas' | 'road' | 'car' | 'ramp' | 'ledge'

interface Piece {
  shelf: number
  kind: Ground
  /** [along the shelf, height] */
  at: readonly (readonly [number, number])[]
}

/** Where along a shelf the path's line starts. */
export const startOf = (shelf: number): number => shelf * (LONG + BEND)
export const TOTAL = startOf(SHELVES - 1) + LONG + 0.6

/** The river on the second shelf: from, to (along that shelf) and the height of its water. */
export const RIVER = { shelf: 1, from: 9.6, to: 17.2, level: 2.75 }
export const WAGON = { shelf: 1, from: 11.9, to: 14.5, top: 4.55 }
export const CAR = { shelf: 2, from: 17, to: 21.6, floor: 7 }
export const CONES = { shelf: 2, at: [10.6, 11.9, 13.2] }
export const LIP = { shelf: 3, at: 15.6, land: 20.7 }
export const FLAG = { shelf: 3, at: 24, height: 11.2 }
export const START = 2.6

const arch = (from: number, to: number, side: number, top: number): [number, number][] =>
  Array.from({ length: 13 }, (_, i) => {
    const u = i / 12
    return [from + (to - from) * u, side + (top - side) * Math.sin(Math.PI * u)]
  })

export const PIECES: readonly Piece[] = [
  {
    shelf: 0,
    kind: 'plate',
    at: [
      [0, 0],
      [5, 0],
      [11.4, 1],
      [LONG, 1],
    ],
  },
  {
    shelf: 0,
    kind: 'brick',
    at: [
      [12.4, 1.42],
      [13.8, 1.42],
    ],
  },
  {
    shelf: 0,
    kind: 'plate',
    at: [
      [17.4, 1.75],
      [21, 1.75],
      [LONG, 2.9],
    ],
  },
  {
    shelf: 1,
    kind: 'dirt',
    at: [
      [-BEND, 2.9],
      [2.5, 2.9],
      [8, 4.1],
      [9.6, 4.1],
    ],
  },
  { shelf: 1, kind: 'canvas', at: arch(WAGON.from, WAGON.to, 3.9, WAGON.top) },
  {
    shelf: 1,
    kind: 'dirt',
    at: [
      [RIVER.to, 4.1],
      [18.5, 4.1],
      [24, 5.3],
      [LONG, 5.35],
    ],
  },
  {
    shelf: 2,
    kind: 'road',
    at: [
      [-BEND, 5.35],
      [3, 5.75],
      [8.4, 7],
      [21.8, 7],
      [LONG, 7.8],
    ],
  },
  {
    shelf: 2,
    kind: 'car',
    at: [
      [17, 7.9],
      [17.9, 7.95],
      [19.1, 8.78],
      [20.4, 8.78],
      [20.9, 7.95],
      [21.6, 7.9],
    ],
  },
  {
    shelf: 3,
    kind: 'ramp',
    at: [
      [-BEND, 7.8],
      [0, 8.9],
      [8, 11.8],
      [8.9, 11.8],
      [12.2, 10.25],
      [12.9, 10.1],
      [13.6, 10.13],
      [14.6, 10.37],
      [15.6, 10.75],
    ],
  },
  {
    shelf: 3,
    kind: 'ledge',
    at: [
      [LIP.land, 11.2],
      [LONG + 0.6, 11.2],
    ],
  },
]

const STEP = 0.04
const COUNT = Math.ceil(TOTAL / STEP) + 1
/** No ground at all. */
export const NOTHING = -1e6
const surface = new Float64Array(COUNT).fill(NOTHING)
const middle = new Float64Array(COUNT).fill(NOTHING)
const kinds: Ground[] = new Array(COUNT).fill('plate')
const from: Int32Array = new Int32Array(COUNT)

for (const p of PIECES)
  for (let i = 1; i < p.at.length; i++) {
    const [a, h] = p.at[i - 1]!
    const [b, k] = p.at[i]!
    const o = startOf(p.shelf)
    for (let n = Math.max(0, Math.ceil((o + a) / STEP - 1e-6)); n * STEP <= o + b + 1e-6 && n < COUNT; n++) {
      const y = h + ((k - h) * (n * STEP - o - a)) / (b - a)
      if (y > surface[n]!) {
        surface[n] = y
        kinds[n] = p.kind
      }
    }
  }
const reach = Math.floor(1 / STEP)
for (let n = 0; n < COUNT; n++)
  for (let m = Math.max(0, n - reach); m <= Math.min(COUNT - 1, n + reach); m++) {
    const d = (m - n) * STEP
    const y = surface[m]! + Math.sqrt(Math.max(0, 1 - d * d))
    if (y > middle[n]!) {
      middle[n] = y
      from[n] = m
    }
  }

const read = (table: Float64Array, s: number): number => {
  const q = Math.min(COUNT - 1.001, Math.max(0, s / STEP))
  const n = Math.floor(q)
  const [a, b] = [table[n]!, table[n + 1]!]
  if (a <= NOTHING / 2 || b <= NOTHING / 2) return Math.max(a, b)
  return a + (b - a) * (q - n)
}
/** The height of the ground, and of the middle of a wheel that stands on it. */
export const groundAt = (s: number): number => read(surface, s)
export const middleAt = (s: number): number => read(middle, s)
/** What a wheel at `s` stands on. */
export const kindAt = (s: number): Ground => kinds[from[Math.min(COUNT - 1, Math.max(0, Math.round(s / STEP)))]!]!
export const solid = (y: number): boolean => y > NOTHING / 2
/** The slope a wheel at `s` feels, as an angle, up being positive. */
export function slopeAt(s: number): number {
  const [a, here, b] = [middleAt(s - STEP), middleAt(s), middleAt(s + STEP)]
  if (!solid(here)) return 0
  if (!solid(a)) return solid(b) ? Math.atan2(b - here, STEP) : 0
  return solid(b) ? Math.atan2(b - a, 2 * STEP) : Math.atan2(here - a, STEP)
}

export interface Place {
  x: number
  z: number
  /** The way the path goes here. */
  tx: number
  tz: number
  shelf: number
  /** In the turn after its shelf. */
  bend: boolean
}
export function placeAt(s: number): Place {
  const shelf = Math.min(SHELVES - 1, Math.max(0, Math.floor(s / (LONG + BEND))))
  const d = s - startOf(shelf)
  const dir = shelf % 2 === 0 ? 1 : -1
  const z = shelf === 0 ? 0 : -shelf * DEEP
  if (d <= LONG || shelf === SHELVES - 1) return { x: dir > 0 ? d : LONG - d, z, tx: dir, tz: 0, shelf, bend: false }
  const a = (d - LONG) / TURN
  const side = TURN * Math.sin(a)
  return {
    x: dir > 0 ? LONG + side : -side,
    z: z - TURN * (1 - Math.cos(a)),
    tx: dir * Math.cos(a),
    tz: -Math.sin(a),
    shelf,
    bend: true,
  }
}
/** Where along the path a shelf is at `x`, or null past its ends. */
export function alongAt(shelf: number, x: number): number | null {
  if (shelf < 0 || shelf >= SHELVES || x < 0 || x > LONG) return null
  return startOf(shelf) + (shelf % 2 === 0 ? x : LONG - x)
}

/** The nearest place a wheel can stand and set off from. */
export function restAt(s: number): number {
  const good = (q: number): boolean => {
    if (q < 1.2 || q > TOTAL - 1) return false
    for (let d = -1; d <= 1; d += 0.25) if (!solid(groundAt(q + d)) || Math.abs(slopeAt(q + d)) > 0.36) return false
    return kindAt(q) !== 'canvas' && kindAt(q) !== 'car' && kindAt(q) !== 'brick'
  }
  for (let d = 0; d < 12; d += 0.2) {
    if (good(s - d)) return s - d
    if (good(s + d)) return s + d
  }
  return START
}
