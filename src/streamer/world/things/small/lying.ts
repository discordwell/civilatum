import { FLOATS, Sink, turned, type Frame } from '../../../deadwatch/ending/mesh'
import type { Put, Site } from '../../types'
import type { Thing } from '../kit'

// How a small thing comes to lie, so that it touches what it lies on: `site.put(smalls.battery, ...lying(site, smalls.battery, x, z, yaw))` on the land, `onStuds` on the toy plate, and
// `rests` for whoever does not know which of the two it will be. Whatever sets one down asks here, or it floats.

export interface Lies extends Put { abs: true; y: number }
export type Lie = readonly [x: number, z: number, how: Lies]
/** On the land: along its slope, on the highest of what is under it. Grass keeps away from it by itself; it needs no height of its own. */
export function lying(site: Pick<Site, 'land'>, { half: [hx, hy, hz] }: Thing, x: number, z: number, yaw = 0, how: Put = {}): Lie {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)], a = hx * 0.8, b = hz * 0.8
  const y = (u: number, v: number): number => site.land(x + u * c + v * s, z - u * s + v * c) || 0
  const [up, down, near, far, mid] = [y(a, 0), y(-a, 0), y(0, b), y(0, -b), y(0, 0)], along = (up - down) / (2 * a), over = (near - far) / (2 * b)
  // The land is not flat under it either. In a hollow it lies on its ends; on a hump it has pressed itself into the turf, half as deep as its ends would stand off.
  const ends = [up - along * a, near - over * b].map((v) => v - mid), high = Math.max(0, ...ends), low = Math.min(0, ...ends)
  return [x, z, { ...how, abs: true, yaw, tilt: [-Math.atan(over), Math.atan(along)], y: mid + high * 0.8 + Math.max(low * 0.5, -hy * 0.8) - 0.006 + (how.y ?? 0) }]
}
/** On the toy plate, if `plate` says how high that is, and otherwise on the land. */
export const rests = (site: Pick<Site, 'land'>, t: Thing, x: number, z: number, yaw = 0, plate?: number): Lie => (plate === undefined ? lying(site, t, x, z, yaw) : onStuds(t, x, z, yaw, plate))
/** The frame `site.put` makes of it, for whoever draws it himself. */
export const frameOf = ([x, z, { y, yaw, tilt }]: Lie): Frame => turned([x, y, z], yaw ?? 0, tilt?.[0], tilt?.[1])

/** A stud's radius: they stand a metre apart, each in the middle of its square (draw/shade.ts). Between them there is only a painted depth: whatever lies on the plate lies on their tops. */
const STUD = 0.3
const feet = new WeakMap<Thing, readonly (readonly [x: number, z: number])[]>()
/** Where it touches a table: a few points of its underside. */
function feetOf(t: Thing): readonly (readonly [x: number, z: number])[] {
  const known = feet.get(t)
  if (known) return known
  const s = new Sink(), found = new Map<string, readonly [number, number]>()
  t.far(s)
  for (let i = 0; i < s.n; i += FLOATS) if (s.data[i + 1]! < 0.05) {
    const [x, z] = [s.data[i]!, s.data[i + 2]!]
    found.set(`${Math.round(x * 12)},${Math.round(z * 12)}`, [x, z])
  }
  const all = [...found.values()]
  feet.set(t, all)
  return all
}
/**
 * On the toy plate, `top` its height: near x and z, turned about so, but where it rests on both its ends. What is no larger than a stud lies in the middle of one, what is longer across two or four.
 * String and an elastic band are limp and do not belong here, and what has crumbs or a cap beside it (crayon, rubber, memoryStick, crumbs) neither: that would hang over the gaps.
 */
export function onStuds(t: Thing, x: number, z: number, yaw = 0, top = 4): Lie {
  const foot = feetOf(t), long = t.half[0] >= t.half[2]
  let best: Lie = [x, z, { abs: true, y: top, yaw }], least = Infinity
  for (const u of [0, 0.5]) for (const v of [0, 0.5]) for (let k = -6; k <= 6; k++) {
    const turn = yaw + k * 0.13, [c, s] = [Math.cos(turn), Math.sin(turn)], mx = Math.round(x - u) + u, mz = Math.round(z - v) + v
    let [low, high, first, last, held] = [Infinity, -Infinity, Infinity, -Infinity, 0]
    for (const [a, b] of foot) {
      const px = mx + a * c + b * s, pz = mz - a * s + b * c, at = long ? a : b
      low = Math.min(low, at)
      high = Math.max(high, at)
      if (Math.hypot(px - Math.floor(px) - 0.5, pz - Math.floor(pz) - 0.5) > STUD) continue
      held++
      first = Math.min(first, at)
      last = Math.max(last, at)
    }
    if (!held) continue
    // What hangs over at either end, whether its weight is between what holds it, and then as near as possible to what was asked for.
    const over = Math.max(first - low, high - last), heavy = Math.max(0, first - (low + high) / 2, (low + high) / 2 - last)
    const cost = over * 2 + heavy * 8 + (1 - held / foot.length) * 0.5 + Math.abs(k) * 0.05 + Math.hypot(mx - x, mz - z) * 0.25
    if (cost < least) [least, best] = [cost, [mx, mz, { abs: true, y: top - 0.004, yaw: turn }]]
  }
  return best
}
