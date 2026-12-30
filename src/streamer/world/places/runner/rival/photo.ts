import { cross, dot, FLOATS, Sink, unit, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { fleshed } from '../../../cast/craft/flesh'
import { hero } from '../../../hero'
import { MARK, kinds } from '../../../hero/bones'
import { lens } from '../../../land/lens'
import { create } from '../../../ride/state'
import { triangles, type P2 } from '../../../signs/cut'
import type { State, World } from '../../../types'
import { bonesIn, plain, pointOf, type Bones } from './skinned'

// Somebody has photographed him on his cheese, with whatever he had on his head, printed it, glued it onto a box and cut round it. The picture is he himself (hero/), pressed flat: every
// triangle one sees from there, in the light of a flash. So whatever becomes of him, his cardboard looks like him.

/** Of one colour from corner to corner; x to the right, y up from where the wheel stands, z out of the cardboard. */
export interface Print { at: Float32Array; c: Float32Array; n: number }
export interface Photo {
  print: Print
  /** What it is cut along, going round to the left; and that cut into triangles. */
  edge: readonly P2[]
  sheet: readonly P2[]
  low: P2
  high: P2
}

/** From where: so far round to his right from straight before him, and a little from above. */
const ROUND = 0.95, HIGH = 0.1
/** Metres to a point of the picture it is cut out by; how far outside of him the scissors go; how thick the print is, for whatever lies before something else. */
const FINE = 0.016, BORDER = 0.1, THICK = 0.05
/** The flash, and what comes from the window. */
const FLASH: V3 = unit([-0.35, 0.55, 0.9])

/** `lift`: so far it lies over the print, in metres. `loose`: nobody cuts round it. */
interface Tri { at: [V3, V3, V3]; c: [RGB, RGB, RGB]; lift?: number; loose?: boolean }

/** He in the moment it was taken. */
function posed(w: World, hats: readonly string[]): State {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [0, 400, 0], yaw: 0 }, found: hats })
  Object.assign(s.ride, { at: [0, 0, 0], v: 5, turn: Math.PI * 0.8, up: [0, 1, 0] })
  s.tick = 47
  s.act = { kind: 'cheer', tick: 20 }
  return s
}

export function photograph(w: World, hats: readonly string[]): Photo {
  const s = posed(w, hats), sink = new Sink()
  const to: V3 = [Math.cos(ROUND) * Math.cos(HIGH), Math.sin(HIGH), Math.sin(ROUND) * Math.cos(HIGH)], right = unit(cross([0, 1, 0], to)), up = cross(to, right)
  hero(sink, s, w, lens({ at: [to[0] * 14, 2 + to[1] * 14, to[2] * 14], aim: [0, 2, 0], up: [0, 1, 0], wide: 0.5 }, 600, 600))
  const seen = (p: V3): V3 => [dot(p, right), dot(p, up), dot(p, to)]
  const tris: Tri[] = []
  /** As the flash found it. */
  const lit = (c: RGB, n: V3, shine: number): RGB => {
    const v: V3 = [dot(n, right), dot(n, up), dot(n, to)], d = Math.max(0, dot(v, FLASH)), k = 0.62 + 0.46 * d + 0.06 * v[1], glint = shine * Math.max(0, dot(v, unit([-0.2, 0.42, 0.95]))) ** 26 * 0.75
    return [0, 1, 2].map((i) => Math.min(1, c[i]! * k * (i === 2 ? 0.96 : 1) + glint)) as unknown as RGB
  }
  const all = bonesIn(sink)
  for (const b of all) {
    const p = plain(b)
    for (let i = 0; i < p.length; i += 3) {
      const t = [p[i]!, p[i + 1]!, p[i + 2]!] as const
      tris.push({ at: t.map((q) => seen(q.at)) as Tri['at'], c: t.map((q) => lit(q.c, q.n, q.shine)) as Tri['c'], loose: t[0].loose })
    }
  }
  const rest = fleshed(sink, hats.length > 2 ? 0 : 1), d = rest.data
  for (let i = 0; i < rest.n; i += 3 * FLOATS) {
    if (d[i + 9]! <= MARK && d[i + 9]! > MARK - kinds.length) continue
    const k = [0, 1, 2].map((c) => i + c * FLOATS)
    tris.push({ at: k.map((j) => seen([d[j]!, d[j + 1]!, d[j + 2]!])) as Tri['at'], c: k.map((j) => lit([d[j + 6]!, d[j + 7]!, d[j + 8]!], [d[j + 3]!, d[j + 4]!, d[j + 5]!], 0.2)) as Tri['c'] })
  }
  const { tris: shown, edge: rough } = visible(tris), print = pressed([...shown.flatMap(cut), ...decals(all, seen)])
  const edge = rough.flatMap((p, i) => { const q = rough[(i + 1) % rough.length]!, n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / LONGEST); return Array.from({ length: n }, (_, k): P2 => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]) })
  const xs = edge.map((p) => p[0]), ys = edge.map((p) => p[1])
  return { print, edge, sheet: smaller(triangles(edge)), low: [Math.min(...xs), Math.min(...ys)], high: [Math.max(...xs), Math.max(...ys)] }
}

