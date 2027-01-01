import { along, tube, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, mix, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { PATH, ROOF, type Ground } from './plan'
import { lump, pieces, skin } from './skin'
import { sunk } from './stone'

// The last snow: a drift under the wall, a tongue of it down the slope, and the roof it has made over the path, hollow underneath, with icicles along its edge.

const WHITE: RGB = [0.8, 0.82, 0.84], DEEP: RGB = [0.3, 0.55, 0.74]
const tinted = (deep: number, k = 1): RGB => [mix(WHITE[0], DEEP[0], deep) * k, mix(WHITE[1], DEEP[1], deep) * k, mix(WHITE[2], DEEP[2], deep) * k]

/** And where it is nearly gone, 0 to 1: more red in it than blue, which the painter takes for that (draw/alp/high.ts). */
const melting = ([r, g, b]: RGB, gone: number): RGB => [r, g, b - 0.36 * gone]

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
  const [aside, high, deep] = cut(k), at = PATH.at(s), e = edgeAt(s), on = Math.exp(-(((k - 9.5) / 2.6) ** 2)), inner = rise(0.5, 2, k) * (1 - rise(7.5, 9, k))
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
  const long = [1.1, 1.8, 2.6, 3.5, 4.6][i]!, points: V3[] = Array.from({ length: n + 1 }, (_, k) => [0.022 * Math.sin(k * 0.7 + i), 0.3 - (long * k) / n, 0.022 * Math.cos(k * 0.6 + i * 2)])
  tube(s, along(points, (u) => (0.045 + 0.05 * long) * (1 - u) ** 0.9 * (1 + 0.07 * Math.sin(u * long * 15 + i)) + 0.012), { c: [0.74, 0.86, 0.92], stuff: ALP.ice, segs, wave: (a) => 0.1 * Math.sin(a * 3 + i) })
}
/** Every icicle: metres along the path, where it hangs from, how long it is. */
export interface Icicle { s: number; at: V3; long: number }

