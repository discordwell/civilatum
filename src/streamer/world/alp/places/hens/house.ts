import { add, box, dice, mix3, mul, sub, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blots, hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { between, cap, CUT, DARK, each, GREY, hewn, HONEY, MOSS, moss, once, paler, place, pole, ROCK, SILVER, skin, stone, WARM } from '../hut/timber'
import { board, nails } from './boards'
import { BELL, CLIMB, EAST, GROUND, HATCH, HOLE, HOUSE, LADDER, LADDER_HALF, LID, lidAt, NORTH, PERCH, PITCH, PLANK_HALF, PLANKS, POLE, POLES, RIDGE, RIDGE_HALF, ROOF, roofAt, SOUTH, TRUNK, WEST, WINDOW } from './plan'

// The hen house: four posts, a floor of boards, red walls with the light between them, and a roof of shingles through which a winter has thrown a young spruce.

const wall = { solid: 'only', floor: 'wood' } as const
const { floor: FLOOR, wall: TOP, x: X, z: Z } = HOUSE
/** Upright, one looks at its face along `out`; x of the frame goes up. */
const up = (o: V3, out: V3): Frame => ({ o, x: [0, 1, 0], y: out, z: [out[1] * 0 - out[2] * -1, 0, -out[0]] })
const slab = (s: Sink, low: V3, high: V3): void => box(s, { ...WORLD, o: mul(add(low, high), 0.5) }, mul(sub(high, low), 0.5) as V3, GREY)

/** What it stands on: posts on flat stones, beams on them, joists, and the floor. */
function* under(site: Site): Generator<void, void, void> {
  const posts = [WEST + 1.6, X, EAST - 1.6].flatMap((x) => [NORTH + 1.8, SOUTH - 1.8].map((z) => [x, z] as const))
  site.draw((s) => {
    for (const [i, [x, z]] of posts.entries()) {
      const y = site.land(x, z)
      stone(s, turned([x, y + 0.2, z], i * 1.3), [1.9 + 0.3 * dice(i), 0.75, 1.8], each(mix3(ROCK, WARM, dice(i)), i), i + 3, { fine: 12, square: 0.25 })
    }
  }, { solid: true, floor: 'stone', seen: 300 })
  for (const [i, [x, z]] of posts.entries()) {
    const y = site.land(x, z) + 0.6, lean = 0.25 * (dice(i + 5) - 0.5), a: V3 = [x + lean, y, z + 0.2 * (dice(i + 8) - 0.5)], b: V3 = [x, FLOOR - 2.3, z], w = between(a, b, [0, 0, 1])
    once(site, `coop.post${i}`, w.f.o, w.yaw, w.roll, (s) => {
      hewn(s, w.f, { half: [w.half, 0.92, 0.88], c: each(SILVER, i + 40), seed: i + 60, e: 0.2, rough: 0.1, bow: 0.12 })
      // Damp from below: moss at its foot.
      for (let k = 0; k < 4; k++) moss(s, turned([a[0] + Math.cos(k * 1.9 + i) * 0.85, y + 0.1 + 0.5 * dice(k + i), a[2] + Math.sin(k * 1.9 + i) * 0.85], k), 0.6 + 0.3 * dice(i * 3 + k), 0.35, i * 9 + k, each(MOSS, k, 0.2))
    }, { solid: true, floor: 'wood', seen: 420 })
  }
  yield
  // Two long beams on the posts, seven joists over them, and braces.
  for (const z of [NORTH + 1.8, SOUTH - 1.8]) once(site, `coop.beam${z}`, [X, FLOOR - 1.65, z], 0, 0, (s) => hewn(s, { ...WORLD, o: [X, FLOOR - 1.65, z] }, { half: [HOUSE.hx + 0.9, 0.7, 0.85], c: each(GREY, z), seed: z, e: 0.2, rough: 0.09 }), { solid: true, seen: 420 })
  for (let i = 0; i < 8; i++) { const x = WEST + 1 + (i * (HOUSE.hx * 2 - 2)) / 7; once(site, `coop.joist${i}`, [x, FLOOR - 0.72, Z], Math.PI / 2, 0, (s) => hewn(s, { o: [x, FLOOR - 0.72, Z], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, { half: [HOUSE.hz + 0.3, 0.32, 0.42], c: each(mix3(GREY, HONEY, 0.4), i + 11), seed: i + 90, every: 6 }), { seen: 260 }) }
  yield
  // The floor: boards from front to back, seen from below by whoever rides there, and from above through the straw.
  const n = 12, w = (HOUSE.hx * 2) / n
  once(site, 'coop.floor', [X, FLOOR - 0.2, Z], Math.PI / 2, 0, (s) => {
    for (let i = 0; i < n; i++) board(s, { o: [WEST + w * (i + 0.5), FLOOR - 0.2, Z], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, { half: [HOUSE.hz + 0.25, 0.2, w / 2 - 0.06 - 0.05 * dice(i)], seed: i + 300, c: mix3(GREY, HONEY, 0.35), every: 5 })
  }, { seen: 420 })
  site.draw((s) => slab(s, [WEST, FLOOR - 0.6, NORTH], [EAST, FLOOR, SOUTH]), wall)
  yield
}

type Hole = readonly [u0: number, u1: number, y0: number, y1: number]
interface Side { id: string; /** From its left end to its right one, as one stands before it. */ a: V3; b: V3; top(x: number, z: number): number; holes: readonly Hole[]; red: number }
const SIDES: readonly Side[] = [
  { id: 'front', a: [WEST, 0, SOUTH], b: [EAST, 0, SOUTH], top: () => TOP + 0.3, holes: [[HATCH.x - HATCH.half - WEST, HATCH.x + HATCH.half - WEST, FLOOR - 1, FLOOR + HATCH.high]], red: 0.66 },
  { id: 'back', a: [EAST, 0, NORTH], b: [WEST, 0, NORTH], top: () => TOP + 0.3, holes: [], red: 0.8 },
  { id: 'east', a: [EAST, 0, SOUTH], b: [EAST, 0, NORTH], top: (_x, z) => roofAt(z) - 0.5, holes: [[SOUTH - WINDOW.z - WINDOW.half, SOUTH - WINDOW.z + WINDOW.half, WINDOW.sill, WINDOW.top]], red: 0.6 },
  { id: 'west', a: [WEST, 0, NORTH], b: [WEST, 0, SOUTH], top: (_x, z) => roofAt(z) - 0.5, holes: [], red: 0.5 },
]
/** Boards that stand side by side, with the light between them: no gap is like the other. */
function* walls(site: Site): Generator<void, void, void> {
  for (const [q, { id, a, b, top, holes, red }] of SIDES.entries()) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), go = unit(sub(b, a)), out: V3 = [-go[2], 0, go[0]], at = (u: number, y: number, z = 0): V3 => [a[0] + go[0] * u + out[0] * z, y, a[2] + go[2] * u + out[2] * z]
    const all: { u: number; w: number; y0: number; y1: number; seed: number }[] = []
    for (let u = 0, i = 0; u < long - 0.4; i++) {
      const seed = q * 100 + i, wide = Math.min(long - u, 2.3 + 1.1 * dice(seed)), gap = 0.1 + 0.22 * dice(seed * 3) ** 2, mid = u + wide / 2, p = at(mid, 0), low = FLOOR - 1.1 - 0.5 * dice(seed + 9), high = top(p[0], p[2])
      const cuts = holes.filter(([u0, u1]) => mid > u0 - wide * 0.45 && mid < u1 + wide * 0.45)
      if (cuts[0]) { const [, , y0, y1] = cuts[0]; if (y0 > low + 1) all.push({ u: mid, w: wide / 2 - gap / 2, y0: low, y1: y0, seed }); if (high > y1 + 0.5) all.push({ u: mid, w: wide / 2 - gap / 2, y0: y1, y1: high, seed: seed + 50 }) } else all.push({ u: mid, w: wide / 2 - gap / 2, y0: low, y1: high, seed })
      u += wide
    }
    for (let from = 0; from < all.length; from += 7) {
      const some = all.slice(from, from + 7), mid = some[Math.floor(some.length / 2)]!, o = at(mid.u, (FLOOR + TOP) / 2)
      once(site, `coop.${id}${from}`, o, 0, Math.PI / 2, (s) => {
        for (const { u, w, y0, y1, seed } of some) {
          const f = up(at(u, (y0 + y1) / 2, 0.24 + 0.05 * dice(seed + 1)), out)
          board(s, f, { half: [(y1 - y0) / 2, 0.19, w], seed, red, foot: 1, every: 1.25 })
          for (const y of [FLOOR + 0.6, TOP - 1.2]) if (y > y0 + 0.4 && y < y1 - 0.4) nails(s, f, y - (y0 + y1) / 2, 0.19, w, seed + y)
        }
      }, { seen: 700, plain: 120, far: (s) => { for (const { u, w, y0, y1, seed } of some) board(s, up(at(u, (y0 + y1) / 2, 0.24), out), { half: [(y1 - y0) / 2, 0.19, w], seed, red, foot: 1, every: 4, across: 2 }) } })
      yield
    }
    // What holds them inside: a rail below, one above.
    for (const y of [FLOOR + 0.6, TOP - 1.2]) for (const [u0, u1] of clear(long, holes, y)) {
      const [p, r] = [at(u0, y, -0.42), at(u1, y, -0.42)], w = between(p, r)
      once(site, `coop.${id}.rail${y}${u0}`, w.f.o, w.yaw, w.roll, (s) => hewn(s, w.f, { half: [w.half, 0.42, 0.4], c: each(HONEY, y + q), seed: y + q, e: 0.08, every: 6 }), { seen: 160 })
    }
    // One bumps into it, and not where it is open.
    site.draw((s) => {
      const parts: Hole[] = []
      let u = 0
      for (const [u0, u1, y0, y1] of holes) { parts.push([u, u0, FLOOR - 1.2, 0], [u0, u1, FLOOR - 1.2, y0], [u0, u1, y1, 0]); u = u1 }
      parts.push([u, long, FLOOR - 1.2, 0])
      for (const [u0, u1, y0, y1] of parts) for (let k = u0; k < u1 - 0.01; k = Math.min(u1, k + 3.3)) {
        const e = Math.min(u1, k + 3.3), p = at((k + e) / 2, 0), high = y1 || top(p[0], p[2])
        if (high > y0 + 0.05) box(s, { o: at((k + e) / 2, (y0 + high) / 2, 0.05), x: go, y: [0, 1, 0], z: out }, [(e - k) / 2, (high - y0) / 2, 0.42], GREY)
      }
    }, wall)
    yield
  }
  // Four posts in the corners, and a board round the hatch and the window that hands have worn smooth.
  site.draw((s) => {
    for (const [i, [x, z]] of ([[WEST, SOUTH], [EAST, SOUTH], [WEST, NORTH], [EAST, NORTH]] as const).entries()) hewn(s, { o: [x + (x < X ? 0.35 : -0.35), (FLOOR + TOP) / 2 - 0.6, z + (z < Z ? 0.35 : -0.35)], x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] }, { half: [(TOP - FLOOR) / 2 + 0.7, 0.62, 0.62], c: each(GREY, i + 70), seed: i + 71, e: 0.12 })
    const frame = (o: V3, x: V3, out: V3, long: number, seed: number): void => board(s, { o, x, y: out, z: [x[1] * out[2] - x[2] * out[1], x[2] * out[0] - x[0] * out[2], x[0] * out[1] - x[1] * out[0]] }, { half: [long, 0.16, 0.42], seed, red: 0.35, every: 1.6 })
    const S: V3 = [0, 0, 1], E: V3 = [1, 0, 0], U: V3 = [0, 1, 0], h = FLOOR + HATCH.high
    for (const k of [-1, 1]) frame([HATCH.x + k * (HATCH.half + 0.36), FLOOR + HATCH.high / 2 - 0.2, SOUTH + 0.58], U, S, HATCH.high / 2 + 0.6, 400 + k)
    frame([HATCH.x + 0.1, h + 0.36, SOUTH + 0.62], E, S, HATCH.half + 1.1, 404)
    for (const k of [-1, 1]) frame([EAST + 0.58, (WINDOW.sill + WINDOW.top) / 2, WINDOW.z + k * (WINDOW.half + 0.36)], U, E, (WINDOW.top - WINDOW.sill) / 2 + 0.7, 410 + k)
    frame([EAST + 0.62, WINDOW.top + 0.36, WINDOW.z], [0, 0, -1], E, WINDOW.half + 1.1, 413)
  }, { floor: 'wood', seen: 420 })
  // The slide of the hatch, pulled up on its string; and the shutter of the window, which hangs on one hinge.
  once(site, 'coop.slide', [HATCH.x, FLOOR + HATCH.high + 0.7, SOUTH + 0.95], 0, Math.PI / 2, (s) => { for (const k of [-1, 0, 1]) board(s, up([HATCH.x + k * 2.02, FLOOR + HATCH.high + 0.62 + 0.06 * k, SOUTH + 0.9], [0, 0, 1]), { half: [1.15, 0.13, 0.98], seed: 420 + k, red: 0.75, foot: 0.6 }) }, { seen: 300 })
  const hang = turned([EAST + 1, WINDOW.sill + 3.2, WINDOW.z - WINDOW.half - 3.3], 0, 0, 0), t = 0.2, ax: V3 = [0.12, Math.cos(t), Math.sin(t)]
  once(site, 'coop.shutter', hang.o, 0, Math.PI / 2, (s) => {
    const x = unit(ax), y: V3 = unit([1, -0.12 / 1, 0]), z: V3 = unit([x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]])
    for (const k of [-1, 0, 1]) board(s, { o: add(hang.o, z, k * 1.95), x, y, z }, { half: [3.7, 0.15, 0.94], seed: 430 + k, red: 0.7 })
    for (const k of [-1, 1]) board(s, { o: add(add(hang.o, x, k * 2.3), y, 0.28), x: z, y, z: mul(x, -1) }, { half: [2.7, 0.14, 0.5], seed: 434 + k, red: 0.6 })
  }, { seen: 300 })
}
/** The stretches of a wall that nothing has cut through at a height. */
function clear(long: number, holes: readonly Hole[], y: number): [number, number][] {
  const out: [number, number][] = []
  let from = 0.7
  for (const [u0, u1, y0, y1] of holes) if (y > y0 - 0.5 && y < y1 + 0.5) { out.push([from, u0]); from = u1 }
  out.push([from, long - 0.7])
  return out.filter(([a, b]) => b - a > 0.5)
}

