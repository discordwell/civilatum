import { add, ball, dice, mix3, turned, unit, WORLD, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { sheet } from '../../grown'
import { ALP } from '../../stuff'
import { GREY, pole } from '../hut/timber'
import { AHEAD, CROW, dir, ground, on, RIGHT } from './lay'
import { stalk } from './leaves'

// The scarecrow: a cross of poles, an old coat, straw in its sleeves, a sack for a head and a felt hat that somebody's grandfather wore to church. Nothing in this garden is afraid of him.

const COAT: RGB = [0.37, 0.335, 0.25], LINING: RGB = [0.32, 0.2, 0.13], HAT: RGB = [0.37, 0.28, 0.19], BAND: RGB = [0.4, 0.12, 0.09], SACK: RGB = [0.6, 0.5, 0.34], STRAW: RGB = [0.72, 0.58, 0.3]
/** Where his pole comes out of the earth; and a point of him: `t` metres to the right of it as one comes from the gate, up, and `s` metres behind it. */
export const FOOT: V3 = (() => { const [x, z] = on(CROW.s, CROW.t); return [x, ground(CROW.s, CROW.t) - 0.2, z] })()
export const him = (t: number, y: number, s = 0): V3 => { const d = dir(s, 0, t); return [FOOT[0] + d[0], FOOT[1] + y, FOOT[2] + d[2]] }

/** How high the upper side of an arm is, so far from the middle: it sags a little to its end, and at the shoulder the coat goes up to the collar. */
export const armAt = (t: number): number => { const a = Math.abs(t); return CROW.arm - 0.35 * rise(4, CROW.reach, a) + 0.5 * (1 - rise(1.8, 5.6, a)) }
/** The hat: how high its felt lies at a point beside its middle, metres to the right and back. Its brim hangs down to the right, onto the shoulder; in front it is bent up. */
export const BRIM = 3.9, CROWN = { r: 1.78, high: 2.05 } as const
export function hatAt(t: number, s: number): number {
  const r = Math.hypot(t, s), a = Math.atan2(s, t), k = rise(CROWN.r, BRIM, r)
  const brim = CROW.brim - k * k * (0.5 + 0.55 * Math.cos(a) + 0.42 * Math.sin(a) + 0.16 * Math.sin(a * 3 + 1))
  // Its crown is round, with the dent of a hand in it, and has sunk in on the side of the arm.
  const up = CROWN.high * (1 - 0.3 * Math.max(0, Math.cos(a)) * rise(0.2, 1.2, r)) - 0.34 * Math.exp(-((s / 0.5) ** 2)) * (1 - rise(0.9, 1.5, r))
  return brim + up * (1 - rise(CROWN.r * 0.78, CROWN.r * 1.03, r))
}
/** Straw that sticks out at a point, towards `way`. */
function tuft(s: Sink, o: V3, way: V3, n: number, long: number, seed: number): void {
  for (let i = 0; i < n; i++) {
    const d = unit([way[0] + 0.9 * (dice(seed + i) - 0.5), way[1] + 0.9 * (dice(seed + i + 0.3) - 0.5), way[2] + 0.9 * (dice(seed + i + 0.6) - 0.5)]), l = long * (0.5 + 0.8 * dice(seed + i * 3)), p = add(o, [0.8 * (dice(i + seed + 5) - 0.5), 0.8 * (dice(i + seed + 6) - 0.5), 0.8 * (dice(i + seed + 7) - 0.5)])
    stalk(s, [p, add(add(p, d, l * 0.5), [0, 0.05, 0]), add(add(p, d, l), [0, -0.18 * l * dice(i), 0])], () => 0.045 + 0.02 * dice(i), mix3(STRAW, [0.55, 0.42, 0.2], dice(seed + i * 7)), { round: 4, bits: 1, kind: 'husk', sway: (u) => 0.12 * u })
  }
}
export function* scarecrow(site: Site): Generator<void, void, void> {
  const { arm, reach } = CROW, RIGHT_: V3 = dir(0, 0, 1), BACK_: V3 = dir(1, 0, 0)
  // Each by itself and along its own x: so their grain runs along them.
  const stake = (id: string, half: number, r: readonly [number, number], seed: number): Prop => ({ id: `garden.stake ${id}`, floor: 'wood', solid: true, seen: 600, draw: (s) => pole(s, { ...WORLD, o: [0, 0, 0] }, { half, r, c: GREY, seed, crook: 0.25, knots: 5, sides: 10 }) })
  const stands = him(0, 10.2), lies = him(0, arm - 1.05)
  site.put(stake('up', 11.6, [0.62, 0.3], 5), stands[0], stands[2], { y: stands[1], abs: true, yaw: AHEAD, tilt: [0, Math.PI / 2] })
  site.put(stake('across', reach + 1.6, [0.5, 0.42], 8), lies[0], lies[2], { y: lies[1], abs: true, yaw: RIGHT })
  yield
  const hat = (s: Sink, fine: number): void => {
    // One skin from the edge of its brim over the crown, and another one below.
    for (const under of [false, true]) sheet(s, (u, v) => { const a = u * Math.PI, r = (under ? mix(1.4, BRIM, v) : BRIM * (1 - v) ** 0.9) * (1 + 0.03 * Math.sin(a * 5 + 2)), [t, b] = [Math.cos(a) * r, Math.sin(a) * r]; return him(t, hatAt(t, b) - (under ? 0.16 : 0) - (under && r < CROWN.r * 1.05 ? hatAt(t, b) - CROW.brim : 0), b) }, { kind: 'felt', net: [46 * fine, under ? 3 : 20 * fine], round: true, flip: !under, c: (u, v) => { const k = 0.8 + 0.3 * rise(0.2, 0.9, v) + 0.06 * Math.sin(u * 11); return [HAT[0] * k, HAT[1] * k, HAT[2] * k] } })
  }
  const cloth = (s: Sink, fine: number): void => {
    // The sleeves, with folds that go round them, wide over the bar.
    for (const side of [1, -1]) sheet(s, (u, v) => {
      const t = mix(3.4, reach - 1.6, v), a = u * Math.PI, fold = 0.07 * Math.sin(t * 2.9 + Math.sin(a) * 1.3) + 0.05 * Math.sin(t * 5.1 + a), top = armAt(t), high = mix(1.55, 1.05, v), hang = Math.max(0, -Math.sin(a)) * mix(0.9, 0.25, v), wide = mix(1.35, 1.08, v)
      return him(side * t, top - high + (Math.sin(a) * high + fold * 0.6) - hang, Math.cos(a) * (wide + fold) * side)
    }, { kind: 'felt', net: [18 * fine, 14 * fine], round: true, c: (u, v) => { const k = 0.86 + 0.14 * Math.sin(v * 19 + u * 3); return [COAT[0] * k, COAT[1] * k, COAT[2] * k] }, sway: (u) => 0.07 * Math.max(0, -Math.sin(u * Math.PI)) })
    // The coat itself: it hangs from the shoulders, open in front, in deep folds, and its hem has come down.
    const coat = (u: number, v: number, off = 0): V3 => {
      const a = u * 2.86 + Math.PI / 2, down = v ** 0.92, wide = mix(4.3, 3.35, rise(0, 0.35, v)) + 0.7 * v, deep = mix(1.2, 2, rise(0, 0.4, v)) + 0.5 * v, fold = (0.1 + 0.34 * v) * Math.sin(u * 15 + Math.sin(v * 3) * 0.8) + off
      const t = Math.cos(a) * (wide + fold), back = Math.sin(a) * (deep + fold), shoulder = armAt(Math.min(4.6, Math.abs(t))) - 0.14 - 0.55 * rise(3, 4.3, Math.abs(t))
      return him(t + 0.25 * v * v, mix(shoulder, 5.2 + 0.5 * Math.sin(u * 5) + 0.3 * Math.sin(u * 13), down), back + 0.25)
    }
    sheet(s, coat, { kind: 'felt', net: [52 * fine, 16 * fine], c: (u, v) => { const k = 0.82 + 0.2 * Math.sin(u * 15 + Math.sin(v * 3) * 0.8), c = Math.abs(u) > 0.94 ? LINING : COAT, seam = Math.abs(u) < 0.02 || Math.abs(v - 0.06) < 0.02 ? 0.62 : 1; return [c[0] * k * seam, c[1] * k * seam, c[2] * k * seam] }, sway: (_, v) => 0.55 * v * v })
    // Two patches, each from something else that was worn out.
    for (const [u0, v0, w, h, c] of [[0.2, 0.5, 0.1, 0.1, [0.4, 0.25, 0.2]], [-0.31, 0.72, 0.085, 0.075, [0.24, 0.29, 0.34]]] as const) sheet(s, (u, v) => coat(u0 + u * w + 0.008 * Math.sin(v * 7), v0 + (v - 0.5) * 2 * h + 0.01 * u, 0.045), { kind: 'felt', net: [10 * fine, 8 * fine], c: (u, v) => { const k = Math.max(Math.abs(u), Math.abs(v * 2 - 1)) > 0.85 ? 0.6 : 1; return [c[0] * k, c[1] * k, c[2] * k] }, sway: () => 0.55 * v0 * v0 })
    // Its collar, turned up.
    sheet(s, (u, v) => { const a = u * 2.5 + Math.PI / 2, r = mix(1.75, 2.15, v); return him(Math.cos(a) * r, CROW.brim - 1.25 + (0.95 - 0.75 * rise(0, 0.7, Math.cos(a))) * v + 0.12 * Math.sin(u * 6), Math.sin(a) * r * 0.86) }, { kind: 'felt', net: [22 * fine, 4], c: LINING })
    // The head: a sack, tied below, two buttons sewn on by a child.
    sheet(s, (u, v) => { const a = u * Math.PI, q = Math.PI * v, r = 1.62 * Math.sin(q) ** 0.8 * (1 + 0.06 * Math.sin(a * 5 + v * 4) * v); return him(Math.cos(a) * r, 16.95 + 1.55 * Math.cos(q), -0.1 + Math.sin(a) * r) }, { kind: 'sacking', net: [24, 14], round: true, c: SACK })
    sheet(s, (u, v) => { const a = u * Math.PI, r = CROWN.r * 1.02 + 0.05; return him(Math.cos(a) * r, CROW.brim + 0.06 + 0.52 * v - 0.12 * Math.max(0, Math.cos(a)), Math.sin(a) * r) }, { kind: 'felt', net: [36, 1], round: true, c: BAND })
  }
  // One goes through his coat: only the hat holds, and what is in his sleeves.
  site.draw((s) => cloth(s, 1), { seen: 600 })
  site.draw((s) => hat(s, 1), { solid: true, floor: 'cloth', seen: 600 })
  site.draw((s) => {
    for (const side of [1, -1]) for (let i = 0; i < 12; i++) {
      const [a, b] = [2.4 + i * 0.86, 2.4 + (i + 1) * 0.86], [p, q, r, o] = [him(side * a, armAt(a), -1.15), him(side * b, armAt(b), -1.15), him(side * b, armAt(b), 1.15), him(side * a, armAt(a), 1.15)]
      s.quad(p, q, r, o, [0, 1, 0], COAT, ALP.wool)
      for (const [e, f] of [[p, q], [r, o]] as const) s.quad(e, f, [f[0], f[1] - 1.6, f[2]], [e[0], e[1] - 1.6, e[2]], dir(e === p ? -1 : 1, 0, 0), COAT, ALP.wool)
    }
  }, { solid: 'only', floor: 'cloth', airy: true })
  yield
  site.draw((s) => {
    for (const [i, t] of [0.62, -0.58].entries()) ball(s, turned(him(t, 16.86 - 0.1 * i, -1.66), 0), [0.24, 0.24, 0.12], [0.06, 0.05, 0.045], ALP.horn, 12)
    for (const side of [1, -1]) tuft(s, him(side * (reach - 1.7), armAt(reach) - 1), [RIGHT_[0] * side, -0.25, RIGHT_[2] * side], 34, 2.5, side * 40)
    tuft(s, him(0.4, 15.7, -1.6), [-BACK_[0], -0.3, -BACK_[2]], 16, 1.5, 7)
    tuft(s, him(-1.2, 5.7, 0), [0, -1, 0], 14, 1.8, 19)
  }, { seen: 260 })
}
