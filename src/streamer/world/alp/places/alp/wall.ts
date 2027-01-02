import { add, box, dice, lerp, mix3, mul, turned, WORLD, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { WALL } from '../../height'
import { ALP } from '../../stuff'
import { beard } from './beard'
import { barky, gneiss, limb, lumps, net, rock } from './forms'
import { strip } from './wild'

// The wall in the north: a man has laid it, his father before him, and his sons mend it every spring. No mortar: every stone lies on two others, the large ones below, small ones wedged between, and slabs across the top that hold it all by their weight. It is as high as his chest, and
// that is seventeen metres. In one place the snow has pressed it down, and there one sees into the forest.

/** How high the courses are from below, for the large stones lie below; how thick the wall is at its foot and under the slabs. */
const COURSES = [3.2, 2.8, 2.5, 2.25, 2.05, 1.9] as const, MANY = COURSES.length, FOOT = 3.2, HEAD = 2.3
/** How high so many of them are together. */
const UP = [0, ...COURSES.map((_, i) => COURSES.slice(0, i + 1).reduce((n, h) => n + h, 0))]
/** What a stone is made as: each course sizes its own. */
const COURSE = 2.45
/** Towards its eastern end, over the abyss, it goes down like a stair, a course after the other, over so many metres; and so many before its end, where it turns the corner, only the lowest is left: in the air nobody can turn. */
const STAIR = 96, LOW = 76
/** Where it has fallen: so many metres to each side of there it comes down like steps. */
export const GAP = { x: -112, half: 13 } as const

/** Along the wall: so far from its western end, where that is and which way it runs. */
const PIECES = WALL.slice(1).map((b, i) => { const a = WALL[i]!; return { a, b, long: Math.hypot(b[0] - a[0], b[1] - a[1]), yaw: Math.atan2(a[1] - b[1], b[0] - a[0]) } })
const FROM = PIECES.map((_, i) => PIECES.slice(0, i).reduce((n, p) => n + p.long, 0))
export const LONG = PIECES.reduce((n, p) => n + p.long, 0)
export function wallAt(d: number): { x: number; z: number; yaw: number } {
  let i = PIECES.length - 1
  while (i > 0 && FROM[i]! > d) i--
  const { a, b, long, yaw } = PIECES[i]!, u = (d - FROM[i]!) / long
  // Round its corners it goes in a bow.
  const near = PIECES[u < 0.5 ? i - 1 : i + 1], k = near ? 0.5 * rise(14, 0, u < 0.5 ? u * long : (1 - u) * long) : 0, turn = near ? Math.atan2(Math.sin(near.yaw - yaw), Math.cos(near.yaw - yaw)) : 0
  return { x: lerp(a[0], b[0], u) + 0.5 * hills(d / 17, 1, 101), z: lerp(a[1], b[1], u) + 0.8 * hills(d / 23, 2, 101), yaw: yaw + turn * k }
}
export const GAP_AT = (() => { let best = 0; for (let d = 0; d < LONG; d++) if (Math.abs(wallAt(d).x - GAP.x) < Math.abs(wallAt(best).x - GAP.x)) best = d; return best })()
/** So many courses are left there. */
const courses = (d: number): number => Math.min(MANY, Math.floor(stands(d) * MANY + 0.65))
/** How much of it stands there: 1 all of it, 0 only what lies in the grass. */
export const stands = (d: number): number => Math.min(d > LONG - 2 ? 0 : Math.max(0.2, clamp((LONG - LOW - d) / STAIR + 0.2)), clamp(rise(GAP.half * 0.35, GAP.half * 1.5, Math.abs(d - GAP_AT + 1.5 * hills(d / 3, 5, 102))) + 0.03 * hills(d / 60, 6, 103)))

const SIZES = [3.4, 4.1, 4.8, 5.6, 6.6] as const
/** The face of each looks to +z. Two of each size, so that no eye finds the same one twice. */
const BLOCKS: readonly Prop[] = SIZES.flatMap((long, i) => [0, 1].map((k): Prop => {
  const seed = 200 + i * 7 + k * 31, r: V3 = [long / 2 + 0.2, COURSE / 2 + 0.2, 1.75]
  const f = turned([0, 0, -0.15], 0.05 * (k - 0.5))
  return { id: `alp.wall.${i}.${k}`, draw: (s) => face(s, f, r, seed, true), far: (s) => face(s, f, r, seed, false), plain: 42, seen: 900 }
}))
/** Of a stone in a wall one sees its front and its edges: a cushion, split flat, with a corner off here and there. */
function face(s: Sink, f: ReturnType<typeof turned>, r: V3, seed: number, fine: boolean): void {
  // From afar its rim is painted as dark as the joint beside it is: without that the long wall had been one band of brown, and no stone in it (an art director, 2027-01-01).
  const paint = gneiss(seed), rim = (v: number): number => [-1, -0.8, 0, 0.8, 1][Math.round(v * 4)]!
  const [nu, nv] = fine ? [16, 9] : [4, 4], off = [0, 1, 2, 3].map((i) => 0.1 + 0.3 * dice(seed + i * 3) ** 2)
  net(s, nu, nv, (u, v) => {
    const [a, b] = [u * 2 - 1, v * 2 - 1], [x, y] = fine ? [Math.sign(a) * Math.abs(a) ** 0.72, Math.sign(b) * Math.abs(b) ** 0.72] : [rim(u), rim(v)], corner = off[(x > 0 ? 1 : 0) + (y > 0 ? 2 : 0)]!
    const cut = Math.max(0, Math.abs(x) + Math.abs(y) - (2 - corner)), k = 1 - 0.5 * cut, edge = Math.max(Math.abs(x), Math.abs(y))
    const deep = r[2] * (1 - rise(fine ? 0.76 : 0.9, 1, edge) ** 1.6 * (fine ? 0.72 : 0.3)) + (fine ? 0.13 * lumps([x * r[0], y * r[1], seed], 1.3, seed) + 0.05 * lumps([x * r[0], y * r[1], seed], 0.45, seed + 2) : 0) + 0.12 * x * (dice(seed + 9) - 0.5) + 0.2 * y * (dice(seed + 8) - 0.5)
    const p: V3 = [x * r[0] * k * (1 + 0.03 * Math.sin(y * 3 + seed)), y * r[1] * k * (1 + 0.05 * Math.sin(x * 2.4 + seed)), deep]
    return add(add(add(f.o, f.x, p[0]), f.y, p[1]), f.z, p[2])
  }, { stuff: ALP.rock, turn: true, colour: fine ? paint : (u, v, p) => mul(paint(u, v, p), Math.min(u, v, 1 - u, 1 - v) < 0.01 ? 0.38 : 1.05) as RGB })
}
/** Slabs across the top. One rides on them. */
const SLABS: readonly Prop[] = [[2.6, 0.5], [3.1, 0.58], [2.2, 0.46], [3.6, 0.54]].map(([half, thick], i) => ({
  id: `alp.slab.${i}`, floor: 'stone', plain: 60, seen: 900, draw: (s) => slab(s, half!, thick!, 300 + i, true), far: (s) => slab(s, half!, thick!, 300 + i, false), solid: (s) => box(s, WORLD, [half!, thick!, HEAD + 0.85], [1, 1, 1], 0),
}))
function slab(s: Sink, half: number, thick: number, seed: number, fine: boolean): void {
  // From its middle over its edge, a little worn, and down its side to what lies under it. (The painter takes the fan round the middle of a net for the sawn end of a log, draw/alp/axes.ts: so that is no larger than a pebble.)
  const rim: readonly (readonly [out: number, up: number])[] = fine ? [[0, 1], [0.02, 1], [0.35, 1], [0.7, 1], [0.9, 1], [0.955, 0.97], [0.985, 0.84], [0.997, 0.6], [1, 0], [0.99, -0.7], [0.96, -1], [0.6, -1]] : [[0, 1], [0.02, 1], [0.95, 1], [1, 0.6], [0.97, -1]]
  net(s, fine ? 40 : 10, rim.length - 1, (u, v) => {
    const a = -u * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(n)) ** 0.86, [out, up] = rim[Math.round(v * (rim.length - 1))]!
    const broken = 1 - 0.07 * dice(Math.floor(u * 11) + seed) + 0.03 * Math.sin(a * 5 + seed), p: V3 = [c * k * out * broken * half, up * thick, n * k * out * broken * (HEAD + 0.85)]
    return [p[0], p[1] + (fine ? 0.05 * lumps(p, 1.1, seed) * (up > 0.9 ? 1 : 0.4) : 0), p[2]]
  }, { round: true, stuff: ALP.rock, colour: gneiss(seed) })
}

