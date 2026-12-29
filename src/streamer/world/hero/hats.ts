import { add, atIn, box, hex, mix3, stamp, turned, within, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, TAU } from '../../roll/math'
import { at, blue, gold, ink, lathe, line, orange, puff, red, sides, teal, tri, violet,
  white } from '../../roll/props/kit'
import { cone } from '../../roll/props/road'
import { hats } from '../hats'
import { lastSaid } from '../ride/moments'
import type { Frame, Hat, Sink, State, V3 } from '../types'
import { part, scale, size, zero } from './frame'

/** Five local samples until the island's hat catalogue is plugged in. */
export const samples: Hat[] = [
  { id: 'silk', tall: 0.47, weight: 1, draw(s) {
    lathe(s, WORLD, [[0, 0.49], [0.054, 0.5], [0.054, 0.29, red], [0.17, 0.31], [0.46, 0.35, violet]],
      hex(0x41265c), 12)
    box(s, at(WORLD, [0, 0.117, 0.303]), [0.076, 0.062, 0.02], gold)
  } },
  { id: 'boat', tall: 0.27, weight: 0.5, draw(s) {
    for (const d of sides) {
      const p = (x: number, y: number, z: number): V3 => [x, y, z * d]
      const n: V3 = [0, 0, d]
      tri(s, p(-0.41, 0.13, 0.129), p(0.41, 0.13, 0.129), p(0, 0.44, 0), n, white)
      s.quad(p(-0.33, 0, 0.16), p(0.33, 0, 0.16), p(0.63, 0.25, 0), p(-0.63, 0.25, 0), n, blue, 0)
      tri(s, p(0.33 * d, 0, 0.16), p(0.33 * d, 0, -0.16), p(0.63 * d, 0.25, 0), [d, 0, 0], teal)
    }
    box(s, at(WORLD, [0, 0.094, 0]), [0.26, 0.09, 0.14], teal)
  } },
  { id: 'bath', tall: 0.34, weight: 0.6, draw(s) {
    puff(s, at(WORLD, [-0.06, 0.145, 0]), [0.38, 0.17, 0.28], gold, 8)
    puff(s, at(WORLD, [0.174, 0.328, 0]), [0.194, 0.21, 0.19], gold, 8)
    box(s, at(WORLD, [0.39, 0.3, 0]), [0.118, 0.048, 0.129], orange)
    for (const d of sides) box(s, at(WORLD, [0.254, 0.37, 0.16 * d]), [0.032, 0.038, 0.019], ink)
  } },
  { id: 'pot', tall: 0.29, weight: 1.4, draw(s) {
    lathe(s, WORLD, [[0, 0.38, white], [0.06, 0.38], [0.26, 0.34], [0.3, 0.29]], red, 10, 1)
    line(s, WORLD, [-0.28, 0.089, 0], [-0.87, 0.24, 0], 0.06, ink)
  } },
  { id: 'marker', tall: 0.53, weight: 1, draw(s) { cone(s, WORLD, 0.41) } },
]

const collection = new Map<string, Hat>()
const shapes = new WeakMap<Hat, Sink>()
export function registerHats(hats: readonly Hat[]) {
  for (const hat of hats) collection.set(hat.id, hat)
}
registerHats(samples)
registerHats(hats)
/** A hat by its name; one that nobody has drawn yet is one of the samples, always the same. */
export const hatOf = (id: string): Hat => collection.get(id) ?? samples[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % samples.length]
/** Ticks a hat he has just found flies before it sits on his head (isle/finds.ts draws it till then). */
export const LANDS = 24

// Each hat leaves in its own direction. It lands at the foot of the stack and takes
// a second, smaller leap up to its own moving perch as the ones below it arrive.
function loose(f: Frame, s: State, i: number, k: number) {
  const fall = s.fall!
  const n = s.hats.length
  const order = (i + 0.5) / n
  const up = Math.max(1, Math.min(fall.up, fall.on * 0.54))
  const fly = clamp((fall.tick - (1 - order) * up * 0.12) / Math.max(1, up * 0.85))
  const hop = clamp(((fall.tick - up) / Math.max(1, fall.on - up) - 0.68 * order) / 0.32)
  if (hop === 1 || fly === 0) return f
  const angle = i * 2.4 + 0.3
  const reach = 1.29 + 0.38 * Math.sin(7 * i)
  const scatter = ease(fly)
  const off = ease(fly * 6) * (1 - ease(hop))
  const place = add(fall.him.at, [Math.cos(angle) * reach * scatter,
    mix(0.58 + 1.84 * order, -0.36, scatter), Math.sin(angle) * reach * scatter])
  const h = (0.96 + 1.34 * order) * Math.sin(Math.PI * fly) + (0.86 + order) * Math.sin(Math.PI * hop)
  const o = add(mix3(f.o, place, off), WORLD.y, h)
  // Unwind his hat frame as angles. Interpolating the axes through a half turn flattens a hat.
  const yaw = Math.atan2(f.z[0], f.z[2])
  const pitch = Math.asin(clamp(-f.z[1] / k, -1, 1))
  const roll = Math.atan2(f.x[1], f.y[1])
  return scale(turned(o, mix(yaw, angle % TAU, off), pitch * (1 - off) + TAU * fly,
    roll * (1 - off) + TAU * hop), k)
}

export function tower(m: Sink, s: State, lid: Frame) {
  const base = scale(lid, 1 / size)
  let o = base.o
  const flies = lastSaid(s, 'hat')
  const n = s.hats.length - Number(!!flies && s.tick - flies.tick < LANDS && s.hats.at(-1) === flies.what)
  for (let i = 0; i < n; i++) {
    const hat = hatOf(s.hats[i])
    let shape = shapes.get(hat)
    if (!shape) {
      shape = part(m => hat.draw(m))
      shapes.set(hat, shape)
    }
    const [x, z] = s.sway[i] ?? [0, 0]
    const k = 1 / (1 + 0.052 * i)
    const axis = within(base, turned(zero, Math.sin(i * 4) * 0.35, clamp(z, -1, 1), clamp(-x, -1, 1)))
    const here = scale({ ...axis, o }, k)
    stamp(m, shape, s.fall ? loose(here, s, i, k) : here)
    o = atIn(here, [0, hat.tall - 0.02, 0])
  }
  return o
}