const COURSE = 3.7, SLOPE = ROOF.half * Math.hypot(1, ROOF.fall)
const holed = (x: number, z: number, by = 0): boolean => x > HOLE.x0 - by && x < HOLE.x1 + by && z > HOLE.z0 - by && z < HOLE.z1 + by
/** Three planes of shingles: the two of the house, and the little one under the window. `down`: which way it falls. */
interface Plane { id: string; o: V3; down: V3; across: V3; pitch: number; long: number; half: number; south: boolean; gone?(x: number, z: number): boolean; seed: number }
const deg = (LID.y0 - LID.y1) / (LID.x1 - LID.x0)
const PLANES: readonly Plane[] = [
  { id: 'south', o: [X, ROOF.ridge, Z], down: [0, 0, 1], across: [-1, 0, 0], pitch: PITCH, long: SLOPE, half: (ROOF.east - ROOF.west) / 2, south: true, gone: (x, z) => holed(x, z, -0.2), seed: 1 },
  { id: 'north', o: [X, ROOF.ridge, Z], down: [0, 0, -1], across: [1, 0, 0], pitch: PITCH, long: SLOPE, half: (ROOF.east - ROOF.west) / 2, south: false, seed: 2 },
  { id: 'lid', o: [LID.x0 + 0.4, LID.y0 - 0.15, (LID.z0 + LID.z1) / 2], down: [1, 0, 0], across: [0, 0, 1], pitch: Math.atan(deg), long: (LID.x1 - LID.x0 - 0.2) * Math.hypot(1, deg), half: (LID.z1 - LID.z0) / 2, south: true, seed: 3 },
]
function* roofs(site: Site): Generator<void, void, void> {
  for (const { id, o, down, across, pitch, long, half, south, gone, seed } of PLANES) {
    const [c, n] = [Math.cos(pitch), Math.sin(pitch)], f: Frame = { o, x: [down[0] * c, -n, down[2] * c], y: [down[0] * n, c, down[2] * n], z: across }
    const list: { u: number; w: number; wide: number; seed: number; tint: RGB; curl: number; skew: number }[] = []
    for (let row = 0, u = long + 0.5; u > 1; row++, u -= COURSE) for (let w = -half - 0.2 - dice(row * 7 + seed), i = 0; w < half + 0.2; i++) {
      const k = seed * 1000 + row * 61 + i, wide = 1.5 + 1.5 * dice(k), mid = w + wide / 2, p = place(f, [u - 1.6, 0, mid])
      w += wide
      if (gone?.(p[0], p[2])) continue
      const near = gone?.(p[0] + 2 * (dice(k) - 0.5), p[2] + 2 * (dice(k + 1) - 0.5)), wet = Math.max(0, blots(p[0] / 8 + seed * 5, p[2] / 8, 71) - (south ? 0.35 : 0.05)) * 1.6
      const old = mix3(SILVER, south ? [0.5, 0.44, 0.36] : [0.37, 0.36, 0.3], 0.5 + 0.5 * blots(p[0] / 11, p[2] / 11, 72))
      list.push({ u: u + 0.5 * (dice(k + 2) - 0.5), w: mid, wide: wide - 0.08 - 0.14 * dice(k + 3), seed: k, tint: paler(mix3(old, [0.26, 0.31, 0.14], Math.min(0.7, wet)), 0.84 + 0.3 * dice(k + 4)), curl: 0.09 * dice(k + 5) ** 2 + (dice(k + 6) > 0.93 ? 0.25 : 0), skew: (near ? 0.35 : 0.06) * (dice(k + 7) - 0.5) })
    }
    // Not smaller than that: what is smaller than a house goes when it is before him (draw/way.ts), and the laths had lain bare.
    const patch = 2, wide = (half * 2 + 1) / patch
    for (let i = 0; i < patch; i++) {
      const some = list.filter((t) => Math.min(patch - 1, Math.max(0, Math.floor((t.w + half + 0.5) / wide))) === i)
      const o_: V3 = place(f, [long / 2, 0.5, (i + 0.5) * wide - half]), yaw = Math.atan2(-down[2], down[0])
      once(site, `coop.roof.${id}${i}`, o_, yaw, -pitch, (s) => some.forEach((t) => shingle(s, f, t, 4)), { seen: 900, plain: 80, far: (s) => some.forEach((t) => shingle(s, f, t, 1)) })
      yield
    }
    // The laths they are nailed to, and rafters: from inside one sees them, and the day between.
    once(site, `coop.laths.${id}`, place(f, [long / 2, -0.4, 0]), Math.atan2(-across[2], across[0]), 0, (s) => {
      for (let i = 0, u = 0.5; u < long; i++, u += 1.85) for (const [a, b] of pieces(-half + 0.2, half - 0.2, (w) => { const p = place(f, [u, 0, w]); return !!gone?.(p[0], p[2]) })) {
        const t = [a, b].map((w, k) => w + (Math.abs(w) < half - 0.5 ? 0.9 * (dice(i * 5 + k + a) - 0.3) * (k ? 1 : -1) * -1 : 0)) as [number, number]
        board(s, { o: place(f, [u, -0.02, (t[0] + t[1]) / 2]), x: f.z, y: f.y, z: mul(f.x, -1) }, { half: [(t[1] - t[0]) / 2, 0.13, id === 'lid' ? 0.9 : 0.68], seed: i + seed * 40, c: mix3(HONEY, GREY, 0.45), every: 6, across: 2, ragged: 0.5 })
      }
    }, { seen: 500 })
    once(site, `coop.rafters.${id}`, place(f, [long / 2, -0.6, 0]), Math.atan2(-down[2], down[0]), -pitch, (s) => {
      const n = id === 'lid' ? 4 : 7
      for (let i = 0; i < n; i++) { const w = -half + 1.4 + ((half * 2 - 2.8) * i) / (n - 1), p = place(f, [6, 0, w]); if (gone && p[0] > HOLE.x0 + 1 && p[0] < HOLE.x1 - 1) { for (const [a, b] of [[0.2, 1], [HOLE.z1 - Z + 1.6, long - 0.5]] as const) hewn(s, { o: place(f, [(a + b) / 2, -0.62, w]), x: f.x, y: f.y, z: f.z }, { half: [(b - a) / 2, 0.45, 0.42], c: each(HONEY, i), seed: i + 9, ragged: 1.4, end: [0.62, 0.5, 0.34] }); continue }
        hewn(s, { o: place(f, [long / 2, -0.62, w]), x: f.x, y: f.y, z: f.z }, { half: [long / 2 - 0.1, 0.45, 0.42], c: each(mix3(HONEY, GREY, 0.3), i + 20), seed: i + 9, every: 7 }) }
    }, { seen: 400 })
    // A stone here and there keeps the shingles down, and moss has found it.
    const stones = Array.from({ length: id === 'lid' ? 3 : 7 }, (_, i) => place(f, [long * (0.5 + 0.42 * dice(i + seed * 9)), 0.95, -half + 1.5 + (half * 2 - 3) * ((i + 0.3 + 0.4 * dice(i + seed)) / (id === 'lid' ? 3 : 7))])).filter((p) => !holed(p[0], p[2], 2.5) && (id !== 'lid' || Math.abs(p[2] - WINDOW.z) > 4) && !CLIMB.some((q) => Math.hypot(q[0] - p[0], q[2] - p[2]) < 3.4))
    site.draw((s) => stones.forEach((p, i) => stone(s, { ...f, o: p }, [1 + 0.4 * dice(i), 0.65, 0.95], each(mix3(ROCK, WARM, dice(i + 5)), i), i + seed * 20, { fine: 11 })), { solid: true, floor: 'stone', seen: 420 })
    site.draw((s) => { for (let i = 0; i < 26; i++) { const p = place(f, [long * (0.15 + 0.85 * dice(i * 3 + seed)), 0.58, half * (2 * dice(i * 5 + seed) - 1)]); if (blots(p[0] / 8 + seed * 5, p[2] / 8, 71) > (south ? 0.3 : -0.1) && !holed(p[0], p[2], 0.6)) for (const q of [0, 1, 2]) moss(s, { ...f, o: add(add(p, f.x, 0.8 * (dice(i * 3 + q) - 0.5)), f.z, 1.1 * (dice(i * 5 + q) - 0.5)) }, 0.35 + 0.45 * dice(i + q * 3), 0.16 + 0.14 * dice(i + 7 + q), i * 3 + q, each(paler(MOSS, 0.55), i + q, 0.3)) } }, { seen: 260 })
    yield
  }
  // Along the ridge two boards, one over the other: the cock's own street. A pole lies on each side of it and holds the uppermost shingles down.
  once(site, 'coop.ridge', [X, ROOF.ridge + 0.4, Z], 0, 0, (s) => {
    const half = (ROOF.east - ROOF.west) / 2 + 0.8, n = 5
    for (const k of [1, -1]) for (let i = 0; i < n; i++) { const l = half / n, t = 0.16; board(s, { o: [X - half + l * (2 * i + 1) + 0.3 * (dice(i + k) - 0.5), ROOF.ridge + RIDGE - 0.24 - (k > 0 ? 0 : 0.07) + 0.03 * dice(i), Z + k * 0.76], x: [1, 0, 0], y: [0, Math.cos(t), k * Math.sin(t)], z: [0, -k * Math.sin(t), Math.cos(t)] }, { half: [l + 0.25, 0.15, 0.86], seed: 540 + i * 2 + (k > 0 ? 0 : 1), c: mix3(SILVER, GREY, 0.3), every: 1.8, ragged: 0.4 }) }
  }, { seen: 700 })
  for (const [i, [x0, x1, k]] of POLES.entries()) {
    const z = Z + k * POLE.off, y = ROOF.ridge + RIDGE + 0.12, w = between([x0, y, z], [x1, y + 0.04, z])
    // Pegs driven through the shingles hold it, a hand over the boards.
    site.draw((s) => { const n = Math.max(2, Math.round((x1 - x0) / 6)); for (let q = 0; q < n; q++) { const x = x0 + 1 + ((x1 - x0 - 2) * q) / (n - 1), lean = 0.16 * (dice(q + i * 7) - 0.5); hewn(s, { o: [x, y - 0.35, z + k * 0.42], x: unit([lean, 1, 0]), y: unit([1, -lean, 0]), z: [0, 0, -1] }, { half: [0.95, 0.2, 0.2], c: each(HONEY, q + i), seed: q + i * 9 + 190, e: 0.05, every: 1.9 }) } }, { seen: 260 })
    once(site, `coop.pole${i}`, w.f.o, w.yaw, w.roll, (s) => pole(s, w.f, { half: w.half, r: [POLE.r, POLE.r * 0.8], c: each(GREY, i + 44), seed: 180 + i, crook: 0.14, knots: 7, every: 3 }), { solid: true, floor: 'wood', seen: 600 })
  }
  solids(site)
}
const pieces = (from: number, to: number, gone: (w: number) => boolean): [number, number][] => {
  const out: [number, number][] = []
  let start: number | null = null
  for (let w = from; w <= to; w += 0.5) { if (gone(w)) { if (start !== null) out.push([start, w - 0.5]); start = null } else start ??= w }
  if (start !== null) out.push([start, to])
  return out.filter(([a, b]) => b - a > 0.8)
}
function shingle(s: Sink, f: Frame, { u, w, wide, seed, tint, curl, skew }: { u: number; w: number; wide: number; seed: number; tint: RGB; curl: number; skew: number }, cols: number): void {
  const long = 6.2 + 0.8 * dice(seed + 9), thick = 0.15 + 0.1 * dice(seed + 8), [c, n] = [Math.cos(skew), Math.sin(skew)]
  const rows = (cols > 1 ? [0, 0.6, 1] : [0, 1]).map((v): V3[] => {
    const x = Math.max((v - 1) * long, 0.12 - u), base = 0.05 + 0.36 * v, last = v === 1 // the uppermost end at the ridge
    const top = Array.from({ length: cols + 1 }, (_, j): V3 => { const a = (0.5 - j / cols) * wide, q = a / wide; return [x + (last ? 0.16 * (dice(seed + j * 3) - 0.6) : 0), base + thick + curl * (4 * q * q + v * v * 0.8) + 0.04 * hills(q * 5 + seed, v * 2 + seed * 0.3, 41), a] })
    return [...top, [x, base - 0.02, -wide / 2] as V3, [x, base - 0.02, wide / 2] as V3].map(([p, y, a]): V3 => place(f, [u + p * c - a * n, y, w + a * c + p * n]))
  })
  skin(s, rows, (_, j) => (j < cols ? tint : paler(tint, 0.75)), ALP.shingle)
  cap(s, rows.at(-1)!, f.x, paler(tint, 0.5), ALP.shingle)
}
/** What one rolls on up there. */
function solids(site: Site): void {
  const at = (x: number, z: number, y = 0): V3 => [x, roofAt(z) + y, z]
  site.draw((s) => {
    const { west: w, east: e, half: h, lies: l } = ROOF
    const plane = (k: 1 | -1, x0: number, x1: number, d0: number, d1: number): void => {
      const [z0, z1] = [Z + k * d0, Z + k * d1], n: V3 = unit([0, 1, k * ROOF.fall]), q = (x: number, z: number, y: number): V3 => at(x, z, y)
      for (let x = x0; x < x1 - 0.01; x += 9) { const r = Math.min(x1, x + 9); s.quad(q(x, z1, l), q(r, z1, l), q(r, z0, l), q(x, z0, l), n, GREY, 0); s.quad(q(x, z0, -0.7), q(r, z0, -0.7), q(r, z1, -0.7), q(x, z1, -0.7), mul(n, -1), GREY, 0) }
      s.quad(q(x0, z1, -0.7), q(x1, z1, -0.7), q(x1, z1, l), q(x0, z1, l), [0, 0, k], GREY, 0)
    }
    plane(-1, w, e, 0, h)
    // Round the hole.
    const [a, b] = [HOLE.z0 - Z, HOLE.z1 - Z]
    plane(1, w, HOLE.x0, 0, h)
    plane(1, HOLE.x1, e, 0, h)
    plane(1, HOLE.x0, HOLE.x1, 0, a)
    plane(1, HOLE.x0, HOLE.x1, b, h)
    for (const x of [w, e]) for (const k of [1, -1]) s.quad(at(x, Z, -0.7), at(x, Z + k * h, -0.7), at(x, Z + k * h, l), at(x, Z, l), [x === w ? -1 : 1, 0, 0], GREY, 0)
    // The log on the ridge: flat enough to roll on, and round enough to roll off.
    const y = ROOF.ridge + RIDGE, r = (ROOF.east - ROOF.west) / 2 + 0.8
    const broad = RIDGE_HALF
    s.quad([X - r, y, Z + broad], [X + r, y, Z + broad], [X + r, y, Z - broad], [X - r, y, Z - broad], [0, 1, 0], GREY, 0)
    for (const k of [1, -1]) s.quad([X - r, y, Z + k * broad], [X + r, y, Z + k * broad], [X + r, y - 0.95, Z + k * 2.5], [X - r, y - 0.95, Z + k * 2.5], unit([0, 1, k * 0.95]), GREY, 0)
  }, { solid: 'only', floor: 'wood' })
  site.draw((s) => {
    const { x0, x1, z0, z1 } = LID, l = 0.45, n: V3 = unit([deg, 1, 0])
    s.quad([x0, lidAt(x0) + l, z1], [x1, lidAt(x1) + l, z1], [x1, lidAt(x1) + l, z0], [x0, lidAt(x0) + l, z0], n, GREY, 0)
    s.quad([x0, lidAt(x0) - 0.7, z0], [x1, lidAt(x1) - 0.7, z0], [x1, lidAt(x1) - 0.7, z1], [x0, lidAt(x0) - 0.7, z1], mul(n, -1), GREY, 0)
    s.quad([x1, lidAt(x1) + l, z1], [x1, lidAt(x1) - 0.7, z1], [x1, lidAt(x1) - 0.7, z0], [x1, lidAt(x1) + l, z0], [1, 0, 0], GREY, 0)
    for (const [z, k] of [[z0, -1], [z1, 1]] as const) s.quad([x0, lidAt(x0) - 0.7, z], [x1, lidAt(x1) - 0.7, z], [x1, lidAt(x1) + l, z], [x0, lidAt(x0) + l, z], [0, 0, k], GREY, 0)
  }, { solid: 'only', floor: 'wood' })
}

