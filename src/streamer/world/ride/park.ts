import { Sink, box, hex, mul, tube, turned, unit } from '../../deadwatch/ending/mesh'
import { sky } from '../isle/sky'
import { fan } from './fan'
import { STUFF } from '../types'
import type { MapDef, Paint, Place, Rail, RGB, Site, V3 } from '../types'

// The park: a map to feel the cheese on, `?game=streamer&only=world&map=park`. A big plate to go round in circles on, and
// round it a course with one thing after another that a wheel can roll over, fall off or fly from. Numbers are metres.
//
//   north  kerbs, stairs up and down, cobbles, a slope across
//   east   gaps of 4 and 7, and beside them one of 10
//   south  a beam of 2 and one of 0.9, ice, a pond
//   west   a loop, a fan, a half pipe; the wire and the slide begin on the tower in the middle

const C = {
  plate: hex(0xc9d2dc), dark: hex(0x9fb0c2), white: hex(0xfff6e6), red: hex(0xf0543f), yellow: hex(0xffc93c), blue: hex(0x3f9be0),
  green: hex(0x5cc46b), wood: hex(0xe6b071), ice: hex(0xbfeaff), stone: hex(0xb9a99a), steel: hex(0x8492a6), grass: hex(0x86cf6a),
  fresh: hex(0x9ddb72), sand: hex(0xf7e2a6),
} as const

/** A solid block over a rectangle, whose top goes from `ya` at x0 (or z0) to `yb` at the far end. */
export function wedge(s: Sink, x0: number, x1: number, z0: number, z1: number, ya: number, yb: number, c: RGB, stuff: number,
  low = -0.6, alongZ = false): void {
  const y = (x: number, z: number): number => {
    const u = alongZ ? (z - z0) / (z1 - z0) : (x - x0) / (x1 - x0)
    return ya + (yb - ya) * u
  }
  const top = (x: number, z: number): V3 => [x, y(x, z), z]
  const [a, b, d, e] = [top(x0, z0), top(x1, z0), top(x1, z1), top(x0, z1)]
  const slope = (yb - ya) / (alongZ ? z1 - z0 : x1 - x0)
  s.quad(a, b, d, e, unit(alongZ ? [0, 1, -slope] : [-slope, 1, 0]), c, stuff)
  const side: RGB = [c[0] * 0.86, c[1] * 0.86, c[2] * 0.9]
  const wall = (p: V3, q: V3, n: V3): void => s.quad([p[0], low, p[2]], [q[0], low, q[2]], q, p, n, side, STUFF.matt)
  wall(a, b, [0, 0, -1])
  wall(b, d, [1, 0, 0])
  wall(d, e, [0, 0, 1])
  wall(e, a, [-1, 0, 0])
}
const slab = (s: Sink, x0: number, x1: number, z0: number, z1: number, y: number, c: RGB, stuff: number = STUFF.gloss, low = -0.6): void =>
  wedge(s, x0, x1, z0, z1, y, y, c, stuff, low)

const tan = (degrees: number): number => Math.tan((degrees * Math.PI) / 180)

// ---- the course: its corners are at (+-66, +-50)

const NORTH = -50
const EAST = 66
const SOUTH = 50
const WEST = -66

/** Where he has to jump on the way round, going east, south, west, north; and what for. */
export interface Leap { from: readonly [number, number]; to: readonly [number, number]; need: 'tap' | 'held' | 'thunk' }

