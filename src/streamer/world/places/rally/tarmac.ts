import { dice, hex, turned, within, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { STUFF, type Site } from '../../types'
import { GRID, patch } from './marks'
import { floorAt } from './giant'
import { GAP, KICKER, LAP, trackAt, TUNNEL, UNDER, wideAt } from './line'

// What the road can tell: four thousand laps of rubber through every bend, the places where somebody has mended it, a line along its edge that has been driven off in places,
// and what somebody has painted on it who has driven behind these ducks.

const TAR: RGB = [0.105, 0.1, 0.14], RUBBER: readonly RGB[] = [[0.17, 0.175, 0.25], [0.15, 0.15, 0.215], [0.19, 0.2, 0.285]], NEW: RGB = [0.2, 0.205, 0.285], OLD: RGB = [0.36, 0.38, 0.47], LINE: RGB = [0.86, 0.84, 0.78], SOAP: RGB = [0.62, 0.7, 0.8]
/** Where the road is no land: the cone, the kicker, the gap and the far side of it (track.ts). */
const bridged = (s: number): boolean => s > TUNNEL.mouth - 9 && s < GAP.to + 27
const PAPER: readonly RGB[] = [hex(0xff6018), hex(0xfff5d7), hex(0xffc21a), hex(0x35a9f0), hex(0xff5d86), hex(0x2fcf7a)]

/** A stripe along the road: how far to the right it is at `s`, half as wide as `half`. */
function stripe(s: Sink, site: Site, s0: number, s1: number, side: (u: number) => number, half: number, c: RGB, over: number): void {
  const n = Math.max(1, Math.round((s1 - s0) / 3))
  const p = (i: number, k: number): V3 => { const u = i / n, [x, , z] = trackAt(s0 + (s1 - s0) * u, side(u) + k * half).at; return [x, site.land(x, z) + over, z] }
  for (let i = 0; i < n; i++) s.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), [0, 1, 0], c, STUFF.matt)
}

/** Each bend: from where to where, and to which side it goes. They come in from the outside, cut it, and are carried out again. */
const BENDS: readonly (readonly [s0: number, s1: number, way: 1 | -1])[] = [[56, 122, 1], [258, 362, -1], [388, 446, -1], [486, 524, -1], [522, 556, 1], [552, 606, 1], [602, 660, 1]]
/** Written on it, for whoever comes: metres along, to the right, how high, and the words. */
const WORDS: readonly (readonly [s: number, side: number, high: number, text: string, c?: RGB])[] = [
  [66, 0.4, 2.1, 'SLOWER'], [130.5, 0.2, 1.7, 'breathe in'], [240, -0.2, 2.2, 'LEFT'], [253, -0.6, 1.5, '(sea)'], [382, 0, 2, 'DUCK'], [438, 0.3, 1.3, 'mind your head'], [531, 0.6, 1.7, 'OTHER LEFT'], [612, 0.2, 2, 'BREAD'],
]

/** Whiter than the lines: in the sun these were too little for whoever reads them at speed. */
const WORD: RGB = [0.98, 0.97, 0.94]