export function* snow(site: Site, top: Ground): Generator<void, readonly Icicle[]> {
  const ground: Ground = site.land
  // The drift and the tongue, in pieces of twelve metres; each knows one row of its neighbours.
  const D = 0.7, N = 18, W = N + 3
  for (let z0 = -366; z0 < -258; z0 += D * N) for (let x0 = 60; x0 < 274; x0 += D * N) {
    const points: V3[] = [], seen: V3[] = [], warm = new Float32Array(W * W), lies = new Float32Array(W * W), shut = new Uint8Array(W * W), byPath = x0 > 110 && x0 < 226 && z0 < -284
    let some = false
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const [x, z] = [x0 + (i - 1) * D, z0 + (j - 1) * D], h = top(x, z), k = j * W + i
      lies[k] = h - ground(x, z)
      points.push([x, h, z])
      // What one sees of it has sunk in round every stone.
      warm[k] = lies[k]! > 0 ? sunk(x, z) : 0
      seen.push(warm[k] ? [x, Math.max(h - 0.42 * warm[k]!, h - lies[k]! - 0.1), z] : points[k]!)
      if (lies[k]! > 0) some = true
      if (!byPath) continue
      // Over the path the roof goes on where this ends (1), and before and behind it the path is free (2).
      const p = PATH.near(x, z)
      if (p.s > ROOF.from && p.s < ROOF.to) shut[k] = p.aside > -0.8 ? 1 : 0
      else if (p.aside > -6 && p.s > ROOF.from - 7 && p.s < ROOF.to + 7) shut[k] = 2
    }
    if (!some) continue
    const four = (i: number, j: number): number[] => [j * W + i, j * W + i + 1, (j + 1) * W + i, (j + 1) * W + i + 1]
    // What is thinner than a hand is broad throws no shadow: one looks through it, and the ground under it had been black.
    for (const thin of [false, true]) site.draw((s) => skin(s, seen, W, (_p, n, i, j) => {
      const high = lies[j * W + i]!, steep = 1 - rise(0.35, 0.8, n[1])
      const near = warm[j * W + i]!
      return melting(tinted(clamp(0.4 * steep + 0.3 * near), 1 - 0.12 * (1 - rise(0.1, 1.4, high)) - 0.16 * near), 1 - rise(0, 0.5, high))
    }, ALP.snow, { turn: true, cols: [1, N + 1], rows: [1, N + 1], keep: (i, j) => { const q = four(i, j); return thin === q.every((k) => lies[k]! < 0.42) && shut[q[0]!] !== 1 && q.some((k) => lies[k]! > -0.1) && !q.some((k) => shut[k] === 2) } }), { seen: 900, flat: thin })
    // What one stands on is as coarse as a wheel is wide; and its thin hem is only to be seen: as a floor of snow it had made his cheese too large for the way through the tunnel.
    const coarse: number[] = []
    for (let j = 1; j <= N + 1; j += 2) for (let i = 1; i <= N + 1; i += 2) coarse.push(j * W + i)
    const C = N / 2 + 1
    site.draw((s) => skin(s, coarse.map((k) => points[k]!), C, WHITE, ALP.snow, { turn: true, keep: (i, j) => { const q = [j * C + i, j * C + i + 1, (j + 1) * C + i, (j + 1) * C + i + 1].map((k) => coarse[k]!); return q.some((k) => lies[k]! > 0.3) && !q.some((k) => shut[k] === 2) } }), { solid: 'only', floor: 'snow' })
    yield
  }
  // The roof.
  const [S, K] = [112, 46], long = ROOF.to - ROOF.from, last = CUT.length - 1
  const rows: { p: V3; deep: number }[][] = []
  for (let j = 0; j <= K; j++) {
    rows.push(Array.from({ length: S + 1 }, (_, i) => {
      const k = (j / K) * last, torn = 1.5 * hills(k / 2.2, i < S / 2 ? 1 : 9, 27), u = i / S, s = ROOF.from + u * long + torn * (i < S / 2 ? 1 - u * 2 : u * 2 - 1)
      return roofAt(ground, top, s, k)
    }))
    yield
  }
  const roof = rows.flat()
  for (const cols of pieces(S, 14)) {
    site.draw((s) => skin(s, roof.map((q) => q.p), S + 1, (_p, _n, i, j) => { const { deep } = roof[j * (S + 1) + i]!; return tinted(deep, 1 - 0.3 * deep * (1 - rise(2, 14, j))) }, ALP.snow, { turn: true, cols }), { seen: 900 })
    yield
  }
  // Its two broken ends: across from the hollow to the top.
  for (const [i, turn] of [[0, true], [S, false]] as const) site.draw((s) => {
    const face = rows.map((r) => r[i]!), half = Math.floor(K * 0.62), points: V3[] = [], deep: number[] = []
    for (let j = 0; j <= 14; j++) for (let k = 0; k <= half; k++) {
      const [a, b] = [face[half - k]!, face[Math.min(K, half + Math.round((k / half) * (K - half)))]!], u = j / 14, out = (0.9 * Math.sin(u * Math.PI) + 0.35 * hills(k / 3, u * 4, 28)) * (i ? 1 : -1), { way } = PATH.at(i ? ROOF.to : ROOF.from)
      const q: V3 = [mix(a.p[0], b.p[0], u) + way[0] * out, mix(a.p[1], b.p[1], u), mix(a.p[2], b.p[2], u) + way[1] * out]
      points.push(k === half && j ? [q[0], Math.max(q[1], top(q[0], q[2]) - 0.3), q[2]] : q)
      deep.push(mix(a.deep * 0.8, 0.05, rise(0, 0.6, u)))
    }
    skin(s, points, half + 1, (_p, _n, a, b) => tinted(deep[b * (half + 1) + a]!), ALP.snow, { turn })
  }, { seen: 900 })
  // And from its back wall on into the drift, hollowed by the warm air as all of it is: flat it was a pane with an edge.
  for (const [at_, turn] of [[ROOF.from - 0.15, false], [ROOF.to + 0.15, true]] as const) {
    const o = PATH.at(at_), base = ground(o.x, o.z), out = turn ? 1 : -1
    /** In so many pieces up and along. */
    const wall = (up: number, along_: number): V3[] => Array.from({ length: (up + 1) * (along_ + 1) }, (_, k) => {
      const [u, v] = [Math.floor(k / (along_ + 1)) / up, (k % (along_ + 1)) / along_], aside = mix(mix(-6.3, 0.4, u), -15, v), x = o.x - o.way[1] * aside, z = o.z + o.way[0] * aside, loose = rise(0, 0.12, v) * rise(0, 0.1, u) * rise(0, 0.1, 1 - u)
      const b = 0.5 * hills(v * 5 + u, u * 4, 29) * (1 - v) + out * loose * (1.1 * hills(v * 2.6 + 3, u * 2.1, 37) + 1.3 * (licked(v * 7.5, u * 6.5) - 0.45))
      return [x + o.way[0] * b, mix(Math.min(base, ground(x, z)) - 1, Math.max(top(x, z), v < 0.3 ? base + 9.8 : -99) + 0.02, u), z + o.way[1] * b]
    })
    const fine = wall(30, 26), plain = wall(14, 12)
    site.draw((s) => skin(s, fine, 27, (_p, _n, i, j) => tinted(clamp(0.55 * (1 - (i * 12) / 26 / 9) * (1 - (0.7 * j) / 30))), ALP.snow, { turn }), { seen: 900 })
    for (const side of [turn, !turn]) site.draw((s) => skin(s, plain, 13, WHITE, ALP.snow, { turn: side }), { solid: 'only', floor: 'snow' })
  }
  site.draw((s) => skin(s, rows.filter((_, j) => j % 3 === 0 || j === K).flatMap((r) => r.filter((_, i) => i % 7 === 0).map((q) => q.p)), S / 7 + 1, WHITE, ALP.snow, { turn: true }), { solid: 'only', floor: 'snow', airy: true })
  yield
  // Icicles hang in families: where the water runs to there is one, and round it smaller ones.
  const all: Icicle[] = []
  for (let s = ROOF.from + 1; s < ROOF.to - 1; s += 0.34 + 0.55 * site.dice()) {
    const family = rise(-0.35, 0.75, hills(s / 3.4, 7, 26) + 0.35 * hills(s / 1.1, 8, 26)), i = clamp(Math.floor(family * 5.4 * (0.55 + 0.45 * site.dice())), 0, 4)
    if (family < 0.08) continue
    const { p } = roofAt(ground, top, s, 8.9 + 0.7 * site.dice()), size = 0.8 + 0.4 * site.dice()
    site.put(icicles[i]!, p[0], p[2], { y: p[1], abs: true, yaw: site.dice() * 6.3, size, tilt: [0.05 * (site.dice() - 0.5), 0.05 * (site.dice() - 0.5)] })
    all.push({ s, at: p, long: [1.1, 1.8, 2.6, 3.5, 4.6][i]! * size })
  }
  return all
}