/** Cardboard bends, and a triangle does not: none is longer than this. Every edge that is longer is halved, on both of its sides, so that nothing gapes. */
const LONGEST = 0.5
const mid3 = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
function cut(t: Tri): Tri[] {
  const l = [0, 1, 2].map((k) => { const [a, b] = [t.at[k]!, t.at[(k + 1) % 3]!]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }), most = Math.max(...l)
  if (most <= LONGEST) return [t]
  const k = l.indexOf(most), [i, j, o] = [k, (k + 1) % 3, (k + 2) % 3], m = mid3(t.at[i]!, t.at[j]!), c = mid3(t.c[i]!, t.c[j]!)
  return [{ ...t, at: [t.at[i]!, m, t.at[o]!], c: [t.c[i]!, c, t.c[o]!] } as Tri, { ...t, at: [m, t.at[j]!, t.at[o]!], c: [c, t.c[j]!, t.c[o]!] } as Tri].flatMap(cut)
}
const NONE: RGB = [0, 0, 0]
const smaller = (p: readonly P2[]): P2[] => Array.from({ length: p.length / 3 }, (_, i) => cut({ at: [0, 1, 2].map((k): V3 => [...p[i * 3 + k]!, 0]) as unknown as Tri['at'], c: [NONE, NONE, NONE] }))
  .flat().flatMap(({ at }) => at.map(([x, y]): P2 => [x, y]))