/** The ladder: one board, as wide as a hen, with slats that claws have worn thin in the middle. */
function ladder(site: Site): void {
  const [a, b] = LADDER, w = between(a, b), { f, half } = w
  once(site, 'coop.ladder', f.o, w.yaw, w.roll, (s) => {
    board(s, { ...f, o: add(f.o, f.y, -0.22) }, { half: [half, 0.22, LADDER_HALF], seed: 501, c: mix3(SILVER, HONEY, 0.25), every: 1.1, across: 6, cup: -0.04, ragged: 0.3 })
    for (let i = 0; i < 13; i++) {
      const x = -half + 1.1 + (i * (half * 2 - 2.2)) / 12, skew = 0.07 * (dice(i + 3) - 0.5), go: V3 = unit(add(f.z, f.x, skew)), out = LADDER_HALF + 0.25 * dice(i)
      // Worn in its middle, there where they set their feet.
      const n = 8, rows = Array.from({ length: n + 1 }, (_, k): V3[] => { const u = (k / n) * 2 - 1, wear = 0.16 * Math.exp(-((Math.abs(u) - 0.32) ** 2) / 0.05), h = 0.3 - wear, o = add(add(f.o, f.x, x), go, u * out); return ([[-0.26, 0], [-0.2, h], [0.2, h], [0.26, 0]] as const).map(([p, q]) => add(add(o, f.x, p), f.y, q)) })
      if (i === 4) continue
      skin(s, rows.map((r) => [...r].reverse()), each(mix3(SILVER, HONEY, 0.45), i + 30, 0.2), ALP.board)
      for (const [r, k] of [[rows[0]!, -1], [rows[n]!, 1]] as const) cap(s, k > 0 ? [...r].reverse() : r, mul(go, k), CUT, ALP.cut)
      nails(s, { o: add(add(f.o, f.x, x), f.y, 0.24), x: go, y: f.y, z: mul(f.x, -1) }, 0, 0, 0.2, i)
    }
  }, { seen: 420 })
  // Rolled over it is a drum, but smooth: the slats are heard and seen, and nobody is stopped by one.
  site.draw((s) => {
    const p = (x: number, y: number, z: number): V3 => place(f, [x, y, z]), h = LADDER_HALF + 0.1, l = half + 0.35
    s.quad(p(-l, 0.1, h), p(l, 0.1, h), p(l, 0.1, -h), p(-l, 0.1, -h), f.y, GREY, 0)
    s.quad(p(-l, -0.45, -h), p(l, -0.45, -h), p(l, -0.45, h), p(-l, -0.45, h), mul(f.y, -1), GREY, 0)
    for (const k of [1, -1]) s.quad(p(-l, -0.45, h * k), p(l, -0.45, h * k), p(l, 0.1, h * k), p(-l, 0.1, h * k), mul(f.z, k), GREY, 0)
  }, { solid: 'only', floor: 'wood' })
  // It stands on a flat stone, and a trestle holds it in its middle.
  site.draw((s) => stone(s, turned([a[0] + 0.2, GROUND + 0.05, a[2] + 0.6], 0.4), [3.4, 0.62, 2.2], each(WARM, 3), 77, { fine: 14, square: 0.3 }), { solid: true, floor: 'stone', seen: 300 })
  for (const k of [-1, 1]) { const o = add(f.o, f.x, 3), q: V3 = [o[0] + k * 1.5, o[1] - 0.6, o[2]], g: V3 = [o[0] + k * 2.7, site.land(o[0] + k * 2.7, o[2]) - 0.3, o[2] + 0.5 * k], t = between(g, q, [0, 0, 1]); once(site, `coop.leg${k}`, t.f.o, t.yaw, t.roll, (s) => pole(s, t.f, { half: t.half, r: [0.42, 0.34], c: each(GREY, k + 9), seed: k + 80, sides: 8, knots: 3 }), { solid: true, seen: 260 }) }
}