const FROND: RGB = [0.24, 0.42, 0.13], YOUNG: RGB = [0.4, 0.56, 0.2]
/** A fern as it grows out of a joint: a bunch of fronds that hang over, each with its small leaves in two rows. */
function fern(s: Sink, seed: number, many: number, long: number, fine: boolean): void {
  for (let i = 0; i < many; i++) {
    const a = (i / many - 0.5) * 3 + 0.4 * (dice(seed + i) - 0.5), l = long * (0.7 + 0.5 * dice(seed + i * 3)), c = Math.sin(a), n = Math.cos(a)
    const mid = (v: number): V3 => [c * l * v * 0.86, l * (0.62 * v - 0.78 * v * v), n * l * v * 0.86 + 0.1]
    strip(s, (fine ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.5, 1]).map(mid), (v) => (fine ? 0.03 : 0.2 * l * Math.sin(Math.PI * Math.min(1, v + 0.12))) * (1 - 0.7 * v), () => FROND, ALP.leaf, [n, 0, -c])
    if (fine) for (let k = 1; k < 17; k++) for (const side of [-1, 1]) {
      const v = k / 17.5, o = mid(v), w = 0.24 * l * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.93)) ** 0.8, d: V3 = [n * side * 0.9 + c * 0.45, -0.12 - 0.2 * v, -c * side * 0.9 + n * 0.45]
      strip(s, [o, add(o, d, w * 0.55), add(add(o, d, w), [0, -0.05, 0])], (t) => 0.075 * l * 0.42 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * t)), (t) => mix3(FROND, YOUNG, 0.4 * v + 0.4 * t), ALP.leaf, [c, 0.1, n])
    }
  }
}
export const FERNS: readonly Prop[] = [[7, 2.3], [10, 3.4], [6, 1.5]].map(([n, l], i) => ({ id: `alp.fern.${i}`, draw: (s) => fern(s, 7 + i * 5, n!, l!, true), far: (s) => fern(s, 7 + i * 5, n!, l!, false), plain: 40 }))
/** The same standing in the ground, all round. */
export const BRACKEN: Prop = { id: 'alp.bracken', draw: (s) => { for (const k of [0, 1]) bracken(s, 5 + k * 9, k) }, plain: 46, far: (s) => bracken(s, 5, 2) }
function bracken(s: Sink, seed: number, k: number): void {
  for (let i = 0; i < 6; i++) {
    const a = ((i + k * 0.5) / 6) * Math.PI * 2, l = 6 * (0.8 + 0.4 * dice(seed + i)), c = Math.cos(a), n = Math.sin(a), mid = (v: number): V3 => [c * l * v * 0.8, l * (1.05 * v - 0.75 * v * v), n * l * v * 0.8]
    strip(s, [0, 0.2, 0.4, 0.6, 0.8, 1].map(mid), (v) => (k === 2 ? 0.2 * l * Math.sin(Math.PI * Math.min(1, v + 0.1)) : 0.06 * (1 - 0.8 * v)), () => FROND, ALP.leaf, [-n, 0, c])
    if (k < 2) for (let j = 2; j < 20; j++) for (const side of [-1, 1]) { const v = j / 20.5, o = mid(v), w = 0.26 * l * Math.sin(Math.PI * Math.min(1, 0.02 + v)) ** 0.7, d: V3 = [-n * side * 0.9 + c * 0.4, -0.1, c * side * 0.9 + n * 0.4]; strip(s, [o, add(o, d, w * 0.5), add(add(o, d, w), [0, -0.12, 0])], (t) => 0.03 * l * Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * t)), (t) => mix3(FROND, YOUNG, 0.3 * v + 0.4 * t), ALP.leaf, [c, 0.1, n]) }
  }
}