/** Those one sees any of, and the line round all of them. */
function visible(tris: readonly Tri[]): { tris: Tri[]; edge: P2[] } {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const { at, loose } of tris) if (!loose) for (const [x, y] of at) (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y))
  const by = Math.ceil(BORDER / FINE) + 3, w = Math.ceil((x1 - x0) / FINE) + 2 * by, h = Math.ceil((y1 - y0) / FINE) + 2 * by
  const depth = new Float32Array(w * h).fill(-1e9), who = new Int32Array(w * h).fill(-1)
  for (const [t, { at, loose }] of tris.entries()) {
    if (loose) continue
    const [a, b, c] = at.map(([x, y, z]) => [(x - x0) / FINE + by, (y - y0) / FINE + by, z] as const) as unknown as [V3, V3, V3]
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(area) < 1e-9) continue
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]) - 0.5)); y <= Math.min(h - 1, Math.max(a[1], b[1], c[1]) - 0.5); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - 0.5)); x <= Math.min(w - 1, Math.max(a[0], b[0], c[0]) - 0.5); x++) {
      const u = ((x + 0.5 - a[0]) * (c[1] - a[1]) - (y + 0.5 - a[1]) * (c[0] - a[0])) / area, v = ((b[0] - a[0]) * (y + 0.5 - a[1]) - (b[1] - a[1]) * (x + 0.5 - a[0])) / area
      if (u < 0 || v < 0 || u + v > 1) continue
      const z = a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * v, i = y * w + x
      if (z > depth[i]!) (depth[i] = z), (who[i] = t)
    }
  }
  const seen = new Uint8Array(tris.length)
  for (const t of who) if (t >= 0) seen[t] = 1
  // Whoever is smaller than a point has none of his own: is he before what one sees there?
  for (const [t, { at: [a, b, c], loose }] of tris.entries()) {
    if (loose || seen[t] || (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 1e-9) continue
    const x = Math.floor(((a[0] + b[0] + c[0]) / 3 - x0) / FINE + by), y = Math.floor(((a[1] + b[1] + c[1]) / 3 - y0) / FINE + by)
    if ((a[2] + b[2] + c[2]) / 3 > depth[y * w + x]! - 0.02) seen[t] = 1
  }
  // The scissors go round at some distance: every point that has him within the border.
  const on = new Uint8Array(w * h), r = BORDER / FINE, q = Math.ceil(r)
  for (let y = q; y < h - q; y++) for (let x = q; x < w - q; x++) {
    const i = y * w + x
    if (who[i]! < 0 || (who[i - 1]! >= 0 && who[i + 1]! >= 0 && who[i - w]! >= 0 && who[i + w]! >= 0)) { if (who[i]! >= 0) on[i] = 1; continue }
    for (let dy = -q; dy <= q; dy++) for (let dx = -q; dx <= q; dx++) if (dx * dx + dy * dy <= r * r) on[i + dy * w + dx] = 1
  }
  // A whisker is as long as the paper is.
  const paper = ([x, y]: V3): boolean => on[Math.floor((y - y0) / FINE + by) * w + Math.floor((x - x0) / FINE + by)] === 1
  return { tris: tris.filter(({ loose, at }, t) => (loose ? at.every(paper) : seen[t])), edge: round(on, w, h).map(([x, y]): P2 => [(x - by) * FINE + x0, (y - by) * FINE + y0]) }
}

/** The line round the largest patch of points, smooth, with no more corners than it needs. */
function round(on: Uint8Array, w: number, h: number): P2[] {
  const is = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h && on[y * w + x] === 1
  let x = 0, y = 0
  while (!is(x, y)) if (++x === w) (x = 0), y++
  // Along the edges of the points, with them on its left.
  const [sx, sy] = [x, y], line: P2[] = []
  let [dx, dy] = [1, 0]
  do {
    line.push([x, y])
    ;[x, y] = [x + dx, y + dy]
    if (is(x + (dx + dy - 1) / 2, y + (dy - dx - 1) / 2)) [dx, dy] = [dy, -dx]
    else if (!is(x + (dx - dy - 1) / 2, y + (dy + dx - 1) / 2)) [dx, dy] = [-dy, dx]
  } while (x !== sx || y !== sy)
  const n = line.length, even = line.map((_, i): P2 => {
    let [a, b] = [0, 0]
    for (let k = -4; k <= 4; k++) { const p = line[(i + k + n) % n]!; (a += p[0] / 9), (b += p[1] / 9) }
    return [a, b]
  })
  // Whoever is hardly beside the straight line between two others is left out.
  const keep = new Set([0, Math.floor(n / 2)])
  const split = (a: number, b: number): void => {
    const [p, q] = [even[a]!, even[b % n]!], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    let [most, at] = [1.1, -1]
    for (let i = a + 1; i < b; i++) { const o = even[i]!, d = Math.abs((q[0] - p[0]) * (o[1] - p[1]) - (q[1] - p[1]) * (o[0] - p[0])) / l; if (d > most) [most, at] = [d, i] }
    if (at < 0) return
    keep.add(at)
    split(a, at)
    split(at, b)
  }
  split(0, Math.floor(n / 2))
  split(Math.floor(n / 2), n)
  return [...keep].sort((a, b) => a - b).map((i) => even[i]!)
}

