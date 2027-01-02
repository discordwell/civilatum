import { along, ball, mix3, tube, unit, WORLD, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hash, hills, mix, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { drawn } from '../../drawn'
import { BACK, DRIFT, ENDS, onPath, PATH, ROOF, RUNS, underRoof, type Ground } from './plan'
import { lump, pieces, skin } from './skin'
import { STANDING } from './stone'

// The last snow: a drift under the wall, a tongue of it down the slope, and the roof it has made over the path, hollow underneath, with icicles along its edge.

const WHITE: RGB = [0.8, 0.82, 0.84], DEEP: RGB = [0.3, 0.55, 0.74]
/** Of snow that is as thin as a finger one sees the earth it lies on. */
const SLUSH: RGB = [0.44, 0.39, 0.35]
const tinted = (deep: number, k = 1): RGB => [mix(WHITE[0], DEEP[0], deep) * k, mix(WHITE[1], DEEP[1], deep) * k, mix(WHITE[2], DEEP[2], deep) * k]

/** The roof cut across: metres to the right of the path's middle (to the south, where it is open), and over it; and how deep the ice is one looks into there. From the foot of its back wall up, out to its edge, round that and back over the top. */
const CUT: readonly (readonly [aside: number, high: number, deep: number])[] = [
  [-7.2, -1, 0.5], [-7.9, 0.6, 0.75], [-8.3, 2.6, 0.95], [-7.7, 4.9, 1], [-5.8, 6.9, 1], [-2.6, 8, 0.92], [1, 8.1, 0.8], [3.6, 7.5, 0.6], [5.3, 6.9, 0.42], [6.1, 6.7, 0.28], [6.7, 7.2, 0.16], [6.75, 8.2, 0.08], [6.1, 9.2, 0.03], [4.8, 9.85, 0], [3, 10.1, 0], [0.8, 10.2, 0], [-1.7, 10.2, 0],
]
/** From this point of it on it is the top, and lies on the drift. */
const TOP = CUT.length - 3.4
function cut(k: number): [number, number, number] {
  const i = Math.min(CUT.length - 2, Math.floor(k)), t = k - i, get = (n: number) => CUT[clamp(n, 0, CUT.length - 1)]!
  return [0, 1, 2].map((j) => { const [a, b, c, d] = [get(i - 1)[j]!, get(i)[j]!, get(i + 1)[j]!, get(i + 2)[j]!]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) }) as [number, number, number]
}
/** Where its edge hangs, so many metres along the path: how far out, and how high. */
const edgeAt = (s: number): { out: number; down: number } => ({ out: 0.9 * hills(s / 5.5, 1, 21) + 0.35 * hills(s / 1.7, 2, 22), down: 0.55 * hills(s / 4.1, 3, 23) + 0.25 * hills(s / 1.3, 4, 24) })
/** Hollows as large as a hand, sharp between: warm air has licked them out. */
function licked(a: number, b: number): number {
  let near = 9
  const [i, j] = [Math.floor(a), Math.floor(b)]
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) near = Math.min(near, Math.hypot(i + x + 0.2 + 0.6 * lump((i + x) * 7.3, (j + y) * 3.1, 0.5, 31) - a, j + y + 0.2 + 0.6 * lump((i + x) * 2.7, (j + y) * 9.1, 0.5, 32) - b))
  return Math.min(1, near)
}
/** A point of the roof: metres along the path, and how far round the cut. */
function roofAt(ground: Ground, top: Ground, s: number, k: number): { p: V3; deep: number } {
  const [aside, high, deep] = cut(k), at = onPath(s), e = edgeAt(s), on = Math.exp(-(((k - 9.5) / 2.6) ** 2)), inner = rise(0.5, 2, k) * (1 - rise(7.5, 9, k))
  const a = aside + e.out * on, x = at.x - at.way[1] * a, z = at.z + at.way[0] * a
  const base = ground(at.x, at.z), wave = 0.5 * lump(s / 6, k / 3, 0.5, 33) - 0.25
  let y = base + high + (e.down + 0.2 * hills(s / 9, 5, 25)) * on + (0.55 * licked(s / 2.1, k * 0.85) - 0.3 + wave) * inner
  if (k > TOP - 1) y = Math.max(base + high - 0.25, mix(y, top(x, z) + 0.015, rise(TOP - 1, TOP, k)))
  // The hollows go into the back wall too.
  const back = inner * (1 - rise(3, 4.6, k)) * (0.6 * licked(s / 2.1, k * 0.85) - 0.3)
  return { p: [x + at.way[1] * back, y, z - at.way[0] * back], deep: clamp(deep + inner * 0.3 * (licked(s / 2.1, k * 0.85) - 0.45)) }
}

