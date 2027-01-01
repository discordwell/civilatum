import { add, cross, dice, mix3, mul, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { each, HONEY, hewn, once, paler, place, skin } from '../hut/timber'
import { BALE, HEAP, HOUSE, NESTS, NEST_Z, STREWN, SWEPT, TRUNK } from './plan'
import { board, tinted } from './boards'

// Straw: it is what this place is made of. A stalk is as long as he is high; a tuft is a few dozen of them, and there are nine kinds of tuft.

export const GOLD: RGB = [0.72, 0.54, 0.25], PALE: RGB = [0.8, 0.68, 0.42], OLD: RGB = [0.5, 0.38, 0.2]
const tone = (n: number): RGB => paler(mix3(mix3(GOLD, PALE, dice(n * 3.1)), OLD, 0.45 * dice(n * 1.7) ** 2), 0.8 + 0.35 * dice(n * 2.3))

/** One stalk along a line of three points: hollow, a little flat, with a knot in it. */
export function stalk(s: Sink, a: V3, b: V3, c: V3, r: number, tint: RGB): void {
  const pts = [a, b, c], side = unit(cross(add(c, a, -1), [0.13, 0.97, 0.21])), out = unit(cross(side, add(c, a, -1)))
  const rows = pts.map((p, i) => [0, 1, 2].map((k): V3 => { const q = (k / 3) * Math.PI * 2 + 0.5, w = r * (i === 1 ? 1.12 : 0.92); return add(add(p, side, Math.cos(q) * w), out, Math.sin(q) * w) }))
  skin(s, rows, tint, ALP.straw)
}
type Lie = (i: number) => { o: V3; go: V3; long: number; bend: number }
const bundle = (s: Sink, n: number, seed: number, lie: Lie, r = 0.062): void => {
  for (let i = 0; i < n; i++) {
    const { o, go, long, bend } = lie(i), g = unit(go), k = seed * 97 + i, mid = add(add(o, g, long * (0.35 + 0.3 * dice(k))), [0, 1, 0], bend)
    stalk(s, o, mid, add(add(o, g, long), [0.3 * (dice(k + 1) - 0.5), -bend * 0.6, 0.3 * (dice(k + 2) - 0.5)]), r * (0.75 + 0.5 * dice(k + 3)), tone(k))
  }
}
/**
 * Flat on the ground, thrown down any way. Feet have gone over it for a year: most of it is pressed into what lies below it up to half of itself, and none stands so high that it would go through his wheel (an art director, 2027-01-01).
 */
const flat = (n: number, wide: number, seed: number): Prop => ({
  id: `hens.straw.flat${seed}`, plain: 34, seen: 150,
  draw: (s) => bundle(s, n, seed, (i) => { const q = dice(seed * 7 + i) * Math.PI * 2, d = wide * Math.sqrt(dice(seed * 11 + i)), a = dice(seed * 13 + i) * Math.PI, l = 1.2 + 3 * dice(seed * 5 + i); return { o: [Math.cos(q) * d - Math.cos(a) * l / 2, 0.09 * dice(seed * 17 + i) - 0.03, Math.sin(q) * d - Math.sin(a) * l / 2], go: [Math.cos(a), 0.016 * (dice(i + 3) - 0.5), Math.sin(a)], long: l, bend: 0.02 } }, 0.055),
  far: (s) => bundle(s, Math.ceil(n / 4), seed, (i) => { const a = dice(seed * 13 + i) * Math.PI, d = wide * dice(seed * 11 + i); return { o: [Math.cos(a * 3) * d, 0.04, Math.sin(a * 3) * d], go: [Math.cos(a), 0, Math.sin(a)], long: 3, bend: 0.02 } }, 0.12),
})
/** As it lies on a heap: mostly along it, some of them standing off. */
const shock = (n: number, wide: number, seed: number): Prop => ({
  id: `hens.straw.shock${seed}`, plain: 46, seen: 260,
  draw: (s) => bundle(s, n, seed, (i) => { const q = dice(seed * 7 + i) * Math.PI * 2, d = wide * Math.sqrt(dice(seed * 11 + i)), a = dice(seed * 13 + i) * Math.PI * 2, l = 1.8 + 3 * dice(seed * 5 + i), up = dice(seed * 3 + i) ** 3; return { o: [Math.cos(q) * d, -0.15 + 0.35 * dice(i + seed), Math.sin(q) * d], go: [Math.cos(a), 0.08 + 0.95 * up, Math.sin(a)], long: l * (1 - 0.3 * up), bend: 0.16 } }),
  far: (s) => bundle(s, Math.ceil(n / 4), seed, (i) => { const a = i * 2.4, d = wide * dice(seed * 11 + i); return { o: [Math.cos(a) * d, 0, Math.sin(a) * d], go: [Math.cos(a * 1.7), 0.2 + 0.6 * dice(i) ** 2, Math.sin(a * 1.7)], long: 3, bend: 0.2 } }, 0.15),
})
export const FLAT: readonly Prop[] = [1, 2, 3].map((n) => flat(15, 3.3, n))
export const SHOCK: readonly Prop[] = [4, 5, 6, 7].map((n) => shock(44, 1.9, n))

/** How high a heap is there, over the ground: loose and lumpy, and it runs out thinly. */
const mound = (h: { x: number; z: number; rx: number; rz: number; high: number }, x: number, z: number): number => {
  const d = Math.hypot((x - h.x) / h.rx, (z - h.z) / h.rz) * (1 + 0.12 * hills(x / 4, z / 4, 81))
  return d >= 1 ? 0 : h.high * (1 - rise(0, 1, d)) ** 0.8 * (1 + 0.1 * hills(x / 2.2, z / 2.2, 82))
}
export const strawAt = (x: number, z: number): number => Math.max(mound(HEAP, x, z), mound(STREWN, x, z), mound(SWEPT, x, z))
function* heap(site: Site, h: typeof HEAP | typeof STREWN | typeof SWEPT, many: number, seed: number): Generator<void, void, void> {
  const at = (x: number, z: number): V3 => [x, site.land(x, z) + mound(h, x, z) - 0.06, z], net = (s: Sink, n: number): void => {
    const rows = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, k): V3 => at(h.x + h.rx * ((i / n) * 2 - 1), h.z + h.rz * ((k / n) * 2 - 1))))
    skin(s, rows, (i, k) => paler(mix3(OLD, GOLD, 0.35 + 0.4 * dice(i * 31 + k)), 0.8), ALP.straw, false)
  }
  site.draw((s) => net(s, 22), { seen: 500 })
  site.draw((s) => net(s, 12), { solid: 'only', floor: 'cloth' })
  yield
  for (let i = 0; i < many; i++) {
    const a = i * 2.39996, d = Math.sqrt((i + 0.5) / many) * 1.04, x = h.x + Math.cos(a) * d * h.rx, z = h.z + Math.sin(a) * d * h.rz, e = 0.6
    const [dx, dz] = [(mound(h, x + e, z) - mound(h, x - e, z)) / (2 * e), (mound(h, x, z + e) - mound(h, x, z - e)) / (2 * e)], yaw = dice(i + seed) * 6.28
    // It lies along the slope.
    const pitch = Math.atan(-dx * Math.sin(yaw) - dz * Math.cos(yaw)), roll = Math.atan(dx * Math.cos(yaw) - dz * Math.sin(yaw))
    site.put(SHOCK[(i * 7 + seed) % SHOCK.length]!, x, z, { y: mound(h, x, z) - 0.05, yaw, tilt: [pitch, roll], size: 0.8 + 0.4 * dice(i + 9) })
  }
  yield
}
/** Pressed, tied twice, and open at one end: there it runs out. */
function bale(site: Site): void {
  const { x, z, hx, hz, high } = BALE, y = site.land(x, z), o: V3 = [x, y + high / 2, z]
  const f: Frame = { o, x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] }
  once(site, 'bale', o, -Math.PI / 2, 0, (s) => {
    const n = 26, m = 20, rows = Array.from({ length: n + 1 }, (_, i) => {
      const u = (i / n) * 2 - 1, tied = Math.exp(-((Math.abs(u - 0.1) - 0.42) ** 2) / 0.004), open = rise(-0.45, -1, u)
      return Array.from({ length: m }, (_, k): V3 => {
        const a = (k / m) * Math.PI * 2, [c, q] = [Math.cos(a), Math.sin(a)], b = 1 / (Math.abs(c) ** 7 + Math.abs(q) ** 7) ** (1 / 7), w = (1 - 0.09 * tied + 0.02 * hills(i * 2.1, k * 3.3, 83)) * (1 - 0.12 * open * (0.5 + 0.5 * c))
        return place(f, [u * hz, c * b * (high / 2) * w - 0.7 * open * Math.max(0, c), q * b * hx * w])
      })
    })
    skin(s, rows, (i, k) => tone(i * 41 + k * 3), ALP.straw)
    for (const [row, k] of [[rows[0]!, -1], [rows[n]!, 1]] as const) { const mid = mul(row.reduce((a, b) => add(a, b)), 1 / m); for (let j = 0; j < m; j++) { const [p, q] = [row[j]!, row[(j + 1) % m]!]; s.quad(mid, p, q, mid, mul(f.x, k), tone(j), ALP.straw) } }
    // Its flakes: stalks that stick out all over, and most at its ends, where they were cut.
    for (let i = 0; i < 520; i++) {
      const end = i % 3 === 0, u = end ? (dice(i) > 0.5 ? 1 : -1) : dice(i * 3) * 2 - 1, a = dice(i * 5) * 6.28, [c, q] = [Math.cos(a), Math.sin(a)], b = 1 / (Math.abs(c) ** 7 + Math.abs(q) ** 7) ** (1 / 7), k = end ? Math.sqrt(dice(i * 7)) : 0.98
      const p = place(f, [u * hz * (end ? 0.98 : 1), c * b * (high / 2) * k, q * b * hx * k]), out: V3 = end ? mul(f.x, u) : unit(add(mul(f.y, c), f.z, q)), go = end ? unit(add(add(out, f.y, dice(i + 1) - 0.6), f.z, dice(i + 2) - 0.5)) : unit(add(add(mul(f.x, dice(i + 4) > 0.5 ? 1 : -1), out, 0.12 + 0.3 * dice(i + 5) ** 3), f.z, 0.3 * (dice(i + 6) - 0.5)))
      stalk(s, add(p, go, end ? -0.2 : -0.6), add(p, go, 0.5), add(add(p, go, end ? 0.7 + 0.8 * dice(i) : 1.6 + dice(i)), [0, -0.12, 0]), 0.07, tone(i + 900))
    }
    // Two strings of hemp, which cut into it.
    for (const u of [-0.32, 0.52]) { const ring = (r: number): V3[] => Array.from({ length: 28 }, (_, k): V3 => { const a = (k / 28) * Math.PI * 2, [c, q] = [Math.cos(a), Math.sin(a)], b = 1 / (Math.abs(c) ** 7 + Math.abs(q) ** 7) ** (1 / 7); return place(f, [u * hz + r, c * b * (high / 2) * 0.93, q * b * hx * 0.93]) }); skin(s, [ring(-0.1), ring(0).map((p) => add(p, unit(add(p, o, -1)), 0.12)), ring(0.1)], [0.42, 0.3, 0.16], ALP.rope) }
  }, { seen: 420, plain: 90, far: (s) => { const e = 1; hewn(s, f, { half: [hz, high / 2, hx], c: GOLD, seed: 5, stuff: ALP.straw, endStuff: ALP.straw, end: PALE, e }) }, floor: 'cloth', solid: (s) => hewn(s, f, { half: [hz, high / 2, hx], c: GOLD, seed: 5, e: 0.5 }) })
}