/** The holes one sees from there: on the side, x, y and how large; and round its tread, how far round, how far across and how large (draw/curd.ts). */
const HOLES: readonly V3[] = [[-0.49, 0.34, 0.2], [0.115, 0.615, 0.132], [0.215, 0.118, 0.186], [0.631, 0.29, 0.094], [0.492, -0.37, 0.156], [-0.281, -0.064, 0.082], [-0.53, -0.37, 0.145], [-0.119, 0.362, 0.052], [-0.16, 0.72, 0.045], [-0.68, 0.02, 0.05]]
const TREAD: readonly V3[] = [[0.95, 0.09, 0.15], [1.33, -0.17, 0.075], [1.62, 0.12, 0.1], [2.02, -0.1, 0.165], [2.42, 0.18, 0.07], [2.72, -0.14, 0.09], [3.06, 0.06, 0.155], [3.5, -0.18, 0.08], [3.74, 0.13, 0.11], [4.16, -0.06, 0.165], [4.56, 0.18, 0.075], [4.8, -0.15, 0.1], [5.2, 0.08, 0.14]]
const PIT: RGB = [0.72, 0.36, 0.03], DEEP: RGB = [0.5, 0.2, 0.03], LIP: RGB = [1, 0.86, 0.36], WHITE: RGB = [1, 0.99, 0.93], GULLET: RGB = [0.3, 0.045, 0.07], TONGUE: RGB = [0.98, 0.42, 0.42], INK: RGB = [0.16, 0.05, 0.07]
const circle = (n: number, f: (c: number, s: number) => V3): V3[] => Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * 2 * Math.PI), Math.sin((i / n) * 2 * Math.PI)))