const icicles: readonly Prop[] = [0, 1, 2, 3, 4].map((i) => ({
  id: `icicle${i}`, seen: 130, plain: 40,
  draw: (s) => icicle(s, i, 9, 16), far: (s) => icicle(s, i, 5, 4),
}))
function icicle(s: Parameters<Prop['draw']>[0], i: number, segs: number, n: number): void {
  const long = [1.1, 1.8, 2.6, 3.5, 4.6][i]!, points: V3[] = Array.from({ length: n + 1 }, (_, k) => [0.022 * Math.sin(k * 0.7 + i), 0.42 - ((long + 0.12) * k) / n, 0.022 * Math.cos(k * 0.6 + i * 2)])
  tube(s, along(points, (u) => (0.045 + 0.05 * long) * (1 - u) ** 0.9 * (1 + 0.07 * Math.sin(u * long * 15 + i) + 0.9 * (1 - rise(0, 0.5 / long + 0.06, u))) + 0.012), { c: [0.74, 0.86, 0.92], stuff: ALP.ice, segs, wave: (a) => 0.1 * Math.sin(a * 3 + i) })
  // And at its point a drop, before it lets go.
  if (n > 4) ball(s, { ...WORLD, o: points[n]! }, [0.03, 0.042, 0.03], [0.74, 0.86, 0.92], ALP.ice, 6)
}
/** Every icicle: metres along the path, where it hangs from, how long it is. */
export interface Icicle { s: number; at: V3; long: number }