/** An egg, its blunt end at -x: brown or white. */
export function egg(s: Sink, f: Frame, brown: number, seed: number, fine = 16): void {
  const n = Math.round(fine * 0.8), rows = Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI, x = -Math.cos(t), r = Math.sin(t) * (1 - 0.13 * x); return Array.from({ length: fine }, (_, k): V3 => { const a = (k / fine) * Math.PI * 2; return place(f, [x * EGG.long, Math.cos(a) * r * EGG.r, Math.sin(a) * r * EGG.r]) }) })
  const c = mix3([0.78, 0.74, 0.66], [0.6, 0.36, 0.22], brown)
  skin(s, rows, (i, k) => (dice(seed * 7 + i * 13 + k) > 0.94 ? paler(c, 0.84) : c), ALP.shell)
}
export const EGG = { r: 0.6, long: 0.8 } as const

/** Hay pressed round by a warm belly. */
const NEST: Prop = {
  id: 'hens.nest', plain: 40, seen: 120,
  draw(s) {
    const R = 1.75, rows = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return Array.from({ length: 6 }, (_, k): V3 => { const b = -0.5 + (k / 5) * 3, r = R + Math.cos(b) * 0.62, y = 0.42 + Math.sin(b) * 0.46 * (1 + 0.2 * hills(i, k, 84)); return [Math.cos(a) * r, y, Math.sin(a) * r] }) })
    skin(s, rows, (i, k) => tone(i * 7 + k + 300), ALP.straw, false)
    const floor = Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * R, 0.2, Math.sin(a) * R] })
    s.room(36)
    for (let i = 0; i < 12; i++) for (const p of [[0, 0.1, 0] as V3, floor[i + 1]!, floor[i]!]) s.corner(p[0], p[1], p[2], 0, 1, 0, OLD, ALP.straw)
    // Woven round, and what does not want to lie down.
    bundle(s, 90, 40, (i) => { const a = dice(i * 3) * 6.28, r = R + (dice(i * 5) - 0.5) * 1.3, y = 0.55 + 0.45 * dice(i * 7) - 0.3 * Math.abs(r - R); return { o: [Math.cos(a) * r, y, Math.sin(a) * r], go: [-Math.sin(a) * (i % 2 ? 1 : -1) + 0.3 * (dice(i) - 0.5), 0.12 * dice(i + 1), Math.cos(a) * (i % 2 ? 1 : -1) + 0.3 * (dice(i + 2) - 0.5)], long: 1.4 + 0.9 * dice(i + 3), bend: 0.12 } }, 0.06)
  },
  far(s) { bundle(s, 24, 41, (i) => { const a = i * 0.262; return { o: [Math.cos(a) * 1.8, 0.6, Math.sin(a) * 1.8], go: [-Math.sin(a), 0, Math.cos(a)], long: 1.2, bend: 0.1 } }, 0.3) },
}
/** Where the egg of a nest lies: which nest, which one of its eggs. */
export const eggAt = (nest: number, k: number): V3 => { const [x] = NESTS[nest]!; return [x + (k ? 0.75 : -0.62), HOUSE.floor + 0.35 + 0.62, NEST_Z + (k ? 0.35 : -0.3)] }
/** The sixth: lower than the others and right by the warm wall, for whoever cannot get up to one yet. */
export const CHICKS: V3 = [-134.9, HOUSE.floor + 0.2, NEST_Z + 0.2]