/** `line`: see paintRoad. */
export function wearRoad(site: Site, line = 0): void {
  site.draw((s) => {
    // The line along its edge. In the bends it has gone first.
    for (const k of [-1, 1]) for (let at = 0; at < LAP; at += 8) {
      if (bridged(at) || bridged(at + 8) || (at > 1 && at < 22) || dice(at * 1.3 + k) < 0.16) continue
      const e = at + 7.4 - 4 * Math.max(0, dice(at + k * 7) - 0.6)
      stripe(s, site, at, e, () => k * (wideAt(at) / 2 - 0.62), 0.085, LINE, 0.045)
    }
    // Rubber.
    for (const [b, [s0, s1, way]] of BENDS.entries()) for (let i = 0; i < 9; i++) {
      const d = (k: number): number => dice(b * 31 + i * 7.7 + k), long = s1 - s0, from = s0 + long * d(0) * 0.42, till = Math.min(s1, from + long * (0.3 + 0.45 * d(1)))
      if (bridged(from) || bridged(till)) continue
      const wide = wideAt((s0 + s1) / 2) / 2 - 1.1, off = (d(2) - 0.5) * 2.4, hits = 0.72 + 0.35 * d(5)
      for (const k of [-0.62, 0.62]) stripe(s, site, from, till, (u) => {
        const v = (from + (till - from) * u - s0) / long
        return Math.max(-wide, Math.min(wide, way * wide * (hits * Math.sin(v * Math.PI) * 1.7 - 0.85) + off)) + k
      }, 0.05 + 0.055 * d(3), RUBBER[i % 3]!, 0.036 + i * 0.001)
    }
    // And into the cone, from wherever they come.
    for (let i = 0; i < 6; i++) for (const k of [-0.55, 0.55]) stripe(s, site, 119 + i * 1.7, 140.5, (u) => (i - 2.5) * (1.9 - 1.2 * u) + k, 0.055 + 0.01 * i, RUBBER[i % 3]!, 0.036 + i * 0.001)
    // Where they brake for the zebra, and where they set off again.
    for (let i = 0; i < 5; i++) for (const k of [-0.55, 0.55]) {
      const side = [-2.6, -1.6, 0.4, 1.4, 2.4][i]!, a = dice(i + 40) * 5
      stripe(s, site, LAP - 9 + a, LAP + 5.6, () => side + k, 0.11, TAR, 0.038)
      if (i % 2) stripe(s, site, line + GRID[i]![0] + 1 + LAP, line + GRID[i]![0] + LAP + 9 + a, (u) => GRID[i]![1] + k + Math.sin(u * 5 + i) * 0.3, 0.12, TAR, 0.04)
    }
    // Mended: a square of new road with tar poured round it.
    for (let i = 0; i < 26; i++) {
      // One in every so many metres, so that no two lie on each other.
      const at = ((i + dice(i * 3.1 + 5) * 0.7) / 26) * LAP, long = 1.6 + dice(i + 60) * 4.6, w = wideAt(at) / 2 - 0.9, half = 0.7 + dice(i + 80) * 1.5, side = (dice(i + 100) * 2 - 1) * (w - half)
      if (bridged(at) || bridged(at + long) || (at < 24) || (at > UNDER.from - 4 && at < UNDER.from + 8)) continue
      patch(s, site, at, at + long, side - half, side + half, i % 4 === 1 ? OLD : NEW, 0.026)
      for (const k of [-1, 1]) {
        stripe(s, site, at - 0.05, at + long + 0.05, () => side + k * half + 0.05 * Math.sin(i), 0.05, TAR, 0.031)
        patch(s, site, at + (k > 0 ? long : 0) - 0.045, at + (k > 0 ? long : 0) + 0.045, side - half, side + half, TAR, 0.031)
      }
    }
    // Everybody has a number; the last one's says who he is.
    for (const [i, n] of ['1', '3', '4', '5', '', '6', '7'].entries()) if (n) ground(s, site, line + GRID[i]![0] + 0.5, GRID[i]![1], n, 1.7, LINE)
    for (const [at, side, high, text, c] of WORDS) ground(s, site, at, side, text, high, c ?? WORD)
    // In the giant cone everybody has to go through the middle, and one sees it.
    const inside = (s0: number, s1: number, side: (at: number) => number, half: number, c: RGB, over: number): void => {
      const n = Math.max(1, Math.round((s1 - s0) / 2)), p = (i: number, k: number): V3 => { const at = s0 + ((s1 - s0) * i) / n, o = trackAt(at, side(at) + k * half).at; return [o[0], o[1] + over, o[2]] }
      for (let i = 0; i < n; i++) s.quad(p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1), [0, 1, 0], c, STUFF.matt)
    }
    const [m, e] = [TUNNEL.mouth, TUNNEL.tip]
    for (const k of [-1, 1]) for (let at = m - 6; at < e - 3; at += 4) inside(at, at + 2.9, (v) => k * (floorAt(Math.max(m, v)) - 0.55), 0.09, LINE, 0.05)
    for (let i = 0; i < 12; i++) {
      const a = m - 5 + dice(i + 700) * 18, b = Math.min(e, a + 9 + dice(i + 720) * 24), side = (dice(i + 740) - 0.5) * 7
      for (const k of [-0.55, 0.55]) inside(a, b, (v) => side * (1 - 0.86 * ((v - m) / (e - m))) + k, 0.06 + 0.05 * dice(i + 760), [0.2, 0.1, 0.12], 0.036 + i * 0.001)
    }
    for (let i = 0; i < 70; i++) {
      const at = e + 9 - dice(i + 800) ** 1.6 * 40, o = trackAt(at, (dice(i + 880) * 2 - 1) * Math.min(4.8, at < e ? floorAt(Math.max(m, at)) - 0.4 : 4.8)).at, a = dice(i + 960) * 6.28, q = 0.08 + 0.07 * dice(i + 990)
      if (at > KICKER.from) continue
      const p = (u: number, v: number): V3 => [o[0] + (Math.cos(a) * u * 1.5 - Math.sin(a) * v) * q, o[1] + 0.055 + 0.02 * u * v, o[2] + (Math.sin(a) * u * 1.5 + Math.cos(a) * v) * q]
      s.quad(p(-1, -1), p(-1, 1), p(1, 1), p(1, -1), [0, 1, 0], PAPER[i % 6]!, STUFF.matt)
    }
    // What slops out of the bathtub in every bend: soap.
    for (const at of [94, 292, 334, 422, 508, 578, 634]) for (let i = 0; i < 9; i++) {
      const [x, , z] = trackAt(at + dice(at + i) * 5, 1.2 + (dice(at + i + 20) - 0.5) * 3.4).at, r = 0.1 + 0.26 * dice(at + i + 40) ** 2, y = site.land(x, z) + 0.03
      disc(s, [x, y, z], r, SOAP)
    }
    // And paper, wherever the wind has laid it: it goes plop up there all day long.
    for (let i = 0; i < 180; i++) {
      const low = i % 3 === 0, at = low ? UNDER.from + dice(i) * 46 : GAP.to + 26 + dice(i) * 34, w = 6.2, side = (dice(i + 300) * 2 - 1) * (low ? 5 : w)
      const [x, , z] = trackAt(at, side).at, a = dice(i + 600) * 6.28, r = 0.08 + 0.07 * dice(i + 900), y = site.land(x, z) + 0.05
      const p = (u: number, v: number): V3 => [x + (Math.cos(a) * u * 1.5 - Math.sin(a) * v) * r, y + 0.02 * u * v, z + (Math.sin(a) * u * 1.5 + Math.cos(a) * v) * r]
      s.quad(p(-1, -1), p(-1, 1), p(1, 1), p(1, -1), [0, 1, 0], PAPER[i % 6]!, STUFF.matt)
    }
  }, { seen: 125, flat: true })
}
/** Read by whoever drives over it. */
function ground(s: Sink, site: Site, at: number, side: number, text: string, high: number, colour: RGB): void {
  const t = trackAt(at, side), f = turned([t.at[0], site.land(t.at[0], t.at[2]) + 0.075, t.at[2]], t.yaw)
  write(s, within(f, { o: [0, 0, 0], x: [0, 0, 1], y: [1, 0, 0], z: [0, 1, 0] }), text, { high, colour, wobble: 0.7, seed: at, fat: 0.55 })
}
/** A blob of foam that has slid off something: no two are cut alike, wet round its rim, and higher in its middle. */
function disc(s: Sink, o: V3, r: number, c: RGB): void {
  const n = 28, seed = o[0] * 7.3 + o[2] * 3.1
  const at = (a: number, k: number, up: number): V3 => { const w = (a / n) * 6.2832, q = r * k * (1 + 0.16 * Math.sin(w * 2 + seed) + 0.09 * Math.sin(w * 3 + seed * 2)); return [o[0] + Math.cos(w) * q, o[1] + up * r, o[2] + Math.sin(w) * q * 0.86] }
  const wet: RGB = [c[0] * 0.5, c[1] * 0.56, c[2] * 0.7]
  s.room(n * 15)
  for (let i = 0; i < n; i++) for (const [k0, u0, k1, u1, tint] of [[1.12, 0, 0.88, 0.05, wet], [0.88, 0.05, 0.55, 0.26, c], [0.55, 0.26, 0, 0.36, c]] as const) {
    const [a, b, d, e] = [at(i, k0, u0), at(i + 1, k0, u0), at(i + 1, k1, u1), at(i, k1, u1)]
    for (const [q, j] of [[a, i], [e, i], [d, i + 1], [a, i], [d, i + 1], [b, i + 1]] as const) { const w = (j / n) * 6.2832, out = tint === wet ? 0.1 : 0.62 * k0; s.corner(q[0], q[1], q[2], Math.cos(w) * out, 0.8, Math.sin(w) * out, tint, tint === wet ? STUFF.gloss : STUFF.cloth) }
  }
}
