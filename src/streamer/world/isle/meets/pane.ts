import { Sink, box, hex, stamp, turned, WORLD, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { standing } from '../../../roll/pose'
import { gold, tri, white } from '../../../roll/props/kit'
import { seagull } from '../../cast/seagull'
import { scale, tumbling } from '../../hero/frame'
import { mouse } from '../../hero/mouse'
import { dives } from '../../hero/splat'
import { STUFF, type Fall, type Shot, type State } from '../../types'
import { from, ramp, sides, type MeetsMe } from '.'

// Two gulls carry a mirror across the sky, flat, as one carries a mirror. He sees a mouse who falls up, towards him, and who is just as surprised.

const HALF = { long: 2.6, wide: 2.1 }
const glint: RGB = hex(0xdff4ff)
const work = new Sink()

export function pane(m: Sink, s: State, me: MeetsMe, f: Fall, shot: Shot): void {
  const { a, b } = sides(f, me.side)
  const met = me.met < 1e8, t = met ? s.tick - me.met : 0
  const yaw = Math.atan2(-a[2], a[0]), o = me.at
  const u = t / 60
  if (u > 0.9) return
  // They hold on to what is left of it.
  for (const side of [-1, 1]) {
    const at = from(o, a, 0, b, side * (HALF.wide + 0.75), 0.75 + 0.12 * Math.sin(s.tick * 0.45 + side))
    seagull(m, scale(turned(at, yaw + side * me.side * Math.PI / 2), 0.95), { flap: 0.5 + 0.5 * Math.sin(s.tick * 0.5 + side), look: met ? side * 0.9 * ramp(t, 12, 20) : 0 })
  }
  for (const side of [-1, 1]) {
    const falls = met ? -14 * u * u : 0
    box(m, turned(from(o, a, 0, b, side * HALF.wide, 0), yaw), [HALF.long + 0.1, 0.09, 0.1], gold)
    // At his feet is the eye: nothing sweeps past right before it.
    if (side < 0 && u > 0.1) continue
    box(m, turned(from(o, a, side * HALF.long, b, 0, falls), yaw, met ? u * 3 * side : 0), [0.1, 0.09, HALF.wide], gold)
  }
  const flat = (p: V3, q: V3, r: V3, c: RGB): void => tri(m, p, q, r, [0, 1, 0], c, STUFF.flat)
  if (met) {
    for (let i = 0; i < 14; i++) {
      const w = i * 2.4, far = 0.5 + 6 * u + 0.12 * i, c = from(o, a, Math.cos(w) * far, b, Math.sin(w) * far, (4 + 3 * Math.sin(i * 3)) * u - 15 * u * u)
      const k = turned(c, w, u * 9 + i, u * 6), size = 0.24 + 0.2 * Math.abs(Math.sin(i * 7))
      const at = (x: number, z: number): V3 => [c[0] + k.x[0] * x + k.z[0] * z, c[1] + k.x[1] * x + k.z[1] * z, c[2] + k.x[2] * x + k.z[2] * z]
      tri(m, at(size, 0), at(-size * 0.6, size * 0.7), at(-size * 0.5, -size * 0.6), k.y, i % 3 ? glint : white, STUFF.pane)
    }
    return
  }
  // Two strokes of light across it say that it is glass.
  for (const [x, w] of [[-0.9, 0.16], [-0.5, 0.06], [1.2, 0.1]] as const) {
    const at = (px: number, pz: number): V3 => from(o, a, px, b, pz, 0.02)
    flat(at(x - 1.1, -HALF.wide), at(x + 1.1, HALF.wide), at(x + 1.1 + w, HALF.wide), glint)
    flat(at(x - 1.1, -HALF.wide), at(x + 1.1 + w, HALF.wide), at(x - 1.1 + w, -HALF.wide), glint)
  }
  // As far behind the glass as he is before it, and only where one looks through it.
  const him = f.him.at, y = 2 * o[1] - him[1]
  const k = (shot.at[1] - o[1]) / Math.max(0.1, shot.at[1] - y)
  const [x, z] = [shot.at[0] + (him[0] - shot.at[0]) * k - o[0], shot.at[2] + (him[2] - shot.at[2]) * k - o[2]]
  if (Math.abs(x * a[0] + z * a[2]) > HALF.long || Math.abs(x * b[0] + z * b[2]) > HALF.wide || shot.at[1] < o[1]) return
  const p = standing(), other = tumbling({ ...f.him, at: [him[0], y, him[2]] })
  dives(p, s, f, 1)
  work.clear()
  mouse(work, s, { ...other, o: [other.o[0] - other.y[0] * 0.8, other.o[1] - other.y[1] * 0.8, other.o[2] - other.y[2] * 0.8] }, p, 1, shot)
  stamp(m, work, WORLD)
}