/** What lies on the floor in there, and the nests along the back. */
function* inside(site: Site): Generator<void, void, void> {
  const { x, z, hx, hz, floor } = HOUSE, y = (a: number, b: number): number => floor + 0.05 + 0.04 * (1 + hills(a / 3.3, b / 3.3, 85)) + 0.55 * rise(hz - 2.9, hz - 0.2, Math.abs(b - z)) * (b < z ? 1 : 0.5) + 0.3 * rise(hx - 3, hx - 0.2, Math.abs(a - x))
  // A year of it, trodden: one sheet of stalks, and only what fell last lies on that singly.
  site.draw((s) => {
    const n = 26, m = 20
    tinted(s, Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, k): V3 => { const [a, b] = [x - hx + 0.1 + ((hx * 2 - 0.2) * i) / n, z - hz + 0.1 + ((hz * 2 - 0.2) * k) / m]; return [a, y(a, b), b] })), (i, k) => paler(mix3([0.4, 0.3, 0.17], GOLD, 0.34 + 0.4 * hills(i * 0.45, k * 0.45, 87)), 1 + 0.22 * hills(i * 0.9, k * 0.9, 86)), ALP.straw, false)
  }, { seen: 160 })
  yield
  // It came in by the forkful, each thrown down another way, and was trodden flat where it fell: all of it one way was a mat of bamboo.
  site.draw((s) => {
    const at = (v: number, mid: number, half: number): number => Math.min(mid + half - 0.15, Math.max(mid - half + 0.15, v)), L = 8, W = 5
    for (let i = 0; i < 58; i++) {
      const a = x + (dice(i * 3.1) * 2 - 1) * (hx - 1.5), b = z + (dice(i * 5.3) * 2 - 1) * (hz - 1.5), t = dice(i * 7.7) * Math.PI, c = Math.cos(t), n = Math.sin(t), long = 2.9 + 1.5 * dice(i * 1.9), wide = 1.7 + 0.8 * dice(i * 2.3), own = 0.88 + 0.36 * dice(i * 9.1), gold = 0.3 + 0.5 * dice(i * 4.7)
      tinted(s, Array.from({ length: L + 1 }, (_, j) => Array.from({ length: W + 1 }, (_, k): V3 => {
        const u = (j / L) * 2 - 1, w = (k / W) * 2 - 1, rag = 1 + 0.22 * hills(j * 0.9 + i, k * 1.1, 89), p = at(a + (u * long * c - w * wide * n) * rag, x, hx), q = at(b + (u * long * n + w * wide * c) * rag, z, hz)
        return [p, y(p, q) + 0.045 * (1.25 - (u * u + w * w) * 1.6), q]
      })), (j, k) => paler(mix3([0.42, 0.31, 0.18], GOLD, gold), own + 0.1 * hills(j * 0.8 + i, k, 90)), ALP.straw, false)
    }
  }, { seen: 120 })
  yield
  // Evenly strewn, so that the boards show nowhere but at the hatch.
  for (let i = 0, j = 0; j < 9; j++) for (let k = 0; k < 15; k++, i++) { const a = x - hx + 3.4 + ((hx * 2 - 6.8) * (k + 0.5 + 0.8 * (dice(i * 3 + 1) - 0.5))) / 15, b = z - hz + 4.6 + ((hz * 2 - 7.8) * (j + 0.5 + 0.8 * (dice(i * 5 + 2) - 0.5))) / 9; site.put(FLAT[i % 3]!, a, b, { y: y(a, b) - 0.02, abs: true, yaw: i * 2.6, size: 0.85 }) }
  // And where no wheel comes it still stands as it was thrown in: in the corners, and at the foot of the trunk.
  for (const [i, [a, b]] of ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).entries()) for (let k = 0; k < 2; k++) { const u = x + a * (hx - 1.7 - 1.5 * k), w = z + b * (hz - 1.7 - 0.3 * k); site.put(SHOCK[(i + k) % 4]!, u, w, { y: y(u, w), abs: true, yaw: i * 1.7 + k, size: 0.7 }) }
  site.put(SHOCK[1]!, TRUNK[0][0] - 0.6, TRUNK[0][2] + 0.3, { y: floor + 0.1, abs: true, yaw: 1, size: 0.6 })
  yield
  // Boards between them, one along the front, one along the back.
  const front = NEST_Z + 2.35, wood = mix3(HONEY, [0.5, 0.46, 0.4], 0.5)
  site.draw((s) => {
    for (let i = 0; i <= NESTS.length; i++) board(s, { o: [NESTS[0]![0] - 2.75 + i * 5.5, floor + 1.6, NEST_Z - 0.1], x: [0, 0, 1], y: [1, 0, 0], z: [0, 1, 0] }, { half: [2.5, 0.14, 1.5 - 0.1 * dice(i)], seed: i + 600, c: wood, every: 1.6 })
    for (let i = 0; i < 3; i++) board(s, { o: [NESTS[0]![0] + 1.4 + i * 8.7, floor + 0.62, front + 0.06 * i], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] }, { half: [4.32, 0.14, 0.55], seed: i + 610, c: wood, every: 1.6 })
    board(s, { o: [x - 1, floor + 3.35, NEST_Z - 1.1], x: [1, 0, 0], y: [0, 0.94, 0.34], z: [0, 0.34, -0.94] }, { half: [14.6, 0.16, 1.7], seed: 620, c: wood, every: 2 })
  }, { solid: true, floor: 'wood', seen: 160 })
  for (const [i, [a]] of NESTS.entries()) site.put(NEST, a, NEST_Z, { y: floor + 0.3, abs: true, yaw: i * 1.3 })
  site.put(NEST, CHICKS[0], CHICKS[2], { y: CHICKS[1], abs: true, yaw: 0.7, size: 0.95 })
}

