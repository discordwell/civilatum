// The lower half of the Heap: every piece of ground is a strip laid along the way (way.ts), and where there is no strip
// there is nothing to stand on. What a fall lands on is here too, and the question the rules ask most: what is under
// this point.
import { BAR, CUT, DS, GOAL, RIVER, START, STUNT, END, clamp, curve, heading, lerp, onWay, round, sAt,
  smooth } from './way'
import type { P2 } from './way'

export interface Strip {
  id: number
  name: string
  kind: StripKind
  /** Points half a wheel apart. */
  n: number
  x: number[]
  y: number[]
  z: number[]
  /** Forward along it. */
  tx: number[]
  tz: number[]
  w: number[]
  s: number[]
  /** Walls that turn the wheel back, by side; where there is none the side is open. */
  left: boolean[]
  right: boolean[]
}
export type StripKind = 'plate' | 'trail' | 'road' | 'wood' | 'ramp' | 'canvas' | 'car' | 'ledge' | 'bar'

export const STRIPS: Strip[] = []

interface Lay {
  /** Across, above the way, and wide: by how far along the strip, 0 to 1, and by `s`. */
  d?: (u: number, s: number) => number
  up?: (u: number, s: number) => number
  w: number | ((u: number, s: number) => number)
  left?: (s: number) => boolean
  right?: (s: number) => boolean
}

function strip(name: string, kind: StripKind, x: number[], y: number[], z: number[], w: number[], s: number[],
  left: boolean[],
  right: boolean[]): Strip {
  const it: Strip = { id: STRIPS.length, name, kind, n: x.length, x, y, z, ...heading(x, z), w, s, left, right }
  STRIPS.push(it)
  return it
}

/** A strip along the way from `s0` to `s1`. */
function lay(name: string, kind: StripKind, s0: number, s1: number, how: Lay): Strip {
  const n = Math.max(2, Math.round((s1 - s0) / DS) + 1)
  const at = Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1)
    const s = lerp(s0, s1, u)
    const p = onWay(s, how.d?.(u, s) ?? 0)
    return { s, x: p.x, z: p.z, y: p.y + (how.up?.(u, s) ?? 0), w: typeof how.w === 'number' ? how.w : how.w(u, s) }
  })
  return strip(name, kind, at.map((p) => p.x), at.map((p) => p.y), at.map((p) => p.z), at.map((p) => p.w),
    at.map((p) => p.s),
    at.map((p) => how.left?.(p.s) ?? false), at.map((p) => how.right?.(p.s) ?? false))
}

const width = (s: number): number => {
  if (s < 30) return lerp(8, 6.4, smooth((s - 12) / 16))
  if (s < RIVER.from + 1) return lerp(6.4, 3.4, smooth((s - 33) / 6))
  if (s < RIVER.to + 8) return lerp(6, 4.8, smooth((s - RIVER.to - 2) / 6))
  if (s > STUNT.from - 9 && s < STUNT.from + 1) return lerp(4.8, 3.8, smooth((s - STUNT.from + 9) / 4))
  if (s > GOAL - 7) return lerp(4.8, 8.4, smooth((s - GOAL + 7) / 6))
  if (s > STUNT.to - 1 && s < STUNT.to + 12) return lerp(7.4, 4.8, smooth((s - STUNT.to - 5) / 8))
  if (s > CUT.from && s < CUT.to) return lerp(4.8, 5.6, smooth((s - CUT.from) / 5) * smooth((CUT.to - s) / 5))
  return 4.8
}
const plateEnd = 30
/** Nobody falls off before the river, but where a lane comes back up there has to be a way in. */
const outside = (s: number): boolean => s < plateEnd + 2 || (s > plateEnd + 6.5 && s < RIVER.from + 1) ||
  (s > STUNT.from - 10.5 && s < STUNT.from + 1) ||
  (s > sAt(111) && s < sAt(130)) || (s > STUNT.to - 1 && s < STUNT.to + 10)

/**
 * The Heap's own flank all the way, and a kerb where the road swings out, but for where the short-cut leaves and comes
 * back.
 */
const inside = (s: number): boolean => s < CUT.from - 3 || (s > CUT.from + 8.5 && s < CUT.to - 7) || s > CUT.to - 0.5

const main = (name: string, kind: StripKind, s0: number, s1: number): Strip =>
  lay(name, kind, s0, s1, { w: (_, s) => width(s), left: inside, right: outside })

main('plates', 'plate', 0, 31)
main('trail', 'trail', 31, RIVER.from)
main('bank', 'trail', RIVER.to, sAt(80))
main('road', 'road', sAt(80), CUT.to)
main('boards', 'wood', CUT.to, STUNT.from)
main('landing', 'ledge', STUNT.to, END)