function north(site: Site): void {
  const [z0, z1] = [NORTH - 3, NORTH + 3]
  // Kerbs, each a little higher, and flush with the ground behind.
  const kerbs = [0.12, 0.2, 0.28, 0.35]
  site.draw((s) => kerbs.forEach((h, i) => slab(s, -54 + i * 6, -51.4 + i * 6, z0, z1, h, i % 2 ? C.white : C.red)), { solid: true, floor: 'plate' })
  // Eight steps up, a deck, and eight down again.
  site.draw((s) => {
    for (let i = 0; i < 8; i++) slab(s, -26 + i * 1.3, -14, z0, z1, 0.28 * (i + 1), i % 2 ? C.yellow : C.white, STUFF.gloss, 0.28 * i - 0.02)
    for (let i = 0; i < 8; i++) slab(s, -14, -4 + i * 1.3, z0, z1, 0.28 * (8 - i), i % 2 ? C.white : C.yellow, STUFF.gloss, 0.28 * (7 - i) - 0.02)
  }, { solid: true, floor: 'wood' })
  // Cobbles: round heads close together.
  site.draw((s) => {
    slab(s, 12, 30, z0, z1, 0.05, C.stone, STUFF.stone)
    for (let i = 0; i < 18; i++) for (let j = 0; j < 6; j++) {
      const [x, z] = [12.5 + i, z0 + 0.5 + j]
      const h = 0.09 + 0.05 * site.dice()
      cap(s, [x, 0.05, z], 0.46, h, [C.stone[0] * (0.9 + 0.2 * site.dice()), C.stone[1] * 0.98, C.stone[2]])
    }
  }, { solid: true, floor: 'stone' })
  // A slope across, 14 degrees, up to the north.
  site.draw((s) => {
    const rise = 9 * tan(14)
    const [a, b, d, e]: V3[] = [[36, rise, NORTH - 4.5], [56, rise, NORTH - 4.5], [56, 0, NORTH + 4.5], [36, 0, NORTH + 4.5]]
    s.quad(a!, b!, d!, e!, unit([0, 1, tan(14)]), C.green, STUFF.gloss)
    for (const [x, far, w] of [[36, 31, -1], [56, 61, 1]] as const)
      tri(s, [far, 0, NORTH - 4.5], [far, 0, NORTH + 4.5], [x, 0, NORTH + 4.5], [x, rise, NORTH - 4.5], [w * 0.4, 0.9, 0.2], C.dark)
    s.quad([36, -0.5, NORTH - 4.5], [56, -0.5, NORTH - 4.5], b!, a!, [0, 0, -1], C.dark, STUFF.matt)
  }, { solid: true, floor: 'plate' })
}
/** Two triangles whose corners need not lie in a plane. */
function tri(s: Sink, a: V3, b: V3, c: V3, d: V3, n: V3, tint: RGB): void {
  s.quad(a, b, c, d, unit(n), tint, STUFF.gloss)
}
/** The top of a ball, `h` high on a circle of radius `r`. */
function cap(s: Sink, o: V3, r: number, h: number, c: RGB): void {
  const [rings, segs] = [2, 7]
  const at = (i: number, k: number): V3 => {
    const u = i / rings
    const a = (k / segs) * 2 * Math.PI
    return [o[0] + Math.cos(a) * r * u, o[1] + h * (1 - u * u), o[2] + Math.sin(a) * r * u]
  }
  for (let i = 0; i < rings; i++) for (let k = 0; k < segs; k++) {
    const [p, q, v, w] = [at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)]
    s.quad(p, q, v, w, unit([(q[0] + v[0]) / 2 - o[0], r * 1.6, (q[2] + v[2]) / 2 - o[2]]), c, STUFF.matt)
  }
}

const DECK = 1.6
/** Decks with gaps between them, north to south: where the first begins, how long they are, how wide the gaps. */
interface Row { x: number; z: number; long: number; gaps: readonly number[] }
const EASY: Row = { x: EAST, z: -33, long: 17, gaps: [4, 7] }
const FAR: Row = { x: EAST + 14, z: -24, long: 20, gaps: [10] }
const decksOf = ({ z, long, gaps }: Row): [number, number][] => [0, ...gaps].map((_, i) => {
  const from = z + i * long + gaps.slice(0, i).reduce((a, b) => a + b, 0)
  return [from, from + long]
})