/** On what height it stands: the ground's, without its small humps, for a wall is laid along a string. */
const foot = (site: Site, d: number): number => [-9, -3, 3, 9].reduce((n, k) => { const { x, z } = wallAt(Math.min(LONG, Math.max(0, d + k))); return n + (site.land(x, z) || 0) / 4 }, 0) - 1
/** Over the slabs. */
const TOP = UP[MANY]! + 1.06

/** A joint in it, so far along and so high: where that is, and which way one looks out of it. */
export function holeAt(site: Site, along: number, up: number): { at: V3; yaw: number } {
  const { x, z, yaw } = wallAt(along), out = lerp(FOOT, HEAD, up / UP[MANY]!) - 0.2
  return { at: [x + Math.sin(yaw) * out, foot(site, along) + up, z + Math.cos(yaw) * out], yaw: yaw - Math.PI / 2 }
}

/** The spruce that has broken it: it lies along the wall, its splintered end in the moss by the gap, its top on the slabs. So whoever dares gets up there, and then it goes along the top, three hundred metres, with everything one knows below him. */
function* trunk(site: Site): Generator<void, void, void> {
  const from = GAP_AT + 15, long = 100, OVER = 0.56, ENDS = 0.65
  // It leans on the edge of the slabs at OVER, and a little farther on its top has broken off.
  const [{ x: ax, z: az, yaw: ay }, high] = [wallAt(from), foot(site, from + long * OVER) + TOP + 0.35], low = site.land(ax + Math.sin(ay) * 13, az + Math.cos(ay) * 13) + 0.2
  const at = (v: number): V3 => { const { x, z, yaw } = wallAt(from + v * long), out = lerp(13, -3.6, v); return [x + Math.sin(yaw) * out, low + (high - low) * (v / OVER) - (1.5 - 0.72 * v), z + Math.cos(yaw) * out] }
  const line = Array.from({ length: 12 }, (_, i) => at((i / 11) * ENDS))
  site.draw((s) => limb(s, line, (v) => 1.5 - 0.72 * v * ENDS, { seed: 17, segs: 20, rings: 70, lump: 0.05, colour: barky(17) }), { solid: true, floor: 'wood', seen: 420 })
  yield
  site.draw((s) => {
    // Stubs of its lower branches, as a ladder for squirrels, and beards of lichen on them.
    for (let i = 0; i < 26; i++) {
      const v = 0.08 + 0.55 * (i / 26), o = at(v), { yaw } = wallAt(from + v * long), side = i % 3 ? 1 : -1, l = 1.6 + 3.4 * dice(i + 3), a = yaw + side * -1.35 + 0.4 * (dice(i) - 0.5), y = 0.2 + 1.5 * dice(i + 7) * (side > 0 ? 0.3 : 1)
      const tip = add(o, [Math.cos(a) * (l + 1.2), y - 0.5, -Math.sin(a) * (l + 1.2)])
      limb(s, [add(o, [Math.cos(a), 0.1, -Math.sin(a)]), add(mix3(o, tip, 0.6), [0, 0.35, 0]), tip], (t) => 0.2 * (1 - 0.75 * t), { seed: 40 + i, segs: 7, rings: 6, colour: barky(40 + i) })
      for (let j = 0; j < 3; j++) beard(s, mix3(o, tip, 0.35 + 0.65 * dice(i * 9 + j)), 0.7 + 1.1 * dice(j * 3 + i), 6 + Math.floor(4 * dice(j + i)), i * 9 + j)
    }
  }, { seen: 160 })
  yield
  const over: V3[] = line.map((p, i): V3 => [p[0], p[1] + 1.5 - 0.72 * (i / 11) * ENDS, p[2]])
  for (let d = from + long * ENDS + 3; d < LONG - 6; d += 5) { const { x, z } = wallAt(d); over.push([x, foot(site, d) + UP[courses(d)]! + 1.06, z]) }
  for (const [x, z] of [[264.5, -277.5], [259, -264]] as const) over.push([x, site.land(x, z), z])
  site.way({ id: 'wall-top', points: over, pull: 3 })
}