/** The bar across the plates: any little hop clears it. */
lay('bar', 'bar', BAR, BAR + 0.6, { up: () => 0.4, w: (_, s) => width(s) })
lay('tongue', 'ramp', RIVER.from - 3.6, RIVER.from + 0.2, { up: (u) => 0.85 * u * (0.5 + 0.5 * u), w: 3.4 })
lay('wagon', 'canvas', RIVER.from + 1.5, RIVER.to - 0.4, { up: (u) => 0.72 - 0.25 * (2 * u - 1) ** 2, w: 2.6 })
lay('kicker', 'ramp', STUNT.from - 4.6, STUNT.from + 0.3, { up: (u) => 1.35 * u * (0.45 + 0.55 * u), w: 3.8 })

/** The lanes under the open side: a fall lands at the low end of one, and it leads back up to the way. */
export interface Lane {
  s0: number
  s1: number
  strip: number
}
const LANES: Lane[] = []
function lane(s0: number, long: number, drop: number): void {
  // It comes in under the way at its end, and its rail with it, so that whoever just goes on ends up on the way.
  const off = (u: number): number => lerp(4.7, 1.4, smooth((u - 0.4) / 0.6))
  const up = (u: number): number => -drop * (1 - smooth(u / 0.55)) - 0.15 * smooth((u - 0.5) / 0.12)
  const it = lay('lane', 'ledge', s0, s0 + long, { d: off, up, w: (u) => lerp(3.8, 2.5, u), right: () => true })
  LANES.push({ s0, s1: s0 + long, strip: it.id })
}
lane(plateEnd - 6, 12, 1)
lane(sAt(66), 14, 1.6)
lane(sAt(136), 14, 1.6)
lane(STUNT.from - 25, 14, 1.7)

/** Straight over the parked car while the road goes the long way round. */
const spot = (s: number, d: number): P2 => {
  const p = onWay(s, d)
  return [p.x, p.z]
}
const cut = curve([spot(CUT.from - 2, -1.1), round(99, 25), round(112, 24.6), round(125, 24.2), round(138, 23.8),
  round(150, 23.2),
  spot(CUT.to + 1, -0.6)])
const cutLen = (cut.x.length - 1) * DS
export const CAR = { ramp: 6.5, roof: 9.5, end: 13, shelf: 16, long: cutLen }
const cutY = (l: number): number => {
  const [a, b] = [onWay(CUT.from - 2).y, onWay(CUT.to + 1).y]
  if (l <= CAR.ramp) return lerp(a, 6, smooth(l / CAR.ramp))
  if (l <= CAR.roof) return lerp(6, 7.55, (l - CAR.ramp) / (CAR.roof - CAR.ramp))
  if (l <= CAR.end) return 7.55
  return lerp(8, b, smooth((l - CAR.shelf) / (cutLen - CAR.shelf)))
}
function short(name: string, kind: StripKind, l0: number, l1: number, w: (l: number) => number,
  rail: (l: number) => boolean = () => false,
  inner = rail): void {
  const [i0, i1] = [Math.round(l0 / DS), Math.min(cut.x.length - 1, Math.round(l1 / DS))]
  const idx = Array.from({ length: i1 - i0 + 1 }, (_, i) => i0 + i)
  strip(name, kind, idx.map((i) => cut.x[i]!), idx.map((i) => cutY(clamp(i * DS, l0 + 0.01, l1 - 0.01)) - 0.01),
    idx.map((i) => cut.z[i]!),
    idx.map((i) => w(i * DS)), idx.map((i) => lerp(CUT.from - 2, CUT.to + 1, i / (cut.x.length - 1))),
      idx.map((i) => inner(i * DS)),
    idx.map((i) => rail(i * DS)))
}
/** The first strip of the short-cut: all from here on are its. */
export const SHORT = STRIPS.length
short('side road', 'road', 0, CAR.ramp, (l) => lerp(3.8, 2.3, smooth((l - 2) / 4)), (l) => l > 4.5)
short('plank', 'ramp', CAR.ramp, CAR.roof, () => 2.3, () => true)
short('car', 'car', CAR.roof, CAR.end, () => 2)
short('shelf', 'ledge', CAR.shelf, cutLen, () => 3, () => false, (l) => l > CAR.shelf + 3)
/** The short-cut's own line, for whoever plays it. */
export const CUT_LINE = { x: cut.x, z: cut.z, ds: DS }

// ---- Cones ----

export const CONES: readonly { x: number; y: number; z: number; s: number; d: number }[] = [
  [100, 0.9], [105, -1.3], [110, 1.1], [115, -1.2], [120, 1.3], [125.5, -1], [131, 1.2], [137, -1.2], [143, 1],
    [149, -1.1],
].map(([deg, d]) => {
  const s = sAt(deg!)
  const p = onWay(s, d!)
  return { x: p.x, y: p.y, z: p.z, s, d: d! }
})

// ---- Where a fall ends ----

export interface Catch {
  s: number
  d: number
  x: number
  y: number
  z: number
  yaw: number
  /** The silly thing you bounce off on the way there. */
  thing: { x: number; y: number; z: number }
}
const under0 = (s: number, d: number, down: number): Catch['thing'] => {
  const p = onWay(s, d)
  return { x: p.x, y: Math.max(0.25, p.y - down), z: p.z }
}
/** The ox in the river, a duck, some mattresses, and a duck under the stunt. */
const THINGS = [under0(RIVER.from + 2.6, 4.4, 1.15), under0(LANES[1]!.s0 + 9, 8.4, 3.4),
  under0(LANES[2]!.s0 + 9, 8.4, 3.6), under0(STUNT.from + 2.4, 4.2, 4.6)]