/** What the shaders paint onto him, laid onto the print by hand: his eyes, his mouth, the bolt on his helmet, the holes. */
function decals(all: readonly Bones[], seen: (p: V3) => V3): Tri[] {
  const out: Tri[] = []
  /** A piece of coloured paper, round its first point. */
  const lay = (p: readonly V3[], c: RGB, lift: number): void => { for (let i = 2; i < p.length; i++) out.push({ at: [p[0]!, p[i - 1]!, p[i]!], c: [c, c, c], lift }) }
  const him = all.find((b) => b.kind === 'mouse')?.all, wheel = all.find((b) => b.kind === 'wheel')?.all[0]
  if (wheel) {
    const on = (p: V3): V3 => seen(pointOf(wheel, p))
    const hole = (at: (x: number, y: number) => V3, r: number): void => {
      lay(circle(14, (c, s) => on(at(c * r, s * r))), PIT, 0.008)
      // In it lies its own shadow, and its far rim shines.
      lay(circle(10, (c, s) => { const [x, y, z] = on(at(c * r * 0.8, s * r * 0.8)); return [x - r * 0.13, y + r * 0.13, z] }), DEEP, 0.013)
      const rim = Array.from({ length: 6 }, (_, i) => -1.9 + (i / 5) * 2.4)
      for (let i = 1; i < rim.length; i++) {
        const [a, b] = [rim[i - 1]!, rim[i]!], p = (e: number, k: number): V3 => { const [x, y, z] = on(at(0, 0)), q = on(at(r, 0)), l = Math.hypot(q[0] - x, q[1] - y) / r || 1; return [x + Math.cos(e) * r * k * Math.min(1, l), y + Math.sin(e) * r * k, z] }
        lay([p(a, 0.99), p(a, 1.12), p(b, 1.12), p(b, 0.99)], LIP, 0.011)
      }
    }
    for (const [x, y, r] of HOLES) hole((a, b) => [x + a, y + b, 0.485], r)
    for (const [a, z, r] of TREAD) {
      const n = seen(pointOf({ ...wheel, o: [0, 0, 0] }, [Math.sin(a), -Math.cos(a), 0]))
      if (n[2] > 0.25) lay(circle(11, (c, s) => on([0.998 * Math.sin(a + c * r), -0.998 * Math.cos(a + c * r), z + s * r])), PIT, 0.008), lay(circle(9, (c, s) => on([0.998 * Math.sin(a + c * r * 0.75 + r * 0.1), -0.998 * Math.cos(a + c * r * 0.75 + r * 0.1), z + s * r * 0.75])), DEEP, 0.013)
    }
  }
  if (!him) return out
  const head = him[0]!, lid = him[1]!, face = head.act, big = Math.hypot(...head.x), bare = him[2]!.act[0]
  // A box over his head hides all of it.
  if (bare > 1.5) return out
  for (const side of [-1, 1]) {
    const [x, y, z] = seen(pointOf(head, [0.6, 0.004, side * 0.42])), r = 0.18 * big, at = (dx: number, dy: number, size: number, c: RGB, over: number, wide = 1): void => lay(circle(14, (a, b) => [x + dx * r + a * size * r * wide, y + dy * r + b * size * r, z]), c, over)
    at(0, 0, 1.02, [0.12, 0.05, 0.07], 0.01)
    at(0, -0.08, 0.8, [0.55, 0.28, 0.09], 0.014)
    at(0, 0.02, 0.62, [0.05, 0.02, 0.04], 0.018)
    at(-0.3, 0.36, 0.24, WHITE, 0.022)
    at(0.36, -0.36, 0.1, WHITE, 0.022)
  }
  // Wide open, as whoever is photographed on a cheese has it.
  const gape = Math.max(0.55, face[2]), w = 0.27, mouth = (u: number, v: number): V3 => { const z = u * w, y = -0.3 - 0.075 * gape + v * 0.135 * gape + 0.1 * u * u; return seen(pointOf(head, [0.64 + 0.26 * Math.exp(-(((y + 0.2) / 0.22) ** 2) - (z / 0.27) ** 2), y, z])) }
  lay(circle(20, (c, s) => mouth(c * 1.09, s * 1.09 + (s > 0 ? 0 : -0.1))), INK, 0.01)
  lay(circle(20, (c, s) => mouth(c, s > 0 ? s * 0.8 : s)), GULLET, 0.014)
  lay(circle(12, (c, s) => mouth(c * 0.6, -0.55 + s * 0.38)), TONGUE, 0.018)
  lay([mouth(-0.13, 0.86), mouth(-0.12, 0.2), mouth(0.17, 0.2), mouth(0.18, 0.86)], WHITE, 0.022)
  if (bare <= 0.5) {
    const badge = (z: number, y: number): V3 => { const a = 0.456 + y * 0.318; return seen(pointOf(lid, [0.76 * Math.cos(a) * Math.cos(z * 0.29), 0.615 * Math.sin(a), 0.74 * Math.cos(a) * Math.sin(z * 0.29)])) }
    lay(circle(22, (c, s) => badge(c * 1.04, s * 1.04)), WHITE, 0.01)
    lay(circle(22, (c, s) => badge(c * 0.9, s * 0.9)), [0.92, 0.1, 0.07], 0.014)
    lay([badge(-0.31, -0.08), badge(0.1, -0.08), badge(0.35, 0.734), badge(-0.06, 0.734)], WHITE, 0.018)
    lay([badge(-0.098, 0.115), badge(0.032, -0.72), badge(0.36, 0), badge(0.36, 0.115)], WHITE, 0.018)
  }
  return out
}

/** All of it as flat as a photograph: what lay before something else lies a hair before it. */
function pressed(tris: readonly Tri[]): Print {
  let [near, far] = [-Infinity, Infinity]
  for (const { at } of tris) for (const p of at) (near = Math.max(near, p[2])), (far = Math.min(far, p[2]))
  const print: Print = { at: new Float32Array(tris.length * 9), c: new Float32Array(tris.length * 9), n: tris.length * 3 }
  for (const [t, { at, c, lift = 0 }] of tris.entries()) for (let k = 0; k < 3; k++) {
    print.at.set([at[k]![0], at[k]![1], 0.006 + lift + (THICK * (at[k]![2] - far)) / (near - far)], t * 9 + k * 3)
    print.c.set(c[k]!, t * 9 + k * 3)
  }
  return print
}