/** In there: the perch that has come down, two that have not, and the young spruce. */
function* perches(site: Site): Generator<void, void, void> {
  const lay = (id: string, a: V3, b: V3, r: readonly [number, number], wide: number, how: { c: RGB; knots: number; crook?: number; stuff?: number; seed: number }): void => {
    const w = between(a, b)
    once(site, `coop.${id}`, w.f.o, w.yaw, w.roll, (s) => pole(s, w.f, { half: w.half, r, sides: 10, every: 1.8, crook: 0.12, ...how }), { seen: 420 })
    // Its top as one rolls on it.
    site.draw((s) => { const p = (x: number, y: number, z: number): V3 => place(w.f, [x, y, z]), l = w.half + 0.2; for (const q of [0]) { const [y0, y1] = [r[0] - 0.05, r[1] - 0.05]; s.quad(p(-l, y0, wide + q), p(l, y1, wide), p(l, y1, -wide), p(-l, y0, -wide), w.f.y, GREY, 0); for (const k of [1, -1]) s.quad(p(-l, y0, wide * k), p(l, y1, wide * k), p(l, y1 - 0.8, wide * k), p(-l, y0 - 0.8, wide * k), mul(w.f.z, k), GREY, 0); s.quad(p(-l, y0 - 0.8, -wide), p(l, y1 - 0.8, -wide), p(l, y1 - 0.8, wide), p(-l, y0 - 0.8, wide), mul(w.f.y, -1), GREY, 0) } }, { solid: 'only', floor: 'wood' })
  }
  const worn: RGB = [0.5, 0.41, 0.3]
  lay('perch', sub(PERCH[0], [0, 0.5, 0]), sub(PERCH[1], [0, 0.5, 0]), [0.52, 0.5], 0.55, { c: worn, knots: 6, seed: 120 })
  lay('perch2', [WEST + 0.6, 39.6, 75.4], [EAST - 0.6, 39.5, 75.2], [0.5, 0.46], 0.5, { c: paler(worn, 0.9), knots: 7, seed: 121 })
  yield
  lay('trunk', TRUNK[0], add(TRUNK[1], unit(sub(TRUNK[1], TRUNK[0])), 0.8), [0.95, 0.74], 0.75, { c: [0.33, 0.24, 0.17], knots: 13, crook: 0.18, stuff: ALP.bark, seed: 122 })
}

