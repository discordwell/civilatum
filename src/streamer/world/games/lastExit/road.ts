// The road itself, laid as shapes: asphalt on a bed, a kerb in the street, the hump of the bridge, the lip of the canyon.
import { cross, hex, mul, sub, unit, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { box, turned } from '../../../deadwatch/ending/mesh'
import { block, line, red, white } from '../../../roll/props/kit'
import { STUFF, type RGB } from '../../types'
import { at, beside, FROM, GAP, LONG } from './way'

/** Half its width. Beyond it comes sand, 3 m of it, that is as good as flat. */
export const HALF = 5
const STEP = 3
const fresh = hex(0x5b5a72), old = hex(0x6d6578), worst = hex(0x564b62), edge = hex(0xb9a68f), kerb = hex(0xd9d3cf), yellow = hex(0xffc83c), paler = hex(0xf2e6d2)

/** A strip of the road between two metres of it, from `a` to `b` beside its middle, so much above its top. */
export function strip(s: Sink, from: number, to: number, a: number, b: number, up: number, c: RGB, stuff: number = STUFF.road, upB = up) {
  const p = [beside(from, a, up), beside(to, a, up), beside(to, b, upB), beside(from, b, upB)] as const
  const n = unit(cross(sub(p[3], p[0]), sub(p[1], p[0])))
  s.quad(p[0], p[1], p[2], p[3], n[1] < 0 ? mul(n, -1) : n, c, stuff)
}

const paint = (way: number): RGB => (way < FROM.desert ? fresh : way < FROM.nothing ? old : way < GAP.to ? worst : fresh)

/** The asphalt from one metre to another, solid. In small steps where it bends up. */
export function asphalt(s: Sink, from: number, to: number) {
  for (let w = from; w < to - 0.01;) {
    const next = Math.min(to, w + (w > GAP.from - 18 && w < GAP.from ? 1.5 : w > 350 && w < 388 ? 2 : STEP))
    const c = paint(w)
    strip(s, w, next, -HALF, HALF, 0, c)
    // Its shoulders, down into the sand.
    strip(s, w, next, -HALF - 2.6, -HALF, -0.42, edge, STUFF.sand, -0.05)
    strip(s, w, next, HALF, HALF + 2.6, -0.05, edge, STUFF.sand, -0.42)
    w = next
  }
}

/** What is painted on it. Nobody bumps into that. */
export function lines(s: Sink) {
  for (let w = 8; w < LONG - 24; w += 9) {
    if (w > GAP.from - 14 && w < GAP.to + 2) continue
    for (let k = 0; k < 2; k++) strip(s, w + k * 2.4, w + k * 2.4 + 2.4, -0.16, 0.16, 0.025, yellow, 0)
  }
  for (let w = FROM.desert; w < LONG - 20; w += 4) {
    if (w > GAP.from - 5 && w < GAP.to) continue
    const worn = Math.sin(w * 0.37) + Math.sin(w * 0.11) > 0.9
    if (worn) continue
    for (const k of [-1, 1]) strip(s, w, w + 4, k * 4.55 - 0.1, k * 4.55 + 0.1, 0.02, paler, 0)
  }
  // Tar, where it was mended.
  for (let i = 0; i < 34; i++) {
    const w = FROM.desert + 20 + i * 29.7
    if (w > GAP.from - 20) break
    const off = Math.sin(i * 12.3) * 3.2
    strip(s, w, w + 1.6 + (i % 3), off - 0.7, off + 0.7, 0.015, hex(0x4a4058), 0)
  }
}

/** The kerbs of the street, with a gap for each drive. */
export function kerbs(s: Sink, drives: readonly (readonly [way: number, side: number])[]) {
  for (let w = 0; w < FROM.bridge - 2; w += STEP) for (const k of [-1, 1]) {
    if (drives.some(([d, side]) => side === k && Math.abs(d - w - 1.5) < 5)) continue
    const f = turned(beside(w + STEP / 2, k * (HALF + 0.28), 0), at(w + STEP / 2).yaw)
    block(s, f, [STEP / 2 + 0.04, 0.12, 0.26], kerb, 0.05)
  }
}

/** What leads a car along the bridge and up the cliff, on both sides: a low wall and a rail, so far from the middle, from one metre to another; and
 * before and behind that they come in from the side, so many metres long, and whoever has left the road there is led back onto it. */
interface Guide { from: number; to: number; off: number; flare: number }
const WALL: Guide = { from: FROM.bridge - 3, to: FROM.desert + 2, off: 6, flare: 15 }, RAIL: Guide = { from: FROM.climb + 42, to: FROM.nothing + 9, off: HALF + 1.5, flare: 24 }
const offOf = (g: Guide, way: number): number => g.off + 6.5 * (Math.max(0, g.from - way, way - g.to) / g.flare) ** 1.4
/** Its wheels stick out: what holds it stands so far before what one sees. */
const SPARE = 0.6
/** How much room there is to either side of the middle, if something leads one there. */
export function roomAt(way: number): number | null {
  const g = [WALL, RAIL].find((g) => way > g.from - g.flare && way < g.to + g.flare)
  return g ? offOf(g, way) - SPARE : null
}
/** What a car bumps into there, and nobody sees: upright, higher than one hops, and smooth from the first metre to the last, so that it slides along.
 * The wall and the rail themselves have posts and edges, and a wheel climbs them. */
export function guides(s: Sink) {
  for (const g of [WALL, RAIL]) for (let w = g.from - g.flare; w < g.to + g.flare - 0.01; w += 1.5) for (const k of [-1, 1]) {
    const foot = (way: number, up: number) => beside(way, k * (offOf(g, way) - SPARE), up)
    s.quad(foot(w, -0.6), foot(w + 1.5, -0.6), foot(w + 1.5, 3), foot(w, 3), mul(turned(foot(w, 0), at(w).yaw).z, -k), white, 0)
  }
}

/** The bridge: two low walls, white and red posts. */
export function bridge(s: Sink) {
  for (let w = WALL.from - WALL.flare; w < WALL.to + WALL.flare; w += 4) for (const k of [-1, 1]) {
    const [a, b] = [beside(w, k * offOf(WALL, w), -0.2), beside(w + 4, k * offOf(WALL, w + 4), -0.2)], long = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2
    const g = turned([0, 1, 2].map((i) => (a[i] + b[i]) / 2) as unknown as V3, Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.asin((b[1] - a[1]) / 2 / Math.hypot(long, (b[1] - a[1]) / 2)))
    block(s, { ...g, o: [g.o[0], g.o[1] + 0.35, g.o[2]] }, [long + 0.1, 0.55, 0.3], hex(0xe8a779), 0.08, STUFF.stone)
    box(s, { ...g, o: [g.o[0], g.o[1] - 1.4, g.o[2]] }, [long + 0.1, 1.4, 0.24], hex(0xc07f63), STUFF.stone)
    if (Math.round((w - WALL.from + WALL.flare) / 4) % 2 === 0) block(s, turned([a[0], a[1] + 1, a[2]], g.x[0] ? Math.atan2(-g.x[2], g.x[0]) : 0), [0.42, 1.2, 0.42], hex(0xf6c79a), 0.1, STUFF.stone)
  }
}

/** Up the cliff there is a rail on both sides: posts, and a board in red and white that has been hit before. */
export function rails(s: Sink) {
  for (let w = RAIL.from - RAIL.flare, i = 0; w < RAIL.to + RAIL.flare; w += 3, i++) for (const k of [-1, 1]) {
    const a = beside(w, k * offOf(RAIL, w), 0.62), b = beside(w + 3, k * offOf(RAIL, w + 3), 0.62)
    const f = turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + Math.sin(i * 7.1) * 0.05, (a[2] + b[2]) / 2], Math.atan2(a[2] - b[2], b[0] - a[0]), Math.sin(i * 3.7) * 0.07, Math.asin((b[1] - a[1]) / 3.1))
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]) / 2
    block(s, f, [long + 0.05, 0.26, 0.07], i % 2 ? red : white, 0.03)
    if (i % 2) box(s, turned(beside(w, k * (offOf(RAIL, w) + 0.14), 0.2), at(w).yaw), [0.09, 0.75, 0.09], hex(0x6b4a52))
  }
}

