import { add, box, cross, dice, mix3, mul, sub, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { STUFF, type Paint, type Prop, type Site } from '../../../types'
import { ALP } from '../../stuff'
import type { Sown } from '../../flora/sown'
import { between, cap, CUT, each, flatOn, GREY, hewn, MOSS, moss, once, paler, place, pole, SILVER, skin } from '../hut/timber'
import { cord, flowing, lathe } from '../yard/form'
import { swings, WIDE } from '../alp/made'
import { BATHS, BOWL, FENCE, GATE, GROUND, HOUSE, NORTH, TORN, TROUGH, WAY_IN, WEST } from './plan'
import { GOLD } from './straw'

// The yard: earth that claws have turned over for thirty years, a fence of wire netting round it, and what stands about in one.

const IRON: RGB = [0.44, 0.43, 0.41], RUST: RGB = [0.36, 0.19, 0.1], TIN: RGB = [0.56, 0.57, 0.58]
/** Metres inside the fence, and below 0 outside of it. */
export function within(x: number, z: number): number {
  let [far, inn] = [Infinity, false]
  for (let i = 0; i < FENCE.length; i++) {
    const [ax, az] = FENCE[i]!, [bx, bz] = FENCE[(i + 1) % FENCE.length]!, [dx, dz] = [bx - ax, bz - az], t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
    far = Math.min(far, Math.hypot(ax + dx * t - x, az + dz * t - z))
    if (az > z !== bz > z && x < ax + (dx * (z - az)) / dz) inn = !inn
  }
  return inn ? far : -far
}
const lane = (x: number, z: number): number => Math.min(...WAY_IN.slice(1).map(([bx, bz], i) => { const [ax, az] = WAY_IN[i]!, [dx, dz] = [bx - ax, bz - az], t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(ax + dx * t - x, az + dz * t - z) }))

export function land(x: number, z: number): number {
  const w = within(x, z)
  let y = GROUND + 0.16 * hills(x / 7, z / 7, 91) + 0.05 * hills(x / 2.4, z / 2.4, 92)
  // Over the years they have dug it out: outside of the fence it is higher.
  y += 0.5 * (1 - rise(-3, 3, w)) + 0.3 * rise(8, 0, w)
  for (const [bx, bz, r] of BATHS) { const d = Math.hypot(x - bx, z - bz) / r; if (d < 1.5) y += 0.3 * Math.exp(-(((d - 1.08) / 0.22) ** 2)) - 0.75 * (1 - rise(0, 1, d)) }
  return y
}
const DUST: RGB = [0.6, 0.47, 0.32], EARTH: RGB = [0.4, 0.29, 0.19], GREENISH: RGB = [0.42, 0.45, 0.24]
export function paint(x: number, z: number): Paint | null {
  const w = within(x, z), rag = 3.2 * hills(x / 6, z / 6, 93) + 1.4 * hills(x / 2.3, z / 2.3, 94)
  if (lane(x, z) < 3 + 0.4 * rag && w < 6) return { floor: 'dirt', tint: [0.52, 0.4, 0.27] }
  if (w + rag < 2.2) return null
  // Dusty in the open, dark and damp along the house, and trodden out where they bathe.
  const bath = Math.min(...BATHS.map(([bx, bz, r]) => Math.hypot(x - bx, z - bz) / r)), shade = rise(5, 0, Math.max(Math.abs(x - HOUSE.x) - HOUSE.hx, Math.abs(z - HOUSE.z) - HOUSE.hz))
  const c = mix3(mix3(DUST, EARTH, 0.55 * rise(-0.1, 0.7, hills(x / 11, z / 11, 95)) + 0.35 * shade), GREENISH, 0.5 * rise(6, 1.5, w + rag))
  return { floor: 'dirt', tint: mix3(c, [0.66, 0.54, 0.39], rise(1.3, 0.8, bath) * 0.8) }
}
/** Outside along the fence nobody mows; before the hole they have trodden it down, and from the path one sees in. */
export const FLORA: readonly Sown[] = [
  // Nothing flowers here: they would have eaten it.
  { at: [-152, 104], size: [66, 62], flowers: 0 },
  // Where hens have been for thirty years nothing grows, not even beside the path.
  ...([[-148, 110, 33], [-121, 100, 19], [-178, 104, 17], [-150, 84, 24]] as const).map(([x, z, r]): Sown => ({ at: [x, z], size: r, soft: 2, grass: 0, thick: 0, flowers: 0 })),
  { at: FENCE[0]!, along: FENCE.slice(0, 5), size: 4.2, soft: 2, grass: 5.4, thick: 1 },
  { at: FENCE[8]!, along: FENCE.slice(8, 17), size: 4.2, soft: 2, grass: 5.4, thick: 1 },
  // From the path one looks in here.
  { at: [-110, 146], along: [[-101, 156], [-110, 147], [-119, 140], [-133, 147]], size: 10, soft: 3, grass: 0.7, thick: 1, flowers: 0 },
  // And where one stands to look.
  { at: [-107, 167], along: [[-133, 142], [-121, 153], [-108, 165], [-94, 178]], size: 10, soft: 3, grass: 0.65, flowers: 0 },
  { at: WAY_IN[0]!, along: WAY_IN.slice(0, 3), size: 5, soft: 2.5, grass: 0.6 },
  { at: [-206, 100], size: [10, 20], soft: 6, grass: 0.9, flowers: 0.5 },
]

/** A net of wire, as it comes off the roll: six corners to a mesh, twisted where two wires run together. `out` says where a point of it is now, or that it is torn. */
const MESH = 1.18
function netting(s: Sink, long: number, high: number, seed: number, out: (u: number, v: number) => V3 | null, step = 1): void {
  const w = MESH * step, h = w * 0.5, rows = Math.floor(high / (h * 1.5)), cols = Math.floor(long / w), r = 0.036 * Math.sqrt(step)
  const wire = (a: V3 | null, b: V3 | null, k: number, n: number): void => {
    if (!a || !b) return
    const g = unit(sub(b, a)), x = unit(cross(g, [0.2, 0.1, 0.97])), y = cross(g, x), c = mix3(IRON, RUST, Math.max(0, hills(n * 0.31 + seed, k, 96)) * 1.3)
    const row = (p: V3): V3[] => [0, 1, 2].map((j) => add(add(p, x, Math.cos(j * 2.094) * r * k), y, Math.sin(j * 2.094) * r * k))
    skin(s, [row(b), row(a)], c, ALP.iron)
  }
  // Each mesh has a short twisted side upright and two slanting ones above it.
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = (i + (j % 2) * 0.5) * w, v = j * h * 1.5
    if (u > long) continue
    const [a, b] = [out(u, v), out(u, v + h)]
    wire(a, b, 1.5, i + j * 31)
    if (j < rows) { if (u + w / 2 <= long) wire(b, out(u + w / 2, v + h * 1.5), 1, i + j * 37); if (u - w / 2 >= 0) wire(b, out(u - w / 2, v + h * 1.5), 1, i + j * 41) }
  }
}
const HIGH = 12.6
/** Where the hole is in its field: metres along it, half as wide, as high. */
export const GAP = { half: 3.5, high: 6.9 } as const
function* fence(site: Site): Generator<void, void, void> {
  const top: V3[] = [], foot: V3[] = []
  for (const [i, [x, z]] of FENCE.entries()) {
    const y = site.land(x, z), lean = 0.9 * (dice(i + 3) - 0.5), a: V3 = [x, y - 1, z], b: V3 = [x + lean, y + 13.6 + 1.6 * dice(i + 9), z + 0.9 * (dice(i + 6) - 0.5)], w = between(a, b, [0, 0, 1])
    once(site, `yard.post${i}`, w.f.o, w.yaw, w.roll, (s) => {
      pole(s, w.f, { half: w.half, r: [0.86, 0.66], c: each(mix3(SILVER, GREY, dice(i)), i + 200), seed: i + 210, sides: 9, crook: 0.42, knots: 6, every: 2.2 })
      for (let k = 0; k < 3; k++) { const c = Math.cos(k * 2 + i), q = Math.sin(k * 2 + i); moss(s, flatOn([x + c * 0.78, y + 0.2 + dice(k + i), z + q * 0.78], unit([c, 0.25, q]), k), 0.45, 0.2, i * 5 + k, each(MOSS, k, 0.2)) }
    }, { solid: true, floor: 'wood', seen: 420 })
    top.push(b)
    foot.push([x, y, z])
  }
  yield
  for (let i = 0; i < FENCE.length; i++) {
    if (i === GATE) { gate(site, foot[i]!, foot[i + 1]!); continue }
    const next = (i + 1) % FENCE.length, [a, b] = [foot[i]!, foot[next]!], go = unit([b[0] - a[0], 0, b[2] - a[2]]), long = Math.hypot(b[0] - a[0], b[2] - a[2]), n: V3 = [go[2], 0, -go[0]], torn = i === TORN, mid = long / 2 - 0.6
    const [ta, tb] = [top[i]!, top[next]!], o: V3 = add(a, [n[0] * -0.75, 0, n[2] * -0.75])
    /** It hangs in bays from the upper wire, is trodden out at its foot, and the posts lean. */
    const at = (u: number, v: number): V3 | null => {
      const k = u / long, lie = v / HIGH, bay = 0.5 * hills(u / 4 + i * 7, v / 5, 97) * Math.sin(Math.PI * k), x = add(o, go, u), y = site.land(x[0], x[2]) + 0.1 + v * (1 - 0.05 * Math.sin(Math.PI * k)) - 0.25 * Math.sin(Math.PI * k) * lie
      const lean = [((ta[0] - a[0]) * (1 - k) + (tb[0] - b[0]) * k) * lie, ((ta[2] - a[2]) * (1 - k) + (tb[2] - b[2]) * k) * lie] as const
      let p: V3 = [x[0] + lean[0] + n[0] * bay, y, x[2] + lean[1] + n[2] * bay]
      if (torn) {
        const d = Math.hypot((u - mid) / GAP.half, v / GAP.high)
        if (d < 1) return null
        // Its edge is bent up and out, the way he always goes.
        const curl = rise(1.75, 1, d) * 1.5
        p = add(add(p, n, curl * (0.8 + 0.5 * hills(u * 1.3, v, 98))), [0, 0.55 * curl * (v > 2 ? 1 : 0.1), 0])
      }
      return p
    }
    const c: V3 = add(add(o, go, long / 2), [0, 6, 0]), yaw = Math.atan2(-go[2], go[0])
    once(site, `yard.net${i}`, c, yaw, 0, (s) => {
      netting(s, long, HIGH, i, at)
      // The upper wire and the one in the middle are pulled tight; staples hold them to the posts.
      for (const v of torn ? [HIGH] : [HIGH, 6.4]) cord(s, Array.from({ length: 13 }, (_, k) => at((long * k) / 12, v)!), 0.06, mix3(IRON, RUST, 0.35), ALP.iron, 4)
      if (torn) for (let k = 0; k < 11; k++) { const q = (k / 10) * Math.PI, p = at(mid + Math.cos(q) * GAP.half * 1.12, Math.max(0.05, Math.sin(q) * GAP.high * 1.12)); if (p) { const g: V3 = add(add(mul(n, 0.7 + 0.8 * dice(k)), go, -Math.cos(q) * 0.7), [0, -Math.sin(q) * 0.4 + 0.5 * dice(k + 4), 0]); cord(s, flowing([p, add(p, g, 0.55), add(add(p, g, 0.8), [0, 0.35, 0])], 3), 0.04, RUST, ALP.iron, 3) } }
    }, { seen: 260, plain: 62, thins: true, far: (s) => netting(s, long, HIGH, i, (u, v) => (torn && Math.hypot((u - mid) / GAP.half, v / GAP.high) < 1 ? null : at(u, v)), 2.4) })
    // One runs into it and is thrown back softly; the eye looks through. Before the lens it gets thinner and stays: where it had been taken out of the picture a stranger rode at it three times (2027-01-01).
    site.draw((s) => {
      const part = (u0: number, u1: number, v0: number): void => { const m = add(o, go, (u0 + u1) / 2); box(s, { o: [m[0], site.land(m[0], m[2]) + (v0 + HIGH) / 2, m[2]], x: go, y: [0, 1, 0], z: n }, [(u1 - u0) / 2, (HIGH - v0) / 2 + (v0 ? 0 : 0.6), 0.12], IRON) }
      if (torn) { part(0, mid - GAP.half, 0); part(mid + GAP.half, long, 0); part(mid - GAP.half, mid + GAP.half, GAP.high + 0.5) } else part(0, long, 0)
    }, { solid: 'only', airy: true, floor: 'metal' })
    if (i % 4 === 3) yield
  }
}