/** Two planks that somebody has left there, and what holds the longer one in its middle. */
function planks(site: Site): void {
  for (const [i, [a, b]] of PLANKS.entries()) {
    const w = between(a, b), { f, half } = w, p = (x: number, y: number, z: number): V3 => place(f, [x, y, z]), h = PLANK_HALF, l = half + 0.5
    once(site, `coop.plank${i}`, f.o, w.yaw, w.roll, (s) => {
      board(s, { ...f, o: add(f.o, f.y, -0.17) }, { half: [half + 0.4, 0.2, h], seed: 520 + i, c: mix3(SILVER, HONEY, 0.3 + 0.2 * i), every: 1.3, across: 5, cup: -0.03, ragged: 0.35 })
      // A lath across it here and there, so that a boot holds.
      for (let k = 1; k < 7; k++) board(s, { o: p(-half + (half * 2 * k) / 7 + 0.4 * dice(k + i), 0.08, 0.1 * (dice(k) - 0.5)), x: f.z, y: f.y, z: mul(f.x, -1) }, { half: [h * 0.92, 0.07, 0.24], seed: 530 + k + i * 9, c: HONEY, across: 2 })
    }, { seen: 500 })
    site.draw((s) => {
      s.quad(p(-l, 0.08, h), p(l, 0.08, h), p(l, 0.08, -h), p(-l, 0.08, -h), f.y, GREY, 0)
      s.quad(p(-l, -0.4, -h), p(l, -0.4, -h), p(l, -0.4, h), p(-l, -0.4, h), mul(f.y, -1), GREY, 0)
      for (const k of [1, -1]) s.quad(p(-l, -0.4, h * k), p(l, -0.4, h * k), p(l, 0.08, h * k), p(-l, 0.08, h * k), mul(f.z, k), GREY, 0)
    }, { solid: 'only', floor: 'wood' })
    if (i) continue
    for (const k of [-1, 1]) for (const e of [1, -1]) { const o = p(1.5 + e * 0.9, -0.5, k * 0.5), g = p(1.5 + e * 2.2, 0, k * 2.4), t = between([g[0], site.land(g[0], g[2]) - 0.3, g[2]], o, [0, 0, 1]); if (e < 0 && k > 0) continue; once(site, `coop.horse${k}${e}`, t.f.o, t.yaw, t.roll, (s) => pole(s, t.f, { half: t.half + 0.4, r: [0.34, 0.28], c: each(GREY, k * 3 + e + 9), seed: k * 5 + e + 170, sides: 7, knots: 3 }), { seen: 300 }) }
  }
}

