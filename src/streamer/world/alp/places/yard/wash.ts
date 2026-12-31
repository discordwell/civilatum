import { add, clamp, cross, mix3, mul, sub, unit, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { STUFF, type Actor, type Site } from '../../../types'
import { ALP } from '../../stuff'
import { cord, sags } from './form'
import { piece } from './lay'

// The cloths the cheeses were wrapped in, washed this morning and hung over the short way down. Whoever comes from the meadow comes through them. The sun is behind them.

const GREY: RGB = [0.46, 0.42, 0.36], RINGS: RGB = [0.55, 0.45, 0.31]
const A: V3 = [40.4, 39.6, 67.4], B: V3 = [72.6, 38.4, 75.2], SAG = 2.6
const line = (u: number): V3 => { const p = mix3(A, B, u); return [p[0], p[1] - SAG * 4 * u * (1 - u), p[2]] }
/** Each: from where to where along it, how far it hangs down, and whether it is a coarse one. */
const CLOTHS: readonly (readonly [from: number, to: number, down: number, tone: RGB])[] = [[0.07, 0.29, 11.6, [0.72, 0.68, 0.58]], [0.32, 0.5, 12.6, [0.74, 0.71, 0.63]], [0.53, 0.72, 11, [0.7, 0.64, 0.52]], [0.76, 0.9, 9, [0.73, 0.69, 0.6]]]
const NU = 12, NV = 13
/** How far each is pushed aside at each of a few places from its left to its right, and how fast. */
export interface WashMe { push: number[]; v: number[]; hit: number }
const across = unit(cross(sub(B, A), [0, 1, 0]))

const cloths: Actor<WashMe> = {
  id: 'yard.wash', at: mix3(A, B, 0.5), wakes: 110, seen: 330,
  begin: () => ({ push: CLOTHS.flatMap(() => [0, 0, 0]), v: CLOTHS.flatMap(() => [0, 0, 0]), hit: 0 }),
  step(me, s) {
    const p = add(s.ride.at, [0, 3, 0]), d = sub(p, A), along = sub(B, A), l2 = along[0] ** 2 + along[2] ** 2
    const u = (d[0] * along[0] + d[2] * along[2]) / l2, off = d[0] * across[0] + d[2] * across[2], v = s.ride.kind === 'wheel' ? s.ride.v : 0, goes = (Math.cos(s.ride.yaw) * across[0] - Math.sin(s.ride.yaw) * across[2]) * v
    CLOTHS.forEach(([a, b, down], i) => {
      const foot = line((a + b) / 2)[1] - down, touches = p[1] + 1.2 > foot && p[1] < A[1]
      for (let k = 0; k < 3; k++) {
        const j = i * 3 + k, at = a + ((b - a) * (k + 0.5)) / 3, near = Math.exp(-((((u - at) * Math.sqrt(l2)) / 2.6) ** 2))
        me.v[j]! += (-me.push[j]! * 9 - me.v[j]! * 1.7) / 60
        if (touches && Math.abs(off) < 2.4 && near > 0.1 && u > a - 0.03 && u < b + 0.03) {
          me.v[j]! += goes * near * 0.055
          if (s.tick - me.hit > 45 && Math.abs(goes) > 1) { me.hit = s.tick; say(s, 'canvas', 2, s.ride.at, clamp(Math.abs(goes) / 8)) }
        }
        me.push[j] = clamp(me.push[j]! + me.v[j]! / 60, -7.5, 7.5)
      }
    })
  },
  draw(me, sink, s, shot) {
    const t = s.tick / 60
    CLOTHS.forEach(([a, b, down, tone], i) => {
      const wide = (b - a) * Math.hypot(...sub(B, A)), p: V3[] = [], w = NU + 1
      for (let j = 0; j <= NV; j++) for (let k = 0; k <= NU; k++) {
        const x = k / NU, y = j / NV, top = line(a + (b - a) * x), peg = 0.42 * Math.sin(Math.PI * clamp(x)) * (1 - 0.6 * y) * 1.2
        const pushed = me.push[i * 3]! * clamp(1 - x * 2) + me.push[i * 3 + 1]! * (1 - Math.abs(x * 2 - 1)) + me.push[i * 3 + 2]! * clamp(x * 2 - 1)
        const breeze = (0.55 + 0.45 * Math.sin(t * 0.43 + i)) * (0.9 * Math.sin(t * 1.25 - x * 2.4 + i * 1.7) + 0.35 * Math.sin(t * 2.3 - x * 5 - y * 3 + i)) * y ** 1.3 + 0.42 * Math.sin(x * 11 + i * 2 + 0.5 * Math.sin(t * 0.6 + i)) * (0.25 + 0.75 * y)
        const out = breeze * 1.05 + pushed * y ** 1.5, rises = (pushed * y) ** 2 * 0.052
        p.push(add([top[0] + (x - 0.5) * -0.06 * wide * y, top[1] - peg - down * y + Math.min(rises, down * y * 0.7) + 0.12 * Math.sin(x * 9 + i) * y, top[2]], across, out))
      }
      const look = Math.sign((shot.at[0] - A[0]) * across[0] + (shot.at[2] - A[2]) * across[2]) || 1
      const at = (k: number, j: number): V3 => p[clamp(j, 0, NV) * w + clamp(k, 0, NU)]!
      // Each point's light once, for it is asked for by six corners.
      const lies = p.map((_, n) => { const k = n % w, j = (n - k) / w, q = unit(cross(sub(at(k + 1, j), at(k - 1, j)), sub(at(k, j + 1), at(k, j - 1)))); return (q[0] * across[0] + q[2] * across[2]) * look < 0 ? mul(q, -1) : q })
      const tones = p.map((_, n) => { const k = n % w, j = (n - k) / w; return mul(tone, (j === NV || !j || !k || k === NU ? 0.86 : 1) * (1 + 0.05 * hills(k * 0.7 + i * 9, j * 0.6, 3))) })
      sink.room(NU * NV * 6)
      for (let j = 0; j < NV; j++) for (let k = 0; k < NU; k++) for (const m of [0, w + 1, 1, 0, w, w + 1]) {
        const n = j * w + k + m, q = p[n]!, d = lies[n]!
        sink.corner(q[0], q[1], q[2], d[0], d[1], d[2], tones[n]!, CLOTH)
      }
      // Pegs of split hazel.
      for (const x of [0.02, 0.5, 0.98]) { const o = line(a + (b - a) * x); for (const k of [-1, 1]) cord(sink, [add(o, across, k * 0.12), add(add(o, across, k * 0.2), [0, -0.95, 0])], 0.1, [0.42, 0.3, 0.17], ALP.beam, 4); cord(sink, [add(o, [-0.02, 0.24, 0]), add(o, [0.02, 0.02, 0])], 0.17, [0.5, 0.38, 0.22], ALP.beam, 5) }
    })
  },
}
/** Thin, and the light comes through. The alp has no linen of its own yet. */
const CLOTH = STUFF.cloth
export function wash(site: Site): void {
  for (const [p, n] of [[A, 1], [B, 2]] as const) piece(site, [p[0], site.land(p[0], p[2]) - 1, p[2]], [p[0] + 0.2, p[1] + 1.1, p[2] - 0.1], { c: GREY, end: RINGS, stuff: ALP.beam, cut: ALP.cut, high: 0.62, wide: 0.6, thin: 0.75, n: 60 + n, square: 2.6 })
  site.draw((s) => {
    cord(s, sags(A, B, SAG, 26), 0.13, [0.52, 0.46, 0.34], ALP.rope, 5)
    // Tied, with an end that hangs.
    for (const p of [A, B]) { for (let k = 0; k < 3; k++) cord(s, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * 2 * Math.PI; return [p[0] + Math.cos(a) * 0.62, p[1] - 0.2 + k * 0.22, p[2] + Math.sin(a) * 0.62] as V3 }), 0.12, [0.52, 0.46, 0.34], ALP.rope, 5); cord(s, [[p[0] + 0.6, p[1] - 0.2, p[2]], [p[0] + 0.8, p[1] - 1.4, p[2] + 0.1], [p[0] + 0.72, p[1] - 2.6, p[2]]], 0.11, [0.52, 0.46, 0.34], ALP.rope, 5) }
  }, { seen: 330 })
  site.actor(cloths)
}