/** Metres: as thick it still is where that line goes; so much of that its line goes out and in, in cells so many times finer than the net it lies on; and so much higher it is drawn near there than he stands on it, for its edge is blunt and he sinks in. */
const LIP = 0.3, FRAYS = 0.12, FINE = 3, BLUNT = 0.24
/** How far inside of what the drift covers a point near the path is, less than nothing beside that: its roof has a skin of its own, as far back as its ends go. (Before those the drift begins behind the round of their faces.) */
const free = (x: number, z: number): number => Math.max(-underRoof(x, z) - 0.7, -PATH.near(x, z).aside - BACK + 2)
/** Before and behind the roof the path is open. */
const passes = (x: number, z: number): boolean => { const p = PATH.near(x, z); return p.aside > -6 && underRoof(x, z) < 0 && p.s > ROOF.from - 7 && p.s < ROOF.to + 7 }
/** What stands in the snow is warmer than that: round each stone it has melted, so many metres deep. */
function melted(x: number, z: number): number {
  let deep = 0
  for (const [a, b, r] of STANDING) { const d = Math.hypot(x - a, z - b); if (d < r + 2.6) deep = Math.max(deep, (0.3 + 0.26 * r) * (1 - rise(r + 0.1, r + 2.6, d))) }
  // (But not where somebody comes by: on the way up to the sledge one of them had dug half of it away.)
  return deep && deep * rise(3, 6, Math.min(DRIFT.near(x, z).d, RUNS.near(x, z).d, PATH.near(x, z).d))
}
/** The same way in so many steps of one length. */
function evenly(line: readonly { p: V3; deep: number }[], n: number): { p: V3; deep: number }[] {
  const far = [0]
  for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1]!.p, line[i]!.p]; far.push(far[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])) }
  return Array.from({ length: n + 1 }, (_, k) => {
    const at = (far.at(-1)! * k) / n
    let i = 1
    while (i < line.length - 1 && far[i]! < at) i++
    const [a, b] = [line[i - 1]!, line[i]!], t = clamp((at - far[i - 1]!) / (far[i]! - far[i - 1]! || 1))
    return { p: [mix(a.p[0], b.p[0], t), mix(a.p[1], b.p[1], t), mix(a.p[2], b.p[2], t)], deep: mix(a.deep, b.deep, t) }
  })
}
/** A piece of the drift, as far as it is `there`, cut off along that line; or what is along the line, for who is near: its lip, which runs out into the ground, and the lumps before it. */
function drift(s: Sink, part: 'top' | 'lip', points: readonly V3[], lies: Float32Array, there: Float32Array, W: number, ground: Ground): void {
  interface At { p: V3; n: V3; out: readonly [number, number]; high: number; there: number }
  const known = new Map<number, At>()
  const node = (k: number): At => {
    let q = known.get(k)
    if (!q) {
      const [a, b, c, d] = [points[k - 1]!, points[k + 1]!, points[k - W]!, points[k + W]!], [gx, gz] = [there[k + 1]! - there[k - 1]!, there[k + W]! - there[k - W]!], l = Math.hypot(gx, gz) || 1
      known.set(k, q = { p: points[k]!, n: unit([a[1] - b[1], b[0] - a[0], c[1] - d[1]]), out: [-gx / l, -gz / l], high: lies[k]!, there: there[k]! })
    }
    return q
  }
  const between = (a: At, b: At, t: number): At => { const on = (u: V3, v: V3): V3 => [mix(u[0], v[0], t), mix(u[1], v[1], t), mix(u[2], v[2], t)], [x, z] = [mix(a.out[0], b.out[0], t), mix(a.out[1], b.out[1], t)], l = Math.hypot(x, z) || 1; return { p: on(a.p, b.p), n: unit(on(a.n, b.n)), out: [x / l, z / l], high: mix(a.high, b.high, t), there: mix(a.there, b.there, t) } }
  const put = (p: V3, n: V3, c: RGB): void => s.corner(p[0], p[1], p[2], n[0], n[1], n[2], c, ALP.snow)
  // (Towards its edge it is greyer: wet, and thin enough for the earth to be seen in it.)
  const paint = (q: At): RGB => tinted(0, 1 - 0.14 * (1 - rise(0.3, 1.5, q.high)))
  /** From where it is still as thick as the lip out to where there is nothing: how far out, how deep down (in parts of how thick it is there), which way it looks, and how grey it is there. It runs out flat into the wet ground, and a little under that. (Round and hollow underneath, as snow is, one saw a black hem all the way along it: two art directors, 2027-01-01.) */
  const ROUND: readonly (readonly [out: number, down: number, along: number, up: number, grey: number])[] = [[0, 0, 0.3, 0.95, 1], [0.1, 0.22, 0.62, 0.78, 0.97], [0.21, 0.55, 0.78, 0.62, 0.9], [0.32, 0.84, 0.6, 0.8, 0.78], [0.47, 1.12, 0.42, 0.9, 0.62]]
  const lip = (a: At, b: At): void => {
    const rings = [a, b].map((q) => {
      const [x, , z] = q.p, thick = Math.max(q.p[1] - ground(x, z), 0.05), runs = Math.max(0.6, 1 + 0.7 * hills(x / 1.9, z / 1.9, 42) + 0.12 * hills(x / 0.7, z / 0.7, 43))
      return ROUND.map(([o, d, along, up, grey], i): { p: V3; n: V3; c: RGB } => {
        const [u, v] = [x + q.out[0] * o * runs, z + q.out[1] * o * runs]
        // (As the ground goes there, or on a slope it would end in the air or under it.)
        return { p: [u, i ? ground(u, v) + thick * (1 - d) : q.p[1], v], n: i ? unit([q.out[0] * along, up, q.out[1] * along]) : q.n, c: i ? mix3(tinted(0.02 * i, 0.9 * grey), SLUSH, rise(1.6, 4, i)) : paint(q) }
      })
    })
    const [q, t] = [rings[0]!, rings[1]!]
    for (let i = 1; i < ROUND.length; i++) for (const c of [q[i - 1]!, t[i]!, t[i - 1]!, q[i - 1]!, q[i]!, t[i]!]) put(c.p, c.n, c.c)
  }
  /** One cell, whole or as much of it as there is. */
  const cell = (four: readonly At[]): void => {
    if (four.every((q) => q.there > 0)) { if (part === 'top') for (const n of [0, 1, 2, 0, 2, 3]) put(four[n]!.p, four[n]!.n, paint(four[n]!)); return }
    const ring: (At & { edge?: boolean })[] = []
    four.forEach((a, n) => {
      const b = four[(n + 1) % 4]!
      if (a.there > 0) ring.push(a)
      if (a.there > 0 !== b.there > 0) ring.push({ ...between(a, b, a.there / (a.there - b.there)), edge: true })
    })
    if (part === 'top') {
      s.room(ring.length * 3)
      for (let n = 2; n < ring.length; n++) for (const q of [ring[0]!, ring[n - 1]!, ring[n]!]) put(q.p, q.n, paint(q))
      return
    }
    s.room(90)
    ring.forEach((q, n) => { const next = ring[(n + 1) % ring.length]!; if (!q.edge || !next.edge || q.high > 1.2 || next.high > 1.2) return
      lip(q, next)
      const [x, , z] = q.p, d = hash(Math.round(x * 7), Math.round(z * 7), 61), out = 0.35 + 1.1 * hash(Math.round(x * 7), Math.round(z * 7), 62), [u, v] = [x + q.out[0] * out, z + q.out[1] * out]
      if (d < 0.07) { s.room(504); crumbs(s, d * 90, [0.045, 0.07, 0.055, 0.1, 0.17][Math.floor(d * 71)]! * (0.85 + 0.3 * hash(Math.round(x * 7), Math.round(z * 7), 63)), [u, ground(u, v), v]) }
    })
  }
  for (let j = 1; j < W - 2; j++) for (let i = 1; i < W - 2; i++) {
    const four = [j * W + i, (j + 1) * W + i, (j + 1) * W + i + 1, j * W + i + 1], least = Math.min(...four.map((k) => there[k]!)), most = Math.max(...four.map((k) => there[k]!))
    if (most < -FRAYS) continue
    s.room(6)
    const [a, b, c, d] = four.map(node) as [At, At, At, At]
    if (least > FRAYS) { cell([a, b, c, d]); continue }
    const fine = Array.from({ length: (FINE + 1) ** 2 }, (_, n) => {
      const u = (n % (FINE + 1)) / FINE, v = Math.floor(n / (FINE + 1)) / FINE, q = between(between(a, d, u), between(b, c, u), v), [x, , z] = q.p
      return { ...q, there: q.there + FRAYS * clamp(0.7 * hills(x / 1.9, z / 1.9, 45) + 0.34 * hills(x / 0.7, z / 0.7, 46) * (0.4 + hills(x / 3.1, z / 3.1, 47)), -1, 1) }
    })
    if (fine.every((q) => q.there > 0)) { cell([a, b, c, d].map((q) => ({ ...q, there: 1 }))); continue }
    for (let v = 0; v < FINE; v++) for (let u = 0; u < FINE; u++) { const n = v * (FINE + 1) + u; s.room(6); cell([fine[n]!, fine[n + FINE + 1]!, fine[n + FINE + 2]!, fine[n + 1]!]) }
  }
}