function row(site: Site, r: Row, tints: readonly RGB[]): void {
  const [x0, x1] = [r.x - 3, r.x + 3]
  const decks = decksOf(r)
  site.draw((s) => {
    wedge(s, x0, x1, r.z - 9, r.z, 0, DECK, C.white, STUFF.gloss, -0.6, true)
    decks.forEach(([a, b], i) => {
      slab(s, x0, x1, a, b - 0.8, DECK, tints[i]!)
      // The lip one jumps from.
      slab(s, x0, x1, b - 0.8, b, DECK, C.white)
    })
    const end = decks.at(-1)![1]
    wedge(s, x0, x1, end, end + 9, DECK, 0, C.white, STUFF.gloss, -0.6, true)
  }, { solid: true, floor: 'plate' })
}
function east(site: Site): void {
  row(site, EASY, [C.blue, C.yellow, C.green])
  row(site, FAR, [C.red, C.yellow])
}

const BEAM = 2.2
function south(site: Site): void {
  const z = SOUTH
  site.draw((s) => {
    wedge(s, 46, 56, z - 2, z + 2, BEAM, 0, C.white, STUFF.gloss)
    slab(s, 26, 46, z - 1, z + 1, BEAM, C.wood, STUFF.wood, BEAM - 0.4)
    slab(s, 21, 26, z - 2, z + 2, BEAM, C.white)
    slab(s, 5, 21, z - 0.45, z + 0.45, BEAM, C.red, STUFF.wood, BEAM - 0.4)
    slab(s, 0, 5, z - 2, z + 2, BEAM, C.white)
    wedge(s, -10, 0, z - 2, z + 2, 0, BEAM, C.white, STUFF.gloss)
    for (const x of [30, 36, 42, 9, 13, 17]) box(s, turned([x, BEAM / 2 - 0.2, z], 0), [0.25, BEAM / 2 - 0.2, 0.25], C.wood, STUFF.wood)
  }, { solid: true, floor: 'wood' })
  site.draw((s) => slab(s, -32, -15, z - 5, z + 5, 0.04, C.ice, STUFF.glass), { solid: true, floor: 'ice' })
}

const LOOP: V3 = [WEST, 0, 22]
const HIGH = 6
/** A loop as a rail: in from the south, round, and out to the north beside itself. */
const loop: Rail = (() => {
  const n = 28
  const [points, ups]: [V3[], V3[]] = [[], []]
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * Math.PI
    const x = LOOP[0] - 1.7 + 3.4 * (i / n)
    points.push([x, 0.06 + HIGH * (1 - Math.cos(a)), LOOP[2] - Math.sin(a) * HIGH])
    ups.push([0, Math.cos(a), Math.sin(a)])
  }
  const [first, last] = [points[0]!, points[n]!]
  return { id: 'loop', kind: 'loop', reach: 2.2, speed: 6,
    points: [[first[0], 0.06, first[2] + 5], [first[0], 0.06, first[2] + 2.5], ...points, [last[0], 0.06, last[2] - 2.5], [last[0], 0.06, last[2] - 5]],
    ups: [[0, 1, 0], [0, 1, 0], ...ups, [0, 1, 0], [0, 1, 0]], push: 13 }
})()

/** A ribbon under a rail: `wide` to each side, with a raised edge. */
function ribbon(s: Sink, r: Rail, wide: number, c: readonly RGB[], thick = 0.16): void {
  const p = r.points
  const ends = p.map((o, i) => {
    const go = unit([0, 1, 2].map((k) => p[Math.min(p.length - 1, i + 1)]![k]! - p[Math.max(0, i - 1)]![k]!) as unknown as V3)
    const up = r.ups?.[i] ?? [0, 1, 0]
    const right = unit([go[1] * up[2] - go[2] * up[1], go[2] * up[0] - go[0] * up[2], go[0] * up[1] - go[1] * up[0]])
    const at = (a: number, h: number): V3 => [o[0] + right[0] * a + up[0] * h, o[1] + right[1] * a + up[1] * h, o[2] + right[2] * a + up[2] * h]
    return { at, up, right }
  })
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [ends[i]!, ends[i + 1]!]
    const tint = c[i % c.length]!
    const quad = (x0: number, y0: number, x1: number, y1: number, n: V3, t: RGB): void => s.quad(a.at(x0, y0), a.at(x1, y1), b.at(x1, y1), b.at(x0, y0), n, t, STUFF.gloss)
    quad(-wide, 0, wide, 0, a.up as V3, tint)
    quad(-wide, -thick, wide, -thick, mul(a.up as V3, -1), C.dark)
    for (const k of [-1, 1]) {
      quad(k * wide, -thick, k * wide, 0.34, mul(a.right, k), C.white)
      quad(k * (wide - 0.16), 0, k * (wide - 0.16), 0.34, mul(a.right, -k), C.white)
      quad(k * wide, 0.34, k * (wide - 0.16), 0.34, a.up as V3, C.white)
    }
  }
}

