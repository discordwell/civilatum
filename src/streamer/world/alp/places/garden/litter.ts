import { dice, mix3, turned, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { sheet } from '../../grown'
import { leans } from '../../foot'
import { ALP } from '../../stuff'
import { stone } from '../hut/timber'
import { BEDS, besideRun, from, G, ground, level, on, path, PATH } from './lay'
import { leaf, stalk } from './leaves'

// What lies about on the earth: clods as large as his head, straw under the strawberries, what has fallen off the beans, a few stones that every spring comes up with anew.

const LOAM: RGB = [0.36, 0.275, 0.205]
/** A handful of clods; the largest in the middle. Its net closes at two sides and not on top: there each had come to a point like a tent. */
const clods = (n: number): Prop => {
  const draw = (s: Sink, far: boolean): void => {
    for (let i = 0; i < (far ? 4 : 8); i++) {
      const own = n * 13 + i, r = (i ? 0.13 + 0.2 * dice(own) ** 2 : 0.34 + 0.16 * dice(own)), a = i * 2.4 + n, q = i ? 0.45 + 0.22 * i * (0.6 + 0.6 * dice(own + 2)) : 0, o: V3 = [Math.cos(a) * q, r * 0.36, Math.sin(a) * q], k = 0.9 + 0.3 * dice(own + 3)
      const [ca, sa] = [Math.cos(a * 1.9), Math.sin(a * 1.9)], way = (u: number, v: number): V3 => {
        const b = u * Math.PI, t = v * Math.PI, along = Math.cos(t), side = Math.sin(t) * Math.cos(b)
        return [along * ca - side * sa, Math.sin(t) * Math.sin(b), along * sa + side * ca]
      }
      sheet(s, (u, v) => {
        const d = way(u, v), lump = 0.3 * hills(d[0] * 1.6 + own, d[2] * 1.6 + d[1] * 1.3, 5) + 0.17 * hills(d[0] * 3.7 + d[1] * 2.1 + own, d[2] * 3.7 - d[1] * 2.9, 6) + (far ? 0 : 0.07 * hills(d[0] * 8.3 - d[1] * 5, d[2] * 8.3 + d[1] * 6 + own, 7)), w = r * (1 + lump)
        // What lies below has gone into the ground a little.
        return [o[0] + d[0] * w * 1.14, o[1] + d[1] * w * (d[1] > 0 ? 0.82 : 0.5), o[2] + d[2] * w]
      }, { kind: 'earth', net: far ? [7, 5] : i ? [11, 7] : [18, 12], round: true, c: [LOAM[0] * k, LOAM[1] * k, LOAM[2] * k], as: (u, v) => [0, 0.5 + 0.5 * way(u, v)[1]] })
    }
  }
  return { id: `garden.clods ${n}`, draw: (s) => draw(s, false), far: (s) => draw(s, true), plain: 13, seen: 70 }
}
export const CLODS = [0, 1, 2, 3].map(clods)
/** Straw that somebody has shaken out round the plants, three metres of it. */
const straw = (n: number): Prop => {
  const draw = (s: Sink, far: boolean): void => {
    for (let i = 0; i < (far ? 16 : 58); i++) {
      const own = n * 61 + i, a = dice(own) * 6.28, q = 1.75 * Math.sqrt(dice(own + 1)), b = dice(own + 2) * 6.28, l = 0.9 + 1.2 * dice(own + 3), y = 0.05 + 0.17 * dice(own + 4), o: V3 = [Math.cos(a) * q, y, Math.sin(a) * q], e: V3 = [Math.cos(b) * l, 0.25 * (dice(own + 5) - 0.45), Math.sin(b) * l]
      stalk(s, [[o[0] - e[0], o[1] - e[1] * 0.4, o[2] - e[2]], [o[0], o[1] + 0.06, o[2]], [o[0] + e[0], o[1] + e[1], o[2] + e[2]]], () => (far ? 0.055 : 0.03 + 0.008 * dice(own + 7)), mix3([0.68, 0.54, 0.27], [0.5, 0.38, 0.18], dice(own + 6)), { round: far ? 3 : 6, bits: 1, kind: 'husk' })
    }
  }
  return { id: `garden.straw ${n}`, draw: (s) => draw(s, false), far: (s) => draw(s, true), plain: 14, seen: 90 }
}
const STRAW = [0, 1, 2].map(straw)
/** What has come down from above: a yellow leaf, red petals. Seen from as near as he rolls past them a petal is a little bowl with a round rim, paler where it sat, and each of another red. */
const fallen = (n: number): Prop => {
  const draw = (s: Sink, far: boolean): void => {
    for (let i = 0; i < 6; i++) {
      const own = n * 9 + i, a = i * 2.4 + n, q = 0.4 + 1.1 * dice(own), red = mix3([0.74, 0.1, 0.045], [0.5, 0.035, 0.05], dice(own + 3))
      leaf(s, {
        kind: 'blossom', at: [Math.cos(a) * q, 0.03, Math.sin(a) * q], turn: a * 1.7, long: 0.34 + 0.12 * dice(own + 4), wide: 0.2 + 0.05 * dice(own + 5), up: 24 * dice(own + 1) - 4, over: 46 * (dice(own + 2) - 0.25),
        // All of its outline is an arc, widest past its middle: a fan with its corners cut off had still been a red triangle as he rode by (an art director, 2027-01-01).
        shape: (v) => 1.06 * Math.sqrt(Math.max(0, Math.sin(Math.PI * (0.11 + 0.89 * v)))), tip: 0.1, cup: 0.15 + 0.35 * dice(own + 6), frill: 0.04, many: 4, net: far ? [2, 5] : [6, 10], seed: own,
        c: (u, v) => mix3(mix3(red, [0.86, 0.5, 0.36], 0.55 * (1 - v) ** 3), [0.3, 0.03, 0.03], 0.35 * u ** 4 * v),
      })
    }
    // And a leaf of the beans that has gone yellow: dry, so its rim has rolled in and its tip curled up, one side more than the other.
    if (n % 2) {
      const own = n * 31, long = 1.5 + 0.2 * dice(own), side = n > 1 ? 1 : -1, [c, q] = [Math.cos(n * 1.9), Math.sin(n * 1.9)]
      sheet(s, (u, v) => {
        // A heart with a drawn-out tip, all of its outline one bent line.
        const a = Math.abs(u), w = 0.64 * long * 0.62 * (Math.sin(Math.PI * Math.min(1, 0.04 + 0.96 * v ** 0.62)) ** 0.78) * (1 + 0.04 * Math.sin(v * 13 + own + u) + 0.025 * Math.sin(v * 29 + u * 3)), rolled = rise(0.55, 1, a) ** 1.5 * (u * side > 0 ? 0.3 : 0.14) + 0.03 * Math.sin(v * 9 + u * 4 + own) * a
        const x = long * (v - 0.5) * (1 - 0.1 * v * v) - 0.1 * a * a * (1 - v) * long, y = 0.05 + 0.1 * Math.sin(Math.PI * v) + 0.34 * rise(0.66, 1, v) ** 1.7 + a * w * 0.34 + rolled, z = u * w * (1 - 0.5 * rolled) + side * 0.12 * v * v
        return [0.2 + x * c - z * q, y, -0.5 + x * q + z * c]
      }, { kind: 'bean', net: far ? [6, 9] : [14, 24], c: (u, v) => mix3(mix3([0.66, 0.52, 0.14], [0.52, 0.47, 0.16], rise(0.3, 0.7, dice(own + 3) + 0.5 * Math.sin(v * 4 + u * 2))), [0.4, 0.25, 0.1], clamp(0.75 * rise(0.7, 1, Math.abs(u)) * (0.5 + 0.5 * Math.sin(v * 11 + own)) + 0.7 * rise(0.86, 1, v))) })
      // The stalk it hung on.
      stalk(s, [[0.2 - 0.52 * long * c, 0.06, -0.5 - 0.52 * long * q], [0.2 - 0.75 * long * c, 0.1, -0.5 - 0.75 * long * q], [0.2 - 0.95 * long * c + 0.1, 0.05, -0.5 - 0.95 * long * q]], (u) => 0.03 + 0.012 * u, [0.5, 0.42, 0.18], { round: far ? 3 : 6, bits: far ? 1 : 3 })
    }
  }
  return { id: `garden.fallen ${n}`, draw: (s) => draw(s, false), far: (s) => draw(s, true), plain: 26, seen: 60 }
}
const FALLEN = [0, 1, 2, 3].map(fallen)
const PEBBLE = [0, 1, 2].map((n): Prop => {
  // (Of nine corners and six breaks it had been a slab of paper: ../alp/lying.ts.)
  const draw = (fine: number) => (s: Sink): void => stone(s, turned([0, 0.09, 0], n), [0.42, 0.24, 0.32], mix3([0.5, 0.49, 0.47], [0.56, 0.5, 0.42], n / 2), n + 60, { stuff: ALP.cobble, fine, flat: 3 })
  return { id: `garden.pebble ${n}`, seen: 90, plain: 20, draw: draw(24), far: draw(12) }
})

export function* litter(site: Site): Generator<void, void, void> {
  const lie = (p: Prop, s: number, t: number, size: number, up = 0, y = ground(s, t)): void => { const [x, z] = on(s, t), yaw = site.dice() * 6.28; site.put(p, x, z, { y: y + up, abs: true, yaw, size, tilt: p.id.startsWith('garden.clods') ? leans((a, b) => ground(...from(a, b)), x, z, yaw, 1.3 * size) : undefined }) }
  // Most of them where the beds slip down to the path, and along the furrow he has worn.
  for (let i = 0; i < 170; i++) {
    const s = -G.s + 1 + (G.s * 2 - 2) * site.dice(), side = site.dice() < 0.5 ? 1 : -1, out = PATH + 0.3 + 2.2 * site.dice() ** 2, t = path(s) + side * out
    lie(CLODS[i % 4]!, s, t, 0.3 + 0.55 * site.dice() ** 2, 0, out < PATH + 1 ? Math.max(level(s, t), ground(s, t) - 0.35) : ground(s, t))
  }
  yield
  for (let i = 0; i < 330; i++) {
    const s = -G.s + 2 + (G.s * 2 - 4) * site.dice(), t = (site.dice() < 0.5 ? 1 : -1) * (PATH + 3 + (G.t - PATH - 4) * site.dice()), d = besideRun(s, t)
    if (d < 1.7 || (s > 6 && t < -8)) continue
    lie(CLODS[i % 4]!, s, t, (0.35 + 0.65 * site.dice() ** 1.5) * (d < 5 ? 1.1 : 0.9))
  }
  yield
  const { berries } = BEDS
  for (let s = berries.s[0] + 1; s < berries.s[1]; s += 2.5) for (let t = berries.t[0] + 1; t < berries.t[1] + 1; t += 2.6) lie(STRAW[Math.floor(site.dice() * 3)]!, s + site.dice(), t + site.dice(), 0.95 + 0.35 * site.dice(), 0.02)
  for (let i = 0; i < 58; i++) { const s = -29 + 33 * site.dice(), t = (site.dice() - 0.5) * 21; lie(FALLEN[i % 4]!, s, t, 0.9 + 0.4 * site.dice(), 0.02, Math.abs(t - path(s)) < PATH ? site.land(...on(s, t)) : ground(s, t)) }
  for (let i = 0; i < 40; i++) { const s = -G.s + G.s * 2 * site.dice(), t = path(s) + (site.dice() < 0.5 ? 1 : -1) * (PATH - 0.4 + 1.6 * site.dice()); lie(PEBBLE[i % 3]!, s, t, 0.5 + 0.9 * site.dice(), -0.05, Math.max(site.land(...on(s, t)), Math.abs(t - path(s)) > PATH + 0.6 ? ground(s, t) : -99)) }
}
