import { at, block, gold, honey, oak, white } from '../../../roll/props/kit'
import { box, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { duck } from '../../cast'
import { F } from '../../places/flips/plan'
import { say } from '../../ride/moments'
import { INK, write } from '../../signs'
import { STUFF, type Site, type State, type V3 } from '../../types'
import type { LiftMe, LiftPose } from '../lift'
import { clamp } from './sums'

// Number 1 has seen the jury about it, and they have let him sit with them, on a crate of his own. Whatever anybody does, it is a 1.

/** Beside the far end of the canvas, as high as his eyes: whoever comes down on it has him before him. */
export const CRATE = { x: 212.5, z: -157.4, yaw: -2.74, high: 2.25 } as const
interface Own { up: number; till: number; /** Where he got off, and since when. */ from?: V3; hops?: number }
const HOPS = 46

export function crate(site: Site): void {
  const f = turned([CRATE.x, site.land(CRATE.x, CRATE.z), CRATE.z], CRATE.yaw)
  site.draw((s) => {
    const n = Math.round((CRATE.high - 0.02) / 0.32)
    for (let i = 0; i < n; i++) for (const x of [-0.78, 0.78]) block(s, at(f, [x, 0.17 + i * 0.32, 0]), [0.05, 0.14, 0.86], i % 2 ? honey : oak, 0.02, STUFF.wood)
    for (let i = 0; i < n; i++) for (const z of [-0.82, 0.82]) block(s, at(f, [0, 0.17 + i * 0.32, z]), [0.8, 0.14, 0.05], i % 2 ? oak : honey, 0.02, STUFF.wood)
    block(s, at(f, [0, CRATE.high - 0.04, 0]), [0.86, 0.05, 0.92], honey, 0.02, STUFF.wood)
  }, { solid: true, floor: 'wood' })
}

/** He has his own way of looking at it: a little after all the others, and longer. */
export function judges(me: LiftMe, s: State): boolean {
  const own = (me.own ??= { up: 0, till: 0 }) as Own, jury = s.cast['flips.lift'] as { cards?: ({ at: number; till: number } | null)[] } | undefined
  const shown = jury?.cards?.some((c) => c && s.tick >= c.at && s.tick < c.till)
  if (shown) {
    if (s.tick > own.till) say(s, 'paddle', 1, me.at, 0.7, 'one')
    own.till = s.tick + 70
  }
  own.up = Math.round(clamp(own.up + (s.tick < own.till ? 0.09 : -0.06)) * 100) / 100
  // Whoever has just brought him sees him hop up there.
  if (!own.hops) Object.assign(own, { from: me.at, hops: me.got && s.tick - me.got < 300 && Math.hypot(me.at[0] - CRATE.x, me.at[2] - CRATE.z) > 1 ? s.tick : -HOPS })
  const u = clamp((s.tick - own.hops!) / HOPS), [x, y, z] = own.from!, to: V3 = [CRATE.x, F + CRATE.high, CRATE.z]
  Object.assign(me, { at: u < 1 ? [x + (to[0] - x) * u, y + (to[1] - y) * u + 3 * 4 * u * (1 - u), z + (to[2] - z) * u] : to, v: [0, 0, 0] })
  // He looks at whoever is marked.
  const comes = me.got !== undefined && s.tick - me.got < 300, way = comes ? 0 : Math.atan2(CRATE.z - s.ride.at[2], s.ride.at[0] - CRATE.x) - CRATE.yaw, off = Math.atan2(Math.sin(way), Math.cos(way))
  me.yaw += (CRATE.yaw + clamp(off, -1.3, 1.3) - me.yaw) * 0.06
  return true
}

export function drawFourth(s: Sink, p: LiftPose): void {
  const { up = 0 } = (p.own ?? {}) as Partial<Own>, f = turned([0, 0, 0], 0)
  duck(s, f, { style: 5, look: 0.12 * Math.sin(p.now * 0.7), nod: -0.1 + up * 0.14, wave: up * 0.75, quack: 0, far: p.far > 45 ? 1 : 0 })
  // A paddle of his own, with the only number there is.
  const g = at(f, [0.42, 0.55 + up * 0.75, 1.02], 0, 0.1, -1.25 * (1 - up))
  box(s, at(g, [0, 0.62, 0]), [0.05, 0.75, 0.05], oak)
  block(s, at(g, [0, 1.75, 0]), [0.05, 0.62, 0.62], gold, 0.04)
  box(s, at(g, [0.045, 1.75, 0]), [0.02, 0.54, 0.54], white, STUFF.flat)
  write(s, at(g, [0.075, 1.75, 0], Math.PI / 2), '1', { high: 0.86, colour: INK, fat: 0.95, seed: 4 })
}