/** A wall under a line, `wide` to each side, from its beginning on. */
function plinth(s: Sink, p: readonly V3[], wide: number): void {
  const out = p.map((_, i) => {
    const [a, b] = [p[Math.max(0, i - 1)]!, p[Math.min(p.length - 1, i + 1)]!]
    return unit([b[2] - a[2], 0, a[0] - b[0]])
  })
  const side = (i: number, k: number): [V3, V3] => {
    const [x, z] = [p[i]![0] + out[i]![0] * wide * k, p[i]![2] + out[i]![2] * wide * k]
    return [[x, -0.6, z], [x, p[i]![1] - 0.1, z]]
  }
  for (let i = 1; i < p.length; i++) for (const k of [-1, 1]) {
    const [[a, b], [c, d]] = [side(i - 1, k), side(i, k)]
    s.quad(a, c, d, b, mul(out[i]!, k), C.white, STUFF.matt)
  }
  const [[a, b], [c, d]] = [side(0, -1), side(0, 1)]
  s.quad(a, c, d, b, unit([p[0]![0] - p[1]![0], 0, p[0]![2] - p[1]![2]]), C.white, STUFF.matt)
}

const FAN: V3 = [WEST - 9, 0, -8]
function west(site: Site): void {
  site.rail(loop)
  site.draw((s) => ribbon(s, loop, 1.5, [C.red, C.yellow]), { solid: true, floor: 'plate' })
  site.draw((s) => {
    for (const k of [-1, 1]) box(s, turned([LOOP[0] - 3.8, HIGH * 0.8, LOOP[2] + k * 4.6], 0), [0.3, HIGH * 0.8, 0.3], C.steel, STUFF.metal)
  })
  fan(site, FAN)
  // A half pipe: one rolls up its one side and down, and up the other.
  site.draw((s) => {
    const [r, z0, z1, x] = [6, -44, -16, WEST + 28]
    const line: [number, number][] = [[-r - 4, r * 0.62], ...Array.from({ length: 21 }, (_, i): [number, number] => {
      const a = -1.18 + (2.36 * i) / 20
      return [Math.sin(a) * r, r * (1 - Math.cos(a))]
    }), [r + 4, r * 0.62]]
    line.slice(1).forEach(([d, y], i) => {
      const [e, h] = line[i]!
      const n = unit([-(y - h), d - e, 0])
      s.quad([x + e, h + 0.03, z0], [x + d, y + 0.03, z0], [x + d, y + 0.03, z1], [x + e, h + 0.03, z1], n, i % 4 < 2 ? C.blue : C.white, STUFF.gloss)
      for (const [z, k] of [[z0, -1], [z1, 1]] as const) s.quad([x + e, -0.3, z], [x + d, -0.3, z], [x + d, y + 0.03, z], [x + e, h + 0.03, z], [0, 0, k], C.dark, STUFF.matt)
    })
    for (const k of [-1, 1]) s.quad([x + k * (r + 4), -0.3, z0], [x + k * (r + 4), -0.3, z1], [x + k * (r + 4), r * 0.62, z1], [x + k * (r + 4), r * 0.62, z0], [k, 0, 0], C.dark, STUFF.matt)
  }, { solid: true, floor: 'wood' })
}

