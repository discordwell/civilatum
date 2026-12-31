import { dice, mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { sheet } from '../../grown'
import { heartShaped } from './beans'
import { leaf, stalk } from './leaves'

// Sunflowers: palms, thirty metres high. The stalk with its leaves stands; the head is a thing of its own, for it turns.

const GREEN: RGB = [0.28, 0.44, 0.15], STEM: RGB = [0.42, 0.52, 0.22], GOLD: RGB = [0.82, 0.52, 0.03], DEEP: RGB = [0.76, 0.36, 0.02]
/** Where its head sits on it: at the top, a little towards +x. */
export const crownOf = (high: number): V3 => [0.9, high, 0]
export function sunStalk(s: Sink, near: 0 | 1 | 2, seed: number, high: number): void {
  const top = crownOf(high), way = (u: number): V3 => [0.5 * Math.sin(u * 3 + seed) * u * (1 - u) * 2, high * u * 0.985, 0.6 * Math.sin(u * 2.4 + seed * 2) * u * (1 - u) * 2]
  stalk(s, [way(-0.02), way(0.2), way(0.4), way(0.6), way(0.8), way(0.93), [0.1, high * 0.975, 0], [0.42, high + 0.12, 0], top], (u) => mix(0.46, 0.26, u) + 0.05 * rise(0.92, 1, u), (u) => mix3(STEM, [0.5, 0.58, 0.28], u), { round: [12, 7, 4][near]!, bits: near ? 1 : 3, sway: (u) => 0.5 * u ** 3 })
  const N = near === 2 ? 7 : 10
  for (let i = 0; i < N; i++) {
    const u = 0.16 + 0.76 * (i / N) + 0.02 * dice(seed + i), a = i * 2.2 + seed, o = way(u), big = 1.15 - 0.55 * u, out = 1.7 * big, own = seed * 9 + i, c = mix3(GREEN, [0.42, 0.56, 0.2], 0.6 * dice(own)), sway = 0.5 * u ** 3 + 0.12
    const end: V3 = [o[0] + Math.cos(a) * out, o[1] + 0.7 * big, o[2] + Math.sin(a) * out]
    stalk(s, [o, [o[0] + Math.cos(a) * out * 0.5, o[1] + 0.5 * big, o[2] + Math.sin(a) * out * 0.5], end], () => 0.11 * big, STEM, { round: near ? 3 : 6, bits: near ? 1 : 2, sway })
    leaf(s, { kind: 'broad', at: end, turn: a, long: 4.2 * big, wide: 1.75 * big, up: 12, over: -62 - 20 * dice(own + 1), bow: 0.8, shape: heartShaped, tip: 0, cup: 0.12, frill: 0.16, many: 5, roll: 0.3 * (dice(own + 2) - 0.5), net: near === 2 ? [2, 3] : near ? [4, 5] : [9, 14], seed: own, sway: 0.3, c: (_, v) => { const e = 0.88 + 0.16 * v; return [c[0] * e, c[1] * e, c[2] * e] } })
  }
}
/** The head: the middle of its face is the origin, and it looks along +x. Six and a half metres across. */
export function sunHead(s: Sink, near: 0 | 1 | 2, seed: number): void {
  const R = 1.62, turnUp = (p: V3): V3 => [p[1], p[0], p[2]], face = (part: (t: Sink) => void): void => {
    // Drawn looking up, and laid on its side.
    const t = new (s.constructor as new () => Sink)()
    part(t)
    s.room(t.n / 10)
    for (let i = 0; i < t.n; i += 10) { const d = t.data, p = turnUp([d[i]!, d[i + 1]!, d[i + 2]!]), n = turnUp([d[i + 3]!, d[i + 4]!, d[i + 5]!]); s.corner(p[0], p[1], p[2], -n[0], -n[1], -n[2], [d[i + 6]!, d[i + 7]!, d[i + 8]!], d[i + 9]!) }
  }
  face((t) => {
    for (const [ring, many] of near === 2 ? [[1, 13]] as const : [[0, 19], [1, 21]] as const) for (let i = 0; i < many; i++) {
      const a = ((i + 0.5 * ring) / many) * Math.PI * 2, own = seed * 31 + i + ring * 50, r = R * 0.9
      leaf(t, { kind: 'petal', at: [Math.cos(a) * r, -0.08 - 0.12 * ring, Math.sin(a) * r], turn: a + 0.12 * (dice(own) - 0.5), long: (2.05 + 0.4 * dice(own + 1)) * (ring ? 1.06 : 0.94), wide: near === 2 ? 0.62 : 0.42, up: (ring ? 8 : 26) + 16 * (dice(own + 2) - 0.5), over: (ring ? -30 : 12) + 40 * (dice(own + 3) - 0.5), shape: (v) => 0.42 + 0.72 * Math.sin(v * 2.5) - 0.42 * rise(0.72, 1, v), tip: 0.05, cup: 0.4 * (dice(own + 5) - 0.3), roll: 0.7 * (dice(own + 4) - 0.5), net: near === 2 ? [2, 2] : near ? [2, 4] : [4, 8], seed: own, c: (_, v) => mix3(DEEP, GOLD, rise(0, 0.5, v)), sway: 0.12 })
    }
    if (near < 2) for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, own = seed * 7 + i; leaf(t, { kind: 'broad', at: [Math.cos(a) * R * 0.92, -0.34, Math.sin(a) * R * 0.92], turn: a, long: 1.15, wide: 0.42, up: -12, over: 26 + 30 * dice(own), shape: (v) => 1 - v ** 1.8, tip: 0, cup: 0.3, net: near ? [2, 1] : [2, 4], seed: own, c: () => GREEN }) }
    // The disc: a low dome with a hollow in its middle; its small flowers the painter draws.
    sheet(t, (u, v) => { const a = u * Math.PI, r = R * v; return [Math.cos(a) * r, 0.34 * (1 - v ** 2.4) - 0.2 * Math.exp(-((v / 0.34) ** 2)) - 0.1 * v ** 8, Math.sin(a) * r] }, { kind: 'heart', net: [[40, 20, 10][near]!, [10, 5, 2][near]!], round: true, c: (_, v) => mix3(mix3([0.34, 0.33, 0.1], [0.24, 0.12, 0.04], rise(0.1, 0.5, v)), [0.52, 0.28, 0.05], rise(0.62, 1, v)), as: (u, v) => [u, v * v] })
    // Its back: green, and thick as a loaf.
    sheet(t, (u, v) => { const a = u * Math.PI, q = 1 - v; return [Math.cos(a) * R * 1.02 * Math.sin(q * 1.57) ** 0.8, -0.12 - 0.95 * (1 - q ** 2), Math.sin(a) * R * 1.02 * Math.sin(q * 1.57) ** 0.8] }, { kind: 'stalk', net: [[24, 12, 8][near]!, near ? 3 : 7], round: true, c: [0.36, 0.48, 0.2] })
  })
}