const catchOn = (l: Lane, k: number): Catch => {
  const st = STRIPS[l.strip]!
  const i = 9
  return { s: st.s[i]!, d: 4.7, x: st.x[i]!, y: st.y[i]!, z: st.z[i]!, yaw: Math.atan2(st.tx[i]!, -st.tz[i]!),
    thing: THINGS[k]! }
}
const start = onWay(START + 3)
export const CATCHES: readonly Catch[] = [
  { s: START + 3, d: 0, x: start.x, y: start.y, z: start.z, yaw: start.yaw, thing: under0(START + 8, 7, 0) },
  ...LANES.map(catchOn),
  // Off the last stretch it is a long way down: past everything, to the plain where it began.
  { ...catchOn(LANES[0]!, 0), thing: under0(24, 10.5, 0) },
]
/** The long way down, for whoever falls from here on. */
export const FAR = { from: STUNT.to + 2, to: CATCHES.length - 1 }

/** Where the wheel should be when a jump leaves the ground, for whoever plays it: the lip of what it jumps from. */
export const LEAPS: readonly { s: number; name: string; need: number; short?: boolean }[] = [
  { s: BAR - 0.5, name: 'bar', need: 0.35 },
  { s: RIVER.from, name: 'river', need: 0.7 },
  { s: lerp(CUT.from - 2, CUT.to + 1, CAR.end / CAR.long), name: 'car', need: 1, short: true },
  { s: STUNT.from, name: 'stunt', need: 1 },
]

// ---- What is under a point ----

const CELL = 2
const grid = new Map<number, number[]>()
const key = (cx: number, cz: number): number => (cx + 512) * 1024 + cz + 512
for (const st of STRIPS)
  for (let i = 0; i < st.n; i++) {
    const reach = st.w[i]! / 2 + 0.9
    for (let cx = Math.floor((st.x[i]! - reach) / CELL); cx <= Math.floor((st.x[i]! + reach) / CELL); cx++)
      for (let cz = Math.floor((st.z[i]! - reach) / CELL); cz <= Math.floor((st.z[i]! + reach) / CELL); cz++) {
        const k = key(cx, cz)
        const list = grid.get(k)
        if (list) list.push(st.id * 1000 + i)
        else grid.set(k, [st.id * 1000 + i])
      }
  }

export interface Hit {
  strip: number
  /** How far along the strip, and across it, and what is left to its nearest end. */
  l: number
  d: number
  y: number
  w: number
  s: number
  tx: number
  tz: number
  /** Up per length along it. */
  grade: number
  left: boolean
  right: boolean
}

/** Every strip under this point, or within `more` of its sides and ends. */
export function under(x: number, z: number, more = 0): Hit[] {
  const list = grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)))
  if (!list) return []
  const out: Hit[] = []
  let k = 0
  while (k < list.length) {
    const id = Math.floor(list[k]! / 1000)
    const st = STRIPS[id]!
    let best = Infinity
    let i = 0
    for (; k < list.length && Math.floor(list[k]! / 1000) === id; k++) {
      const j = list[k]! % 1000
      const q = (st.x[j]! - x) ** 2 + (st.z[j]! - z) ** 2
      if (q < best) [best, i] = [q, j]
    }
    const [dx, dz] = [x - st.x[i]!, z - st.z[i]!]
    const ahead = dx * st.tx[i]! + dz * st.tz[i]!
    const d = -dx * st.tz[i]! + dz * st.tx[i]!
    const l = i * DS + ahead
    const long = (st.n - 1) * DS
    if (l < -more || l > long + more) continue
    const f = clamp(l / DS, 0, st.n - 1.001)
    const a = Math.floor(f)
    const u = f - a
    const w = lerp(st.w[a]!, st.w[a + 1]!, u)
    if (Math.abs(d) > w / 2 + more) continue
    out.push({ strip: id, l, d, w, y: lerp(st.y[a]!, st.y[a + 1]!, u), s: lerp(st.s[a]!, st.s[a + 1]!, u),
      tx: st.tx[i]!, tz: st.tz[i]!,
      grade: (st.y[a + 1]! - st.y[a]!) / DS, left: st.left[i]!, right: st.right[i]! })
  }
  return out
}

/** The highest strip under a point that is no higher than `top`. */
export function ground(x: number, z: number, top: number): Hit | null {
  let best: Hit | null = null
  for (const h of under(x, z, 0.06)) if (h.y <= top && (!best || h.y > best.y)) best = h
  return best
}

/** The highest strip over or under a point, or -Infinity. */
export const cover = (x: number, z: number): number => under(x, z, 0.1).reduce((y, h) => Math.max(y, h.y), -Infinity)

export const long = (id: number): number => (STRIPS[id]!.n - 1) * DS