/** A feather that has been lost: a quill, and a vane that is split once or twice. It lies along x. */
export function feather(s: Sink, f: Frame, long: number, wide: number, c: RGB, tip: RGB, curl: number, seed: number, fine = 7): void {
  const mid = (u: number): V3 => [long * (u - 0.35), curl * (4 * u * u - 2.4 * u), 0.08 * long * u * u]
  for (const k of [1, -1]) {
    const rows = Array.from({ length: fine + 1 }, (_, i) => {
      const u = 0.16 + (0.84 * i) / fine, w = wide * (k > 0 ? 0.42 : 0.58) * Math.sin(Math.min(1, u * 1.35 - 0.1) * Math.PI * 0.86) ** 0.7, split = dice(seed + i * 3 + k) > 0.8 ? 0.45 : 1, m = mid(u)
      return [m, add(m, [w * 0.35, 0.1 * w, w * 0.5 * k]), add(m, [w * 0.72 * split, 0.04 * w - 0.02, w * k * split])]
    }).map((r) => r.map((p) => place(f, p)))
    skin(s, k > 0 ? rows.map((r) => [...r].reverse()) : rows, (i) => mix3(c, tip, rise(0.35, 0.9, i / fine)), ALP.feather, false)
  }
  const quill = [0, 0.35, 0.7, 1].map((u) => { const m = mid(u), r = 0.045 * long * 0.3 * (1 - 0.8 * u); return [0, 1, 2].map((k): V3 => place(f, [m[0], m[1] + 0.02 + Math.cos(k * 2.09) * r, m[2] + Math.sin(k * 2.09) * r])) })
  skin(s, quill, [0.74, 0.68, 0.56], ALP.horn)
}
export const COATS: readonly (readonly [RGB, RGB])[] = [[[0.8, 0.77, 0.7], [0.78, 0.74, 0.66]], [[0.46, 0.24, 0.11], [0.26, 0.12, 0.06]], [[0.7, 0.67, 0.6], [0.13, 0.12, 0.12]], [[0.05, 0.13, 0.1], [0.04, 0.17, 0.14]]]
const LOST: readonly Prop[] = [0, 1, 2, 0, 1].map((k, i) => ({ id: `hens.feather${i}`, plain: 30, seen: 110, draw: (s) => feather(s, turned([0, 0.05, 0], 0, 0.16 * (i - 2)), 2.1 + 0.5 * i * 0.6, 0.95, COATS[k]![0], COATS[k]![1], 0.07 + 0.05 * i, i * 9, 10), far: (s) => feather(s, turned([0, 0.05, 0], 0), 2.4, 0.9, COATS[k]![0], COATS[k]![1], 0.12, i, 3) }))

