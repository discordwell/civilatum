import { dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { sheet } from '../../grown'
import { leaf, stalk } from '../garden/leaves'
import { on } from './on'

// Where the grass closes over him: fifty stalks that have grown too tall for themselves and bow over the path, each round, each in one curve, with the sky between them. Sheaves of broad blades had been a roof of crumpled foil from below (two art directors, 2027-01-01).

type Near = 0 | 1 | 2
const GREEN: RGB = [0.42, 0.54, 0.22], PALE: RGB = [0.62, 0.65, 0.36], RIPE: RGB = [0.64, 0.58, 0.39], HUSK: RGB = [0.77, 0.71, 0.55], BLADE: RGB = [0.32, 0.47, 0.15]

/** One of them. Lengths in metres, angles in degrees: how far from upright it sets out, and how far it has turned at its tip (90 is level, more hangs). Its ear is open, half open, or still in its sheath. `blades`: how far up each sits, on which side, and how long it is. */
interface Stalk { long: number; from: number; to: number; ear: 'open' | 'half' | 'shut'; blades: readonly (readonly [at: number, turn: number, long: number])[] }
const STALKS: readonly Stalk[] = [
  { long: 12.2, from: 7, to: 114, ear: 'open', blades: [[0.24, 0.7, 4.2], [0.47, 2.9, 3.6]] },
  { long: 10.8, from: 5, to: 98, ear: 'half', blades: [[0.2, 3.4, 3.8], [0.44, 0.4, 3.9]] },
  { long: 13, from: 9, to: 120, ear: 'open', blades: [[0.3, 2.2, 4.4], [0.52, 5.3, 3.2]] },
  { long: 9.6, from: 3, to: 80, ear: 'shut', blades: [[0.26, 1.1, 3.6], [0.55, 4, 3]] },
  { long: 11.5, from: 10, to: 106, ear: 'open', blades: [[0.18, 4.5, 4], [0.4, 1.6, 4.2]] },
  { long: 10.3, from: 6, to: 91, ear: 'half', blades: [[0.33, 5.6, 4], [0.58, 2.1, 2.8]] },
  { long: 12.5, from: 6, to: 125, ear: 'half', blades: [[0.22, 2.7, 4.3], [0.46, 5.9, 3.8]] },
]
/** From here on it carries its ear. */
const EAR = 0.83
/** The line of a stalk, over the path along +z: where it is, and how far from upright it goes there, in radians. It bends the more the thinner it gets, and nowhere at once. */
function bow({ long, from, to }: Stalk, seed: number): (v: number) => { at: V3; slope: number } {
  const N = 32, slope = (v: number): number => ((from + (to - from) * v ** 1.55) * Math.PI) / 180, rows: [number, number][] = [[0, 0]], off = 0.5 * (dice(seed) - 0.5)
  for (let i = 1; i <= N; i++) { const a = slope((i - 0.5) / N), [z, y] = rows[i - 1]!; rows.push([z + (Math.sin(a) * long) / N, y + (Math.cos(a) * long) / N]) }
  return (v) => { const f = Math.min(1, Math.max(0, v)) * N, i = Math.min(N - 1, Math.floor(f)), [a, b] = [rows[i]!, rows[i + 1]!]; return { at: [off * v * v, mix(a[1], b[1], f - i) - 0.2, mix(a[0], b[0], f - i)], slope: slope(v) } }
}
/** A grain with a belly, hanging from `at`, a little open at its tip. */
function grain(s: Sink, near: Near, at: V3, way: V3, long: number, tone: number, sway: number): void {
  const r = long * 0.17, c = mix3(HUSK, mix3(RIPE, GREEN, 0.3), tone), x: V3 = Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [way[2], 0, -way[0]], l = Math.hypot(...x) || 1, a: V3 = [x[0] / l, x[1] / l, x[2] / l]
  const b: V3 = [way[1] * a[2] - way[2] * a[1], way[2] * a[0] - way[0] * a[2], way[0] * a[1] - way[1] * a[0]]
  sheet(s, (u, v) => {
    const [w, d] = (near ? [[0, 0], [r, 0.4], [0, 1]] : [[0, 0], [0.74 * r, 0.12], [r, 0.36], [0.66 * r, 0.72], [0, 1]])[Math.round(v * (near ? 2 : 4))]! as [number, number], p = Math.cos(u * Math.PI) * w, q = Math.sin(u * Math.PI) * w
    return [0, 1, 2].map((k) => at[k]! + way[k]! * d * long + a[k]! * p + b[k]! * q) as unknown as V3
  }, { kind: 'husk', net: [near ? 3 : 4, near ? 2 : 4], round: true, c: (_, v) => mix3(mix3(c, GREEN, 0.35), c, rise(0, 0.5, v)), sway })
}
/** Threads that go out from the last of the stalk, and bend under what hangs at their ends: from one grain to three. `shut`: how close they still lie. */
function ear(s: Sink, near: Near, line: ReturnType<typeof bow>, seed: number, open: number, sway: (v: number) => number): void {
  const nodes = [6, 5, 4][near]!, each = near === 2 ? 1 : 2
  for (let n = 0; n < nodes; n++) for (let k = 0; k < each; k++) {
    const own = seed * 31 + n * 7 + k, v = EAR + (1 - EAR) * ((n + 0.25 * k) / (nodes - 0.3)), { at, slope } = line(v), a = n * 2.1 + (k / each) * 6.2832 + dice(own), out = (1.25 - 0.85 * (n / nodes)) * (0.7 + 0.5 * dice(own + 1)) * mix(0.25, 1, open)
    // Out to the side and along, then down.
    const along: V3 = [0, Math.cos(slope), Math.sin(slope)], side: V3 = [Math.cos(a), -Math.sin(a) * Math.sin(slope), Math.sin(a) * Math.cos(slope)], drop = out * mix(0.3, 0.75, open)
    const p = (u: number): V3 => [0, 1, 2].map((q) => at[q]! + out * (side[q]! * 0.8 * u + along[q]! * (0.75 - 0.25 * open) * u) - (q === 1 ? drop * u * u : 0)) as unknown as V3
    if (near) sheet(s, (u, w) => { const q = p(w), e = u * (near === 1 ? 0.014 : 0.026); return [q[0] + Math.sin(a) * e, q[1], q[2] + Math.cos(a) * e] }, { kind: 'blade', net: [1, near === 1 ? 2 : 1], c: RIPE, sway: sway(v) })
    else stalk(s, [p(0), p(0.5), p(1)], () => 0.012, RIPE, { round: 3, sway: sway(v) })
    const many = near === 2 ? 1 : 1 + Math.floor(2.5 * dice(own + 2))
    for (let g = 0; g < many; g++) {
      const u = 1 - 0.34 * g, o = p(u), e = a + g * 2.4, way: V3 = [0.34 * Math.cos(e), -0.9, 0.34 * Math.sin(e)], m = Math.hypot(...way)
      grain(s, near, o, [way[0] / m, way[1] / m, way[2] / m], [0.36, 0.4, 0.56][near]! * (0.85 + 0.3 * dice(own + g)), dice(own + 3 + g), sway(v))
    }
  }
}
function grow(s: Sink, near: Near, one: Stalk, seed: number): void {
  const line = bow(one, seed), sway = (v: number): number => 0.55 * v * v, thick = (v: number): number => 0.056 * (1 - 0.62 * v ** 2.2)
  const colour = (v: number): RGB => { const c = mix3(mix3(GREEN, PALE, rise(0.1, 0.6, v)), RIPE, 0.8 * rise(0.6, 0.95, v)), k = mix(0.66, 1, rise(0, 0.22, v)); return [c[0] * k, c[1] * k, c[2] * k] }
  const bits = [20, 12, 5][near]!
  // (A little thicker where a blade comes out of it.)
  stalk(s, Array.from({ length: bits + 1 }, (_, i) => line(i / bits).at), (v) => thick(v) * (near ? 1.1 : 1) + (near ? 0 : 0.016 * one.blades.reduce((k, [at]) => k + Math.exp(-(((v - at) / 0.03) ** 2)), 0)), colour, { round: [6, 4, 3][near]!, sway })
  for (const [i, [v, turn, long]] of one.blades.entries()) {
    const { at, slope } = line(v), own = seed * 13 + i, c = mix3(BLADE, PALE, 0.15 + 0.5 * dice(own))
    leaf(s, {
      // None is broader than a seventh of his wheel: it comes out of the stalk as narrow as that, goes up along it, bows over, and hangs from its middle on.
      kind: 'blade', at, turn, long, wide: 0.1 + 0.03 * dice(own + 1), up: mix(74, 50, Math.min(1, slope)), over: -58 - 24 * dice(own + 2), bow: 1.35, shape: (w) => mix(0.15, 1, rise(0, 0.2, w)) * (1 - w ** 2.6), tip: 0, cup: 0.5, aside: 0.7 * (dice(own + 3) - 0.5), roll: 0.5 * (dice(own + 4) - 0.5),
      net: [[2, 13], [1, 9], [1, 3]][near] as [number, number], seed: own, sway: 0.5, c: (_, w) => mix3(mix3(c, GREEN, 0.5 * (1 - w)), RIPE, 0.7 * rise(0.84, 1, w) * dice(own + 5)),
    })
  }
  if (one.ear !== 'shut') return ear(s, near, line, seed, one.ear === 'open' ? 1 : 0.3, sway)
  // Not out yet: a spindle in its sheath, and the first grains look out of it.
  const way = [0, 0.14, 0.3, 0.5, 0.72, 0.9, 1].map((u) => line(EAR - 0.03 + (1.02 - EAR) * u).at)
  stalk(s, way, (u) => 0.03 + 0.085 * Math.sin(Math.PI * Math.min(1, 0.08 + 0.9 * u)) ** 1.3, (u) => mix3(mix3(GREEN, PALE, 0.4), HUSK, 0.6 * rise(0.55, 1, u)), { round: [7, 5, 3][near]!, sway: 0.5 })
  if (near < 2) for (let i = 0; i < 5; i++) { const { at } = line(0.955 + 0.012 * i), a = i * 2.4, q: V3 = [0.3 * Math.cos(a), -0.35, 0.9], m = Math.hypot(...q); grain(s, near, [at[0] + 0.05 * Math.cos(a), at[1] + 0.05 * Math.sin(a), at[2]], [q[0] / m, q[1] / m, q[2] / m], 0.34, 0.5, 0.5) }
}
const BOWER: readonly Prop[] = STALKS.map((one, i) => ({ id: `alp.bower.${i}`, draw: (s) => grow(s, 0, one, i * 7 + 3), between: { upto: 60, draw: (s) => grow(s, 1, one, i * 7 + 3) }, far: (s) => grow(s, 2, one, i * 7 + 3), plain: 12.5, seen: 160 }))

/**
 * Along so many metres of the round they stand in pairs of sheaves, one from each side, and cross over his head: one sees through under them to where it is light. No two beside each other are alike. In a window of the roof only a short one stands on each side, and looks away.
 */
export function bower(site: Site, from: number, to: number, windows: readonly (readonly [from: number, to: number])[]): void {
  const last = [-1, -1], pairs = Math.round((to - from) / 3.3)
  for (let i = 0; i <= pairs; i++) for (const side of [1, -1] as const) {
    const own = i * 2 + +(side > 0), s = from + ((to - from) * (i + (i % pairs ? 0.55 * (dice(own + 7) - 0.5) : 0))) / pairs, open = windows.some(([a, b]) => s > a && s < b), turn = (dice(own + 5) - 0.5) * 0.7
    // Its two doors are the fullest, and a little lower.
    const many = open ? 1 : i % pairs ? 1 + Math.min(2, Math.floor(3.6 * dice(own + 11))) : 3
    for (let k = 0; k < many; k++) {
      const q = own * 5 + k, h = on(site, s + 1.1 * (dice(q) - 0.5), side * (3.7 + (open ? 0.9 : 0) + 1.2 * dice(q + 1)))
      let nth = open ? 3 : Math.floor(dice(q + 2) * STALKS.length)
      while (last.includes(nth)) nth = (nth + 1) % STALKS.length
      last.shift()
      last.push(nth)
      site.put(BOWER[nth]!, h.at[0], h.at[2], { yaw: h.yaw + (side > 0 ? Math.PI : 0) + turn + 0.5 * (dice(q + 3) - 0.5) + (open ? side * 1.1 : 0), size: (open ? 0.62 : i % pairs ? 1 : 0.94) * (0.9 + 0.22 * dice(q + 4)) })
    }
  }
}