const TOWER: V3 = [40, 7, 0]
function middle(site: Site): void {
  // Up a long ramp of 14 degrees, and from its top a wire one way and a slide the other.
  site.draw((s) => {
    wedge(s, TOWER[0] - 4 - TOWER[1] / tan(14), TOWER[0] - 4, -2.4, 2.4, 0, TOWER[1], C.yellow, STUFF.gloss)
    slab(s, TOWER[0] - 4, TOWER[0] + 4, -4, 4, TOWER[1], C.white)
  }, { solid: true, floor: 'plate' })
  const down: Rail = { id: 'slide', kind: 'slide', reach: 1.9, points: [[TOWER[0], TOWER[1] + 0.03, 3.6], [TOWER[0], TOWER[1] - 0.5, 7], [TOWER[0] - 1, 4.6, 14],
    [TOWER[0] - 8, 3.4, 20], [TOWER[0] - 17, 2.3, 21], [TOWER[0] - 25, 1.2, 25], [TOWER[0] - 27, 0.5, 32], [TOWER[0] - 27, 0.1, 38]] }
  site.rail(down)
  site.draw((s) => ribbon(s, fine(down), 1.15, [C.blue]), { solid: true, floor: 'plate' })
  // Where he does not fit under it any more it stands on the ground.
  site.draw((s) => plinth(s, fine(down).points.filter((p) => p[1] < 3.6), 1.15), { solid: true })
  const wire: Rail = { id: 'wire', kind: 'wire', reach: 1.7, both: true, keen: 0.8, points: [[TOWER[0], TOWER[1], -4], [TOWER[0], TOWER[1], -30]] }
  site.rail(wire)
  site.draw((s) => {
    tube(s, [{ o: wire.points[0]!, x: [1, 0, 0], z: [0, 1, 0], rx: 0.07, rz: 0.07 }, { o: wire.points[1]!, x: [1, 0, 0], z: [0, 1, 0], rx: 0.07, rz: 0.07 }],
      { c: C.steel, stuff: STUFF.metal, segs: 8 })
  })
  site.draw((s) => {
    slab(s, TOWER[0] - 4, TOWER[0] + 4, -37, -30, TOWER[1], C.red)
    wedge(s, TOWER[0] - 4 - TOWER[1] / tan(20), TOWER[0] - 4, -36, -31, 0, TOWER[1], C.white, STUFF.gloss)
  }, { solid: true, floor: 'plate' })
}
/** The same line with three points between any two, for the painter. */
function fine(r: Rail): Rail {
  const p = r.points
  const get = (i: number): V3 => p[Math.min(p.length - 1, Math.max(0, i))]!
  const points: V3[] = []
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 4; k++) {
    const u = k / 4
    points.push([0, 1, 2].map((a) => {
      const [p0, p1, p2, p3] = [get(i - 1)[a]!, get(i)[a]!, get(i + 1)[a]!, get(i + 2)[a]!]
      return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)))
    }) as unknown as V3)
  }
  return { ...r, points: [...points, p.at(-1)!] }
}

// ---- the land round it: hills in the north to roll down, a pond in the south, and the sea

