import { add } from '../../../../deadwatch/ending/mesh'
import type { Actor, Eye, Site, State } from '../../../types'
import { land } from '../../height'
import { lie } from './land'

// Whoever stands still up here for five seconds sits down on his wheel and lets his feet hang, and one sees what he sees, for as long as he likes.

export const WAITS = 5
/** Where: on the last metres of turf, on the bench, on the rail, under the cross. */
const AREA = { x0: -80, x1: 40, z0: 190, z1: 238 } as const
const here = ({ ride: { at }, fall, rail, held, hang }: State): boolean => !fall && !rail && !held && !hang && at[0] > AREA.x0 && at[0] < AREA.x1 && at[2] > AREA.z0 && at[2] < AREA.z1 && at[1] > 6
export interface RestMe { still: number; since: number }
const ID = 'edge.rests'
export const rests: Actor<RestMe> = {
  id: ID, at: [-20, 16, 214], wakes: 110, seen: 0,
  begin: () => ({ still: 0, since: 0 }),
  step(me, s) {
    const { drive = 0, lean = 0, jump, squeak } = s.input, r = s.ride
    const calm = here(s) && r.kind === 'wheel' && Math.abs(r.v) < 0.4 && !r.air && !drive && !lean && !jump && !squeak
    me.still = calm ? me.still + 1 : 0
    if (me.still === WAITS * 60 && !s.act) {
      me.since = s.tick
      s.act = { kind: 'sit', tick: s.tick, at: [r.at[0] + 60, 6, r.at[2] + 300] }
    }
    if (!calm && s.act?.kind === 'sit' && s.act.tick === me.since) s.act = null
  },
  draw() {},
}
export function rest(site: Site): void {
  site.actor(rests)
  site.lens({
    id: ID, at: [(AREA.x0 + AREA.x1) / 2, 18, (AREA.z0 + AREA.z1) / 2], half: [(AREA.x1 - AREA.x0) / 2, 16, (AREA.z1 - AREA.z0) / 2], idle: WAITS, blend: 3.2,
    eye(s): Eye | null {
      if (!here(s)) return null
      const p = s.ride.at, slow = Math.min(1, ((s.cast[ID] as RestMe | undefined)?.still ?? 0) / 3600)
      // Behind him and a little to his right, and slowly farther back: he small and dark, before him all of it.
      const [x, y, z] = add(p, [-5.5 - 3 * slow, 2.9 + 2.2 * slow, -9.5 - 5 * slow]), over = lie(x, z, land(x, z)) + 3.4
      // On the slope behind him it stays above the grass.
      return { at: [x, Math.max(y, over), z], aim: add(p, [6, 2.6, 30]), up: [0, 1, 0], wide: 0.86, both: true, on: add(p, [0, 2.6, 0]), near: 1 }
    },
  })
}