export function* straw(site: Site, strewn: (i: number) => readonly [x: number, z: number] | null): Generator<void, void, void> {
  yield* heap(site, HEAP, 120, 3)
  yield* heap(site, STREWN, 64, 8)
  yield* heap(site, SWEPT, 60, 5)
  bale(site)
  yield
  yield* inside(site)
  yield
  // What has been carried all over the yard, by feet and by the wind.
  for (let i = 0; i < 150; i++) { const p = strewn(i); if (p) site.put(FLAT[i % 3]!, p[0], p[1], { yaw: i * 1.9, size: 0.7 + 0.4 * dice(i), y: strawAt(p[0], p[1]) - 0.04 }) }
  yield
  for (let i = 0; i < 44; i++) { const p = strewn(i + 500); if (p) site.put(LOST[i % 5]!, p[0], p[1], { yaw: i * 2.3, size: 0.75 + 0.5 * dice(i + 3), y: strawAt(p[0], p[1]) + 0.05 }) }
  for (let i = 0; i < 12; i++) site.put(LOST[i % 5]!, HOUSE.x + (dice(i + 5) * 2 - 1) * 14, HOUSE.z + (dice(i + 15) * 2 - 0.8) * 8, { yaw: i * 2.3, y: HOUSE.floor + 0.14, abs: true, size: 0.9 })
}