/** What the bell hangs from: a post at the end of the ridge, grown crooked, and an arm of it over the gable. */
function gallows(site: Site): void {
  const x = ROOF.west + 1.4, z = Z - 2.9, foot: V3 = [x, roofAt(z) - 0.6, z], head: V3 = [x - 0.5, BELL[1] + 1.1, z + 0.4], w = between(foot, head, [0, 0, 1])
  once(site, 'coop.gallows', w.f.o, w.yaw, w.roll, (s) => pole(s, w.f, { half: w.half, r: [0.5, 0.36], c: each(SILVER, 61), seed: 196, crook: 0.3, knots: 5, every: 1.4 }), { solid: true, floor: 'wood', seen: 600 })
  const from: V3 = [head[0], head[1] - 0.7, head[2]], to: V3 = [BELL[0] - 0.7, BELL[1] + 0.32, BELL[2] + 0.55], arm = between(add(from, unit(sub(to, from)), -0.9), to), low: V3 = [x - 0.2, BELL[1] - 2.2, z + 0.15], stay = between(low, mix3(from, to, 0.62))
  once(site, 'coop.arm', arm.f.o, arm.yaw, arm.roll, (s) => pole(s, arm.f, { half: arm.half, r: [0.34, 0.26], c: each(GREY, 62), seed: 197, crook: 0.12, knots: 3, every: 1.2 }), { seen: 600 })
  once(site, 'coop.stay', stay.f.o, stay.yaw, stay.roll, (s) => pole(s, stay.f, { half: stay.half, r: [0.2, 0.18], c: each(HONEY, 63), seed: 198, crook: 0.08, knots: 2, sides: 7 }), { seen: 400 })
}