/** The lip of the canyon: nobody has finished the bridge. */
export function lip(s: Sink) {
  for (let w = GAP.from - 14; w < GAP.from; w += 1.5) for (const k of [-1, 1]) {
    const [a, b] = [beside(w, k * HALF, 0), beside(w + 1.5, k * HALF, 0)]
    const n = turned(a, at(w).yaw).z
    const low = (p: V3): V3 => [p[0], 10, p[2]]
    s.quad(low(a), low(b), b, a, mul(n, k), (w / 1.5 | 0) % 2 ? red : white, 0)
  }
  const [a, b] = [beside(GAP.from, -HALF, 0), beside(GAP.from, HALF, 0)]
  s.quad([a[0], 9, a[2]], [b[0], 9, b[2]], b, a, turned(a, at(GAP.from).yaw).x, hex(0x4a4058), 0)
  // Iron that was to hold the rest of it.
  const f = turned(beside(GAP.from, 0, -0.5), at(GAP.from - 2).yaw, 0, 0.32)
  for (let i = 0; i < 7; i++) line(s, f, [-0.4, 0, -4.4 + i * 1.46], [0.9 + Math.sin(i * 5) * 0.5, Math.sin(i * 3) * 0.35, -4.4 + i * 1.46], 0.07, hex(0xb0563c), 5)
}