const POND = { x: -48, z: SOUTH, r: 9, y: -0.5 }
const smooth = (a: number, b: number, x: number): number => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
}
function land(x: number, z: number): number {
  const far = Math.hypot(x, z)
  // Two hills behind the course: 14 degrees on the left one, 28 on the right one. What of them reaches the beach lies on it.
  let hill = 0
  for (const [hx, steep, high] of [[-34, 14, 8], [26, 28, 11]] as const) {
    const d = Math.hypot((x - hx) * 0.8, z + 108) - 3
    hill = Math.max(hill, high * smooth(0, 1, 1 - (d * tan(steep)) / (high * 1.5)))
  }
  let y = hill - (far > 138 ? 7 * smooth(138, 154, far) : 0)
  const pond = Math.hypot(x - POND.x, z - POND.z)
  if (pond < POND.r + 5) y = Math.min(y, -2.4 * (1 - smooth(POND.r - 4, POND.r + 2, pond)))
  return y
}
function paint(x: number, z: number): Paint {
  if (Math.hypot(x, z) > 141) return { floor: 'sand', tint: C.sand }
  if (Math.max(Math.abs(x) / 88, Math.abs(z) / 58) <= 1 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 1)
    return { floor: 'plate', tint: Math.abs(x) < 26 && Math.abs(z) < 38 ? C.plate : C.dark }
  return { floor: 'grass', tint: Math.sin(x / 9) * Math.cos(z / 11) > 0.2 ? C.fresh : C.grass }
}

const place: Place = {
  id: 'park', file: 'park', x: 0, z: 0, rx: 188, rz: 188,
  *build(site) {
    for (const part of [north, east, south, west, middle]) {
      part(site)
      yield
    }
    site.actor(sky)
    site.water({ id: 'pond', y: POND.y, inside: (x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r + 2 })
    for (const [name, x, z, yaw, y] of SPOTS) site.spot(name, x, z, yaw, y)
    site.way({ id: 'course', loop: true, points: COURSE.map(([x, z]) => [x, 0, z]) })
  },
}

const [E, N, W, S] = [0, Math.PI / 2, Math.PI, -Math.PI / 2]
const SPOTS: readonly (readonly [string, number, number, number, number?])[] = [
  ['kerbs', -62, NORTH, E], ['stairs', -31, NORTH, E], ['cobbles', 7, NORTH, E], ['slope', 32, NORTH, E], ['gaps', EAST, -46, S], ['far', EAST + 14, -38, S], ['beams', 60, SOUTH, W],
  ['narrow', 24, SOUTH, W, BEAM], ['ice', -11, SOUTH, W], ['pond', -34, SOUTH, W], ['loop', LOOP[0] - 1.7, 38, N], ['fan', WEST, 6, N], ['pipe', WEST + 28, -11, N],
  ['ramp', 0, 0, E], ['tower', TOWER[0], 0, S, TOWER[1]], ['wire', TOWER[0], 0, N, TOWER[1]], ['hill', -34, -108, S], ['steep', 26, -108, S],
]

/** The way round, for people who follow it. */
export const COURSE: readonly (readonly [number, number])[] = [
  [-60, NORTH], [-30, NORTH], [-3, NORTH], [30, NORTH], [58, NORTH + 1], [EAST, -42], [EAST, 0], [EAST, 30], [EAST, 42], [62, SOUTH - 1], [54, SOUTH], [26, SOUTH], [4, SOUTH],
  [-14, SOUTH], [-32, SOUTH], [-39, SOUTH - 9], [-52, SOUTH - 13], [LOOP[0] - 1.7, 36], [LOOP[0] - 1.7, 28], [LOOP[0] + 1.7, 14], [WEST, -8], [WEST, -40],
]
const leapsOf = (r: Row): Leap[] => r.gaps.map((gap, i) => ({ from: [r.x, decksOf(r)[i]![1]], to: [r.x, decksOf(r)[i + 1]![0]],
  need: gap < 5 ? 'tap' : gap < 8 ? 'held' : 'thunk' }))
export const LEAPS: readonly Leap[] = [...leapsOf(EASY), ...leapsOf(FAR)]

export const park: MapDef = {
  // The last twenty metres of a sea that ends are not painted: before them lie as many of blue.
  id: 'park', half: 188, sea: -2.4, ends: true, land, paint, places: [place],
  weather: { top: hex(0x4db4f0), low: hex(0xdcf1fb), sun: [-0.45, 0.74, 0.5], glow: [1.08, 1.02, 0.92], shade: [0.62, 0.64, 0.86], haze: [80, 420], clouds: 0.35, rain: 0 },
  start: { at: [-6, 0, 18], yaw: 0.5 },
}