/** The same hands have hung it as the one on the round; it hangs between two posts of the fence, and he pushes it open from either side. */
function gate(site: Site, a: V3, b: V3): void {
  const go = unit([b[0] - a[0], 0, b[2] - a[2]]), long = Math.hypot(b[0] - a[0], b[2] - a[2]), inn: V3 = [go[2], 0, -go[0]], from = (long - WIDE) / 2, lies = (d: number, side: number): V3 => { const p = add(add(a, go, d), inn, side * (within(a[0] + go[0] * 3 + inn[0] * 3, a[2] + go[2] * 3 + inn[2] * 3) > 0 ? 1 : -1)); return [p[0], site.land(p[0], p[2]), p[2]] }
  const hinge = lies(from, 0), catches = lies(from + WIDE, 0)
  swings(site, { id: 'hens.door', hinge, catches, stay: lies(from - 3.8, 3.4), ground: Math.max(hinge[1], catches[1], lies(long / 2, 0)[1]), posts: false })
}

/** The trough: half a trunk, hollowed with an adze, its rim gnawed by beaks. */
const GRAIN: Prop = {
  id: 'hens.grain', plain: 22, seen: 70,
  draw: (s) => grain(s, { ...WORLD, o: [0, 0.09, 0] }, 8, 8),
  far: (s) => grain(s, { ...WORLD, o: [0, 0.09, 0] }, 4, 4),
}
export function grain(s: Sink, f: Frame, round = 7, n = 5): void {
  const rows = Array.from({ length: n + 1 }, (_, i) => { const u = -Math.cos((i / n) * Math.PI), r = 0.105 * Math.sqrt(Math.max(0.01, 1 - Math.abs(u) ** 2.2)); return Array.from({ length: round }, (_, k): V3 => { const a = (k / round) * Math.PI * 2, dent = Math.exp(-((a - Math.PI) ** 2) / 0.12) * 0.35; return place(f, [u * 0.2, -Math.cos(a) * r * (1 - dent), Math.sin(a) * r * 1.1]) }) })
  skin(s, rows, (i) => paler([0.76, 0.66, 0.16], i ? 1 : 0.7), 1)
}
/** Where a grain lies that has been spilled, so far from the trough. */
export const spilt = (i: number): readonly [x: number, z: number] => { const a = dice(i * 3 + 7) * 6.28, d = 1.9 + 7 * dice(i * 5 + 1) ** 1.7; return [TROUGH.x + 3.4 + Math.cos(a) * d * 1.15, TROUGH.z + 4.2 + Math.sin(a) * d * 0.8] }
function trough(site: Site): void {
  const { x, z, long, half, high } = TROUGH, y = site.land(x, z), f: Frame = { o: [x, y, z], x: unit([1, 0, 0.12]), y: [0, 1, 0], z: unit([-0.12, 0, 1]) }
  once(site, 'yard.trough', f.o, Math.atan2(-f.x[2], f.x[0]), 0, (s) => {
    const n = 16, m = 9, rows = Array.from({ length: n + 1 }, (_, i) => {
      const u = (i / n) * 2 - 1, q = (k: number): number => 0.07 * hills(u * long * 0.7, k * 2, 101), end = Math.abs(u) > 0.88, row: V3[] = []
      for (let k = 0; k <= m; k++) { const a = Math.PI * (k / m), r = half * (1 + q(k)) * 1.02; row.push(place(f, [u * long, 0.25 + high - Math.sin(a) * high * 0.98 * (1 + q(k + 9)), Math.cos(a) * r])) }
      for (let k = 0; k <= m; k++) { const a = Math.PI * (1 - k / m), r = half * 0.76, deep = end ? 0.04 : high * 0.7; row.push(place(f, [u * long, 0.25 + high - (k === 0 || k === m ? -0.02 : 0) - Math.sin(a) * deep + 0.4 * q(k + 20), Math.cos(a) * r])) }
      return row
    })
    skin(s, rows, (_, k) => (k < m ? each(GREY, k + 3, 0.12) : k === m || k === 2 * m + 1 ? paler(SILVER, 1.12) : [0.36, 0.28, 0.19]), ALP.beam)
    for (const [row, k] of [[rows[0]!, -1], [rows[n]!, 1]] as const) cap(s, k > 0 ? row.slice(0, m + 1) : row.slice(0, m + 1).reverse(), mul(f.x, k), CUT, ALP.cut)
    // Two pegs keep it from rolling.
    for (const u of [-0.7, 0.72]) hewn(s, { ...f, o: place(f, [u * long, 0.16, 0]), x: f.z, z: mul(f.x, -1) }, { half: [half + 0.7, 0.2, 0.3], c: each(SILVER, u * 9), seed: 140 + u })
  }, { solid: true, floor: 'wood', seen: 200 })
  for (let i = 0; i < 120; i++) { const u = dice(i * 3) * 2 - 1, w = dice(i * 7) * 2 - 1, p = place(f, [u * long * 0.84, 0.35 + high * (1 - 0.7 * Math.sqrt(1 - 0.666 * w * w)) + 0.07 * dice(i + 5), w * half * 0.62]); site.put(GRAIN, p[0], p[2], { y: p[1], abs: true, yaw: i * 2.1, tilt: [dice(i) - 0.5, 0.7 * (dice(i + 2) - 0.5)] }) }
  for (let i = 0; i < 150; i++) { const [a, b] = spilt(i); site.put(GRAIN, a, b, { y: 0.02, yaw: i * 1.7 }) }
}
/** Beaten out of one sheet; it has been trodden on. */
function tinware(site: Site): void {
  const [x, , z] = BOWL, y = site.land(x, z)
  site.draw((s) => {
    lathe(s, [x, y + 0.02, z], [0.03, 1, 0.02], [[0, 1.9], [0.1, 2.05], [0.9, 2.55], [1.36, 2.86], [1.46, 3.02], [1.5, 2.96], [1.42, 2.84], [0.95, 2.5], [0.3, 2.05], [0.16, 1.4], [0.16, 0]], (_u, v, p) => mix3(TIN, v > 0.55 ? [0.4, 0.41, 0.42] : RUST, v > 0.55 ? 0.4 : 0.5 * Math.max(0, hills(p[0], p[2] + p[1], 103))), ALP.tin, { segs: 34, dents: 0.12, n: 5 })
  }, { solid: true, floor: 'metal', seen: 260 })
  site.draw((s) => { const r = 2.62, n = 26; s.room(n * 3); for (let i = 0; i < n; i++) for (const a of [null, i + 1, i]) { const q = a === null ? null : (a / n) * Math.PI * 2; s.corner(x + (q === null ? 0 : Math.cos(q) * r), y + 1.1, z + (q === null ? 0 : Math.sin(q) * r), 0, 1, 0, [0.3, 0.38, 0.4], STUFF.water) } }, { seen: 200, flat: true })
  // The bucket, upside down; on it one sits to wash feet, or to look at hens.
  const o: V3 = [-172, site.land(-172, 100), 100]
  site.draw((s) => {
    lathe(s, o, [0.04, 1, -0.03], [[0, 3], [0.12, 3.08], [0.24, 3], [0.36, 2.94], [2, 2.72], [2.1, 2.78], [2.2, 2.7], [4.6, 2.36], [4.86, 2.34], [4.96, 2.24], [4.88, 2.12], [4.8, 0]], (_u, v, p) => mix3(TIN, RUST, 0.6 * Math.max(0, hills(p[0] * 0.8, p[1] * 0.8 + p[2], 104)) + (v < 0.2 ? 0.25 : 0)), ALP.tin, { segs: 32, dents: 0.1, n: 9 })
    cord(s, flowing([[o[0] - 3.1, o[1] + 0.5, o[2] + 0.4], [o[0] - 3.4, o[1] + 0.2, o[2] + 2], [o[0] - 1.6, o[1] + 0.12, o[2] + 3.9], [o[0] + 1.4, o[1] + 0.12, o[2] + 3.9], [o[0] + 3, o[1] + 0.3, o[2] + 1.8], [o[0] + 3.05, o[1] + 0.5, o[2] + 0.3]], 5), 0.1, [0.4, 0.39, 0.38], ALP.iron, 6)
  }, { solid: true, floor: 'metal', seen: 320 })
}
/** A cart wheel that has no cart any more: twelve spokes, one of them gone, a tyre of iron. */
function wheel(site: Site): void {
  const R = 7.6, y = site.land(WEST - 4, 84), lean = 0.24, o: V3 = [WEST - 2.2 - Math.sin(lean) * R * 0.2, y + R * Math.cos(lean) - 0.3, 83.5]
  const f: Frame = { o, x: [0, 0, 1], y: [Math.sin(lean), Math.cos(lean), 0], z: [-Math.cos(lean), Math.sin(lean), 0] }, on = (a: number, r: number, w: number): V3 => place(f, [Math.cos(a) * r, Math.sin(a) * r, w])
  site.draw((s) => {
    const n = 48, ring = (r0: number, r1: number, w: number, c: (i: number) => RGB, stuff: number): void => skin(s, Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2, k = 1 + 0.006 * Math.sin(a * 6); return [on(a, r1 * k, w), on(a, r1 * k, -w), on(a, r0, -w * 0.94), on(a, r0, w * 0.94)] }), (i) => c(i), stuff)
    ring(R - 0.95, R - 0.12, 0.5, (i) => each(SILVER, Math.floor(i / 8) + 3, 0.16), ALP.beam)
    ring(R - 0.13, R + 0.06, 0.52, (i) => mix3(RUST, IRON, 0.3 + 0.3 * dice(i)), ALP.iron)
    for (let i = 0; i < 12; i++) if (i !== 4) { const a = (i / 12) * Math.PI * 2 + 0.1, w = between(on(a, 0.9, 0), on(a, R - 0.8, 0), f.z); hewn(s, w.f, { half: [w.half, 0.24, 0.32], c: each(SILVER, i + 5), seed: i + 150, e: 0.12 }) }
    skin(s, ([[-1.15, 0.62], [-1.05, 0.95], [-0.5, 1.2], [0.5, 1.2], [1.05, 0.95], [1.2, 0.62]] as const).map(([w, r]) => Array.from({ length: 14 }, (_, k) => on((k / 14) * Math.PI * 2, r, w))), each(GREY, 6), ALP.beam)
    for (const w of [-0.75, 0.75]) skin(s, [w - 0.14, w + 0.14].map((q) => Array.from({ length: 14 }, (_, k) => on((k / 14) * Math.PI * 2, 1.2, q))), RUST, ALP.iron)
    for (const w of [-1.16, 1.21]) cap(s, Array.from({ length: 14 }, (_, k) => on(((w > 0 ? k : 14 - k) / 14) * Math.PI * 2, 0.62, w)), mul(f.z, Math.sign(w)), [0.05, 0.04, 0.035], ALP.beam)
  }, { solid: true, floor: 'wood', seen: 420 })
}