/** Where it turns the corner it leans against living rock, that stands between it and the abyss: whoever comes down that stair too fast is turned along it, and not out into the air. The frost has had it for longer than there is a wall: a tooth stands, its neighbour has split from top
 * to bottom, a slab has sunk in up to its shoulders, and then there is a gap with rubble in it. (Fourteen round ones of one height and one step apart had been a procession: an art director, 2027-01-02.) How high each is, and half how long; `slit`: in two halves; `leans`: radians along the wall. */
const TEETH: readonly { long: number; high: number; slit?: true; leans?: number }[] = [
  { long: 6.2, high: 9.5 }, { long: 5.4, high: 9.6, slit: true }, { long: 6.8, high: 5.8, leans: 0.12 }, { long: 3.4, high: 5 }, { long: 5.2, high: 10.8 }, { long: 7.2, high: 6.2, leans: -0.1 }, { long: 5.6, high: 7.6, slit: true },
  { long: 3.2, high: 5 }, { long: 4.8, high: 12.4, leans: 0.07 }, { long: 6.4, high: 7 }, { long: 6.9, high: 6, leans: 0.12 }, { long: 5.4, high: 7.2, slit: true }, { long: 5, high: 6.4 },
]
function outcrop(site: Site): void {
  let d = LONG - LOW + 1
  for (const [i, { long, high, slit, leans = 0 }] of TEETH.entries()) {
    d += long * 0.58
    const { x, z, yaw } = wallAt(Math.min(LONG - 1, d)), out = 5.5 + 0.5 * dice(i), tall = high - (d > LONG - 8 ? 2 : 0), f = turned([x - Math.sin(yaw) * out, foot(site, Math.min(LONG, d)) + 1 + tall * 0.3, z - Math.cos(yaw) * out], yaw + 0.16 * (dice(i + 9) - 0.5), 0, leans)
    const teeth = (sharp: boolean) => (s: Sink): void => {
      if (!slit) return rock(s, f, [long, tall, 3], 160 + i, sharp ? { net: [34, 22], faces: 13, blunt: 0.05 } : { net: [34, 22], faces: 9 })
      // Two halves of one stone, a hand of air between them that runs aslant, and one has sunk.
      for (const k of [-1, 1]) rock(s, turned(add(add(f.o, f.x, k * long * 0.56), [0, 1, 0], k * 0.05 * tall - 0.3), yaw + k * 0.05, 0, 0.05 - k * 0.045), [long * 0.62, tall * (k > 0 ? 1 : 0.8), 3.1], 175 + i * 2 + k, { net: [26, 24], faces: 13, blunt: 0.04 })
    }
    // One sees broken faces, and is turned along rounder ones: on the edges he had stood for good.
    site.draw(teeth(true), { floor: 'stone', seen: 420 })
    site.draw(teeth(false), { solid: 'only', floor: 'stone' })
    d += long * 0.58
  }
}