export function* house(site: Site): Generator<void, void, void> {
  yield* under(site)
  yield* walls(site)
  yield* roofs(site)
  ladder(site)
  planks(site)
  gallows(site)
  yield* perches(site)
  // Two posts carry the little roof, and a beam lies on them.
  for (const [i, z] of [LID.z0 + 1.5, LID.z1 - 1.5, 83.4].entries()) { const x = LID.x1 - 1.1, a: V3 = [x + 0.2, site.land(x, z) - 0.4, z + 0.3 * (i - 0.5)], b: V3 = [x, lidAt(x) - 2, z], w = between(a, b, [0, 0, 1]); once(site, `coop.stand${i}`, w.f.o, w.yaw, w.roll, (s) => pole(s, w.f, { half: w.half, r: [0.72, 0.56], c: each(SILVER, i + 4), seed: i + 130, knots: 6 }), { solid: true, floor: 'wood', seen: 420 }) }
  once(site, 'coop.plate', [LID.x1 - 1.1, lidAt(LID.x1 - 1.1) - 1.6, (LID.z0 + LID.z1) / 2], Math.PI / 2, 0, (s) => hewn(s, { o: [LID.x1 - 1.1, lidAt(LID.x1 - 1.1) - 1.55, (LID.z0 + LID.z1) / 2], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, { half: [(LID.z1 - LID.z0) / 2, 0.5, 0.5], c: each(GREY, 8), seed: 133 }), { seen: 420 })
  void rise
  void DARK
}