/** A nettle, as high as a man's hip: four edges to its stem, leaves in crossed pairs, each with teeth, and small green tassels. */
const nettle = (seed: number): Prop => {
  const draw = (s: Sink, near: 0 | 1 | 2): void => {
    const full = near === 0, high = 12, bend = 1.4 * (dice(seed) - 0.5), at = (u: number): V3 => [bend * u * u, high * u, 0.7 * (dice(seed + 1) - 0.5) * u * u]
    skin(s, (full ? [0, 0.3, 0.6, 1] : [0, 1]).map((u) => { const p = at(u), r = 0.17 * (1 - 0.7 * u); return (full ? [0, 1, 2, 3] : [0, 1, 2]).map((k): V3 => [p[0] + Math.cos((k * Math.PI * 2) / (full ? 4 : 3)) * r, p[1], p[2] + Math.sin((k * Math.PI * 2) / (full ? 4 : 3)) * r]) }).map((r) => r.reverse()), [0.3, 0.38, 0.16], ALP.stalk)
    const pairs = [9, 8, 6][near]!
    for (let i = 0; i < pairs; i++) for (const k of [0, 1]) {
      const u = 0.2 + (0.78 * i) / (pairs - 1), a = i * 1.571 + k * Math.PI + 0.3 * (dice(seed + i) - 0.5), long = (3.3 - 2.3 * u ** 2) * (0.85 + 0.3 * dice(seed + i * 3 + k)), wide = long * 0.3, o = at(u), g: V3 = [Math.cos(a), 0, Math.sin(a)], w: V3 = [-g[2], 0, g[0]], n = [12, 5, 3][near]!
      const mid = (t: number): V3 => add(add(o, g, long * t), [0, 0.42 * long * t - 0.95 * long * t * t, 0]), c = each(mix3([0.17, 0.33, 0.1], [0.3, 0.46, 0.14], u), seed + i * 5 + k, 0.2)
      for (const q of [1, -1]) skin(s, Array.from({ length: n + 1 }, (_, j) => { const t = near ? (j / n) ** 1.1 : j / n, e = wide * 1.05 * Math.sin(Math.min(1, t ** 0.82 * 0.94 + 0.06) * Math.PI) ** 0.85 * (full && j % 2 ? 1.07 : 0.95) * (j === n ? 0.02 : 1), m = mid(t); return q > 0 ? [add(add(m, w, e), [0, 0.18 * e, 0]), m] : [m, add(add(m, w, -e), [0, 0.18 * e, 0])] }), c, ALP.leaf, false)
      if (full && u > 0.45 && dice(seed + i * 9 + k) > 0.35) for (const q of [-0.3, 0.3]) cord(s, [o, add(add(o, g, 0.5), w, q), add(add(add(o, g, 0.75), w, q * 1.8), [0, -0.9, 0])], (v) => 0.03 + 0.06 * v, [0.42, 0.5, 0.24], ALP.leaf, 3)
    }
  }
  // (Of two pieces each its leaves had been a wall of flat triangles behind the hens: a stranger, 2027-01-02.)
  return { id: `hens.nettle${seed}`, plain: 18, seen: 300, between: { upto: 75, draw: (s) => draw(s, 1) }, draw: (s) => draw(s, 0), far: (s) => draw(s, 2) }
}
function nettles(site: Site): void {
  const kinds = [1, 2, 3].map(nettle)
  for (let i = 0; i < 120; i++) {
    const west = i % 5 === 0, x = west ? WEST - 5.5 - 7 * dice(i * 3) : WEST - 2 + (HOUSE.hx * 2 + 8) * dice(i * 3), z = west ? NORTH - 3 + 11 * dice(i * 7) : NORTH - 1.8 - 6.5 * dice(i * 7) ** 1.3
    if (Math.abs(x - WEST + 3) < 2.5 && z > 74) continue
    site.put(kinds[i % 3]!, x, z, { yaw: i * 2.4, size: 0.62 + 0.55 * dice(i + 4), tint: [0.9 + 0.2 * dice(i), 1, 0.9 + 0.2 * dice(i + 1)] })
  }
}

export function* yard(site: Site): Generator<void, void, void> {
  yield* fence(site)
  trough(site)
  yield
  tinware(site)
  wheel(site)
  yield
  nettles(site)
  void GOLD
}