/** What has come off its edge and lies before it for a day, in three sizes, two or three that have melted into one: round, for the sun has been at it, and sunk in a little. (With six corners they were tiles and ice cubes: two art directors, 2027-01-01.) */
function crumbs(s: Sink, seed: number, size: number, [x, y, z]: V3): void {
  const large = size > 0.12, AROUND = large ? 14 : 8, LAYERS = large ? 6 : 3, also = 0.55 + 0.6 * lump(seed, 1.3, 0.5, 53), turn = 6.3 * lump(seed, 7.1, 0.5, 54), c = Math.cos(turn), n = Math.sin(turn)
  const at = (k: number, j: number): V3 => {
    const a = (k / AROUND) * 6.283, u = (j / LAYERS) * 1.8, [i, l, up] = [Math.sin(u) * Math.cos(a), Math.sin(u) * Math.sin(a), Math.cos(u)], on = i * c + l * n
    // Two balls side by side, and the skin round both of them.
    const r = size * (0.84 + 0.3 * lump(2 + 1.1 * Math.cos(a), 2 + 1.1 * Math.sin(a), seed + u, 51)) * (1 + also * on * on * (on > 0 ? 0.9 : 0.35))
    return [x + i * r, y + size * (0.72 * up + 0.02), z + l * r]
  }
  skin(s, Array.from({ length: LAYERS + 1 }, (_, j) => Array.from({ length: AROUND + 1 }, (_, k) => at(k % AROUND, j))).flat(), AROUND + 1, (_p, _n, _i, j) => tinted(0, 1 - (0.14 * j) / LAYERS), ALP.snow, { round: true })
}
export function* snow(site: Site, top: Ground): Generator<void, readonly Icicle[]> {
  const ground: Ground = site.land, seen = drawn(site.land).land, lay: Ground = (x, z) => Math.max(top(x, z) - melted(x, z), ground(x, z) - 0.14)
  // The drift and the tongue, in pieces of twelve metres; each knows one row of its neighbours.
  const D = 0.7, N = 18, W = N + 3
  for (let z0 = -366; z0 < -258; z0 += D * N) for (let x0 = 60; x0 < 274; x0 += D * N) {
    const points: V3[] = [], lies = new Float32Array(W * W), there = new Float32Array(W * W), byPath = x0 > 110 && x0 < 226 && z0 < -284
    let some = false
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const [x, z] = [x0 + (i - 1) * D, z0 + (j - 1) * D], g = ground(x, z), h = lay(x, z), k = j * W + i
      lies[k] = h - g
      points.push([x, h + BLUNT * rise(0.1, 0.45, h - g) * (1 - rise(0.8, 2.4, h - g)), z])
      if (lies[k]! > 0) some = true
      // It ends where it is still half a hand thick, in bays; where a path goes over it wheels and feet have worn it to half of that.
      there[k] = lies[k]! - LIP * (1 + 0.45 * hills(x / 2.9, z / 2.6, 41)) * (lies[k]! > 0 && lies[k]! < 1 ? 0.55 + 0.45 * rise(1, 5, site.road(x, z)) : 1)
      if (byPath) there[k] = passes(x, z) ? -1 : Math.min(there[k]!, free(x, z))
    }
    if (!some) continue
    site.draw((s) => drift(s, 'top', points, lies, there, W, ground), { seen: 900 })
    // (Its lip lies on the land one sees: on the one of the formula it had stood off its bed, a dark gap under it all along. An art director, 2027-01-02.)
    site.draw((s) => drift(s, 'lip', points, lies, there, W, seen), { seen: 130, flat: true })
    // What one stands on is as coarse as a wheel is wide, and has no lip: it goes down to the ground before that, as a ramp, or he would hang in the air where no snow is drawn.
    const coarse: number[] = []
    for (let j = 1; j <= N + 1; j += 2) for (let i = 1; i <= N + 1; i += 2) coarse.push(j * W + i)
    const C = N / 2 + 1, open = (k: number): boolean => byPath && passes(points[k]![0], points[k]![2])
    const floor = coarse.map((k): V3 => { const [x, y, z] = points[k]!; return there[k]! > 0 || (byPath && free(x, z) <= 0) ? [x, y, z] : [x, Math.min(y, y - lies[k]! + 0.02), z] })
    site.draw((s) => skin(s, floor, C, WHITE, ALP.snow, { turn: true, keep: (i, j) => { const q = [j * C + i, j * C + i + 1, (j + 1) * C + i, (j + 1) * C + i + 1].map((k) => coarse[k]!); return q.some((k) => lies[k]! > 0.3) && !q.some(open) } }), { solid: 'only', floor: 'snow' })
    yield
  }
  // The roof.
  const [S, K] = [112, 46], long = ROOF.to - ROOF.from, last = CUT.length - 1
  const rows: { p: V3; deep: number }[][] = []
  for (let j = 0; j <= K; j++) {
    rows.push(Array.from({ length: S + 1 }, (_, i) => {
      const k = (j / K) * last, torn = 0.9 * hills(k / 3.4, i < S / 2 ? 1 : 9, 27) * (1 - rise(TOP - 2.5, TOP - 0.5, k)) * rise(0, 2, k), u = i / S, s = ROOF.from + u * long + torn * (i < S / 2 ? 1 - u * 2 : u * 2 - 1)
      return roofAt(ground, lay, s, k)
    }))
    yield
  }
  // Over the top it goes on, until the drift is as high.
  const skinned = [...rows, ...Array.from({ length: 14 }, (_, j) => Array.from({ length: S + 1 }, (_, i) => { const { x, z, way } = onPath(ROOF.from + (i / S) * long), a = mix(-1.7, -BACK, (j + 1) / 14), [u, v] = [x - way[1] * a, z + way[0] * a]; return { p: [u, lay(u, v) + 0.015, v] as V3, deep: 0 } }))]
  const roof = skinned.flat()
  for (const cols of pieces(S, 14)) {
    site.draw((s) => skin(s, roof.map((q) => q.p), S + 1, (_p, _n, i, j) => { const { deep } = roof[j * (S + 1) + i]!; return tinted(deep, (1 - 0.3 * deep * (1 - rise(2, 14, j))) * (1 - 0.5 * (1 - rise(1, 6, j)))) }, ALP.snow, { cols }), { seen: 900 })
    yield
  }
  // Its two ends: one face each, from the hollow round to the top, as thick as it is there and as round as what melts is; and on behind its back wall, until the drift has it.
  for (const [e, i] of [[0, 0], [1, S]] as const) {
    const { x, z, out } = ENDS[e]!, face = rows.map((r) => r[i]!), edge = Math.round(K * 0.62), base = ground(x, z), turn = e === 1
    const behind = (aside: number): V3 => { const k = turn ? 1 : -1, q: V3 = [x - out[1] * k * aside - out[0] * 0.25, 0, z + out[0] * k * aside - out[1] * 0.25]; return [q[0], lay(q[0], q[2]) + 0.015, q[2]] }
    // The one way from its foot behind up through the hollow to the edge, the other over the top to the same place.
    const under: { p: V3; deep: number }[] = [...[-BACK, -13.5, -11, -9.4].map((a) => { const q = behind(a); return { p: [q[0], base - 1.2, q[2]] as V3, deep: 0.5 } }), ...face.slice(0, edge + 1)]
    const over: { p: V3; deep: number }[] = [...Array.from({ length: 16 }, (_, n) => ({ p: behind(mix(-BACK, -1.9, n / 16)), deep: 0 })), ...face.slice(edge).reverse()]
    const [A, M] = [44, 16], lower = evenly(under, A), upper = evenly(over, A), points: V3[] = [], deep: number[] = []
    for (let j = 0; j <= M; j++) for (let k = 0; k <= A; k++) {
      const a = lower[k]!, b = upper[k]!, long = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]), r = Math.max(0.001, Math.min(long / 2, 1.5))
      // Round one corner, straight on, round the other: how far along from the one to the other, and how far out of the face.
      const bend = (Math.PI / 2) * r, l = (j / M) * (2 * bend + long - 2 * r), past = (l - bend - long + 2 * r) / r
      const [on, far] = l < bend ? [r - r * Math.cos(l / r), r * Math.sin(l / r)] : past < 0 ? [r + l - bend, r] : [long - r + r * Math.sin(past), r * Math.cos(past)], t = long > 0.01 ? on / long : 0
      const o = -0.08 + far * (1 + 0.25 * hills(k / 5, j / 7, 28)) + Math.sin(Math.PI * (j / M)) * Math.min(1, long / 2) * (0.9 * (licked(k * 0.42, t * long * 0.5) - 0.5) + 0.5 * hills(k / 7, t * 2, 29))
      points.push([mix(a.p[0], b.p[0], t) + out[0] * o, mix(a.p[1], b.p[1], t), mix(a.p[2], b.p[2], t) + out[1] * o])
      deep.push(mix(a.deep * 0.72, 0, rise(0.1, 0.95, t)))
    }
    site.draw((s) => skin(s, points, A + 1, (_p, _n, k, j) => tinted(deep[j * (A + 1) + k]!), ALP.snow, { turn: !turn }), { seen: 900 })
    for (const side of [turn, !turn]) site.draw((s) => skin(s, points.filter((_, n) => Math.floor(n / (A + 1)) % 4 === 0 && (n % (A + 1)) % 4 === 0), A / 4 + 1, WHITE, ALP.snow, { turn: side }), { solid: 'only', floor: 'snow' })
    yield
  }
  site.draw((s) => skin(s, rows.filter((_, j) => j % 3 === 0 || j === K).flatMap((r) => r.filter((_, i) => i % 7 === 0).map((q) => q.p)), S / 7 + 1, WHITE, ALP.snow, { turn: true }), { solid: 'only', floor: 'snow', airy: true })
  yield
  // Icicles hang in families: where the water runs to there is one, and round it smaller ones.
  const all: Icicle[] = []
  for (let s = ROOF.from + 1; s < ROOF.to - 1; s += 0.34 + 0.55 * site.dice()) {
    const family = rise(-0.35, 0.75, hills(s / 3.4, 7, 26) + 0.35 * hills(s / 1.1, 8, 26)), i = clamp(Math.floor(family * 5.4 * (0.55 + 0.45 * site.dice())), 0, 4)
    if (family < 0.08) continue
    const { p } = roofAt(ground, lay, s, 8.9 + 0.7 * site.dice()), size = 0.8 + 0.4 * site.dice()
    site.put(icicles[i]!, p[0], p[2], { y: p[1], abs: true, yaw: site.dice() * 6.3, size, tilt: [0.05 * (site.dice() - 0.5), 0.05 * (site.dice() - 0.5)] })
    all.push({ s, at: p, long: [1.1, 1.8, 2.6, 3.5, 4.6][i]! * size })
  }
  return all
}