/** Lays it: `holes` are the joints that somebody has made his door, as far along the wall and as high. */
export function* wall(site: Site, holes: readonly (readonly [along: number, up: number])[]): Generator<void, void, void> {
  const tint = (n: number): RGB => { const k = 0.84 + 0.32 * dice(n), w = dice(n * 1.7); return [k * (0.98 + 0.07 * w), k, k * (1.04 - 0.09 * w)] }
  for (let c = 0; c < MANY; c++) {
    let d = -1 + 3 * dice(c + 5), n = 0, last = -1
    while (d < LONG - 2) {
      const i = Math.min(4, Math.floor(dice(c * 131 + n * 1.37) * 5 * (1.15 - 0.09 * c))), size = COURSES[c]! / COURSE, long = SIZES[i]! * size, mid = d + long / 2
      if (c < courses(mid) && !holes.some(([h, y]) => Math.abs(h - mid) < long / 2 && y > UP[c]! && y < UP[c + 1]!)) {
        const { x, z, yaw } = wallAt(mid), y = foot(site, mid), k = c * 977 + n * 13, thick = lerp(FOOT, HEAD, c / MANY) - 1.7 * size + 0.42 * (dice(k + 8) - 0.6)
        const leans = Math.atan((foot(site, mid + long / 2) - foot(site, mid - long / 2)) / long)
        // One of its four faces (two stones, and each of them upside down), and another one than the stone beside it shows.
        const own = Math.floor(dice(k + 1) * 4), shows = i * 4 + own === last ? (own + 1) % 4 : own
        last = i * 4 + shows
        for (const side of near(mid) ? [1, -1] : [1]) site.put(BLOCKS[i * 2 + (shows & 1)]!, x + Math.sin(yaw) * side * thick, z + Math.cos(yaw) * side * thick, { abs: true, y: y + (UP[c]! + UP[c + 1]!) / 2 + 0.3 * (dice(k) - 0.5), size: size * (0.98 + 0.13 * dice(k + 7)), yaw: yaw + (side < 0 ? Math.PI : 0) + 0.13 * (dice(k + 3) - 0.5), tilt: [0.13 * (dice(k + 4) - 0.5) - 0.03, side * leans + 0.07 * (dice(k + 5) - 0.5) + (shows & 2 ? Math.PI : 0)], tint: tint(k) })
      }
      d += long * 0.985
      n++
      if (n % 40 === 0) yield
    }
    yield
  }
  // At its western end, where it begins in the open, a stone lies across it in each course. (There one had looked at the dark between its two sides, and it was a wall of glass: an art director, 2027-01-02.)
  for (let c = 0; c < courses(1); c++) {
    const size = COURSES[c]! / COURSE, k = c * 977 + 5, y = foot(site, 0) + (UP[c]! + UP[c + 1]!) / 2, corner = wallAt(0), beside = wallAt(1.6), out = 0.35 + 0.3 * dice(k)
    site.put(BLOCKS[(c < 2 ? 3 : 4) * 2 + (c & 1)]!, corner.x - Math.cos(corner.yaw) * out, corner.z + Math.sin(corner.yaw) * out, { abs: true, y, size: size * 1.06, yaw: corner.yaw - Math.PI / 2 + 0.06 * (dice(k + 3) - 0.5), tint: tint(k) })
    // And behind the first stone of each side another one, for no two courses begin at the same place.
    for (const side of [1, -1]) { const thick = lerp(FOOT, HEAD, c / MANY) - 1.7 * size - 0.2; site.put(BLOCKS[side > 0 ? 1 : 0]!, beside.x + Math.sin(beside.yaw) * side * thick, beside.z + Math.cos(beside.yaw) * side * thick, { abs: true, y, size: size * 1.06, yaw: beside.yaw + (side < 0 ? Math.PI : 0), tint: tint(k + side) }) }
  }
  // What is behind the stones is more stones and dark; and that is what one bumps into.
  for (let d = 0; d < LONG; d += 6) {
    const high = UP[Math.min(courses(d + 0.5), courses(d + 5.5))]!
    if (!high) continue
    const { x, z, yaw } = wallAt(d + 3), y = foot(site, d + 3)
    // (Of earth and rubble, and of no rock: on that the painter lets lichen grow, and it had hung in the dark as if in the air.)
    site.draw((s) => box(s, turned([x, y + high / 2 - 1.2, z], yaw), [3.3, high / 2 + 1, HEAD - 1], [0.22, 0.195, 0.165], ALP.soil), { solid: true, floor: 'stone', seen: 420 })
  }
  yield
  for (let d = 0, n = 0, last = 0; d < LONG - 1; n++) {
    const i = Math.floor(dice(n * 2.9 + 1) * 4), half = [2.6, 3.1, 2.2, 3.6][i]!, mid = d + half
    // Where it goes down each step has its slab too.
    const left = Math.min(courses(mid - half * 0.8), courses(mid + half * 0.8))
    if (left) { const { x, z, yaw } = wallAt(mid), turns: boolean = Math.abs(last) === i + 1 ? last > 0 : dice(n) > 0.5, leans = Math.atan((foot(site, mid + half) - foot(site, mid - half)) / (2 * half)) * (turns ? -1 : 1); site.put(SLABS[i]!, x, z, { abs: true, y: foot(site, mid) + UP[left]! + 0.52, yaw: yaw + (turns ? Math.PI : 0), tilt: [0.03 * (dice(n + 3) - 0.5), leans + 0.024 * (dice(n + 7) - 0.5)], tint: tint(n + 5000) }); last = turns ? -i - 1 : i + 1 }
    d += half * 1.97
    if (n % 30 === 0) yield
  }
  // Its eastern end is closed as any wall is: across each course lies a stone, its face to whoever comes up along the edge. It had been open there, and what one saw was a black box with a slab on it (two art directors, 2027-01-02).
  {
    const d = LONG - 2.4, { x, z, yaw } = wallAt(d), y = foot(site, d), left = Math.max(1, courses(d))
    for (let c = 0; c < left; c++) {
      const size = COURSES[c]! / COURSE
      for (const [k, side] of [-1, 1].entries()) site.put(BLOCKS[(c + k * 3) % 4]!, x + Math.cos(yaw) * 0.9 + Math.sin(yaw) * side * 1.55, z - Math.sin(yaw) * 0.9 + Math.cos(yaw) * side * 1.55, { abs: true, y: y + (UP[c]! + UP[c + 1]!) / 2, size: size * 0.98, yaw: yaw + Math.PI / 2 + 0.1 * (dice(c * 5 + k) - 0.5), tilt: [-0.04, 0.05 * (dice(c * 7 + k) - 0.5)], tint: tint(c * 31 + k) })
    }
  }
  yield
  // Ferns where it is damp, moss cushions, and the stones that have fallen, the largest farthest down the slope.
  const ferns = Array.from({ length: 90 }, (_, n) => ({ n, d: dice(n * 3.7) * LONG })).sort((a, b) => a.d - b.d)
  for (const [nth, { n, d }] of ferns.entries()) {
    const up = UP[1 + Math.floor(dice(n * 5.1) * 4)]!
    if (UP[courses(d)]! < up + 2.5) continue
    const { x, z, yaw } = wallAt(d), out = lerp(FOOT, HEAD, up / UP[MANY]!) - 0.15
    site.put(FERNS[nth % 3]!, x + Math.sin(yaw) * out, z + Math.cos(yaw) * out, { abs: true, y: foot(site, d) + up, yaw: yaw + 1.1 * (dice(n) - 0.5), size: 0.8 + 0.6 * dice(n + 2) })
  }
  yield
  yield* trunk(site)
  outcrop(site)
  const { x: gx, z: gz } = wallAt(GAP_AT)
  for (let n = 0; n < 46; n++) {
    const across = (dice(n * 1.3 + 3) - 0.5) * 2, far = dice(n * 2.7 + 5) ** 1.5 * 24, x = gx + across * (10 + far * 0.3), z = gz + 1 + far, size = 1 + 1.9 * dice(n * 3.9) * (0.6 + far / 30)
    // Where people climb over it they have cleared a way, and what lay under the spruce it has pressed into the ground.
    if (Math.abs(x - gx - 1.5 * Math.sin(z * 0.2)) < 3.6 + size * 0.7 || (x > gx + 9 && far > 5)) continue
    const y = site.land(x, z) + size * 0.25 + (far < 5 ? 1.2 * dice(n) : 0)
    site.draw((s) => rock(s, turned([x, y, z], dice(n) * 6, 0.5 * (dice(n + 1) - 0.5), 0.5 * (dice(n + 2) - 0.5)), [size * 1.25, size * 0.72, size * 0.95], 400 + n, { net: [18, 11], stuff: ALP.rock }), { solid: true, floor: 'stone', seen: 260 })
    if (n % 6 === 0) yield
  }
}
/** Only at its open ends one sees what is behind it: in the gap, and where it ends over the abyss. */
const near = (d: number): boolean => Math.abs(d - GAP_AT) < GAP.half * 2.6 || d > LONG - 30
