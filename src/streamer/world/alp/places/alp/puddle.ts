import { hills, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Pools, Site, State } from '../../../types'
import { besides, near } from '../../path'
import { PUDDLE, ROUND } from '../../ways'

// The one puddle that never dries: at the lowest point of the round, as wide as the path, and still. The peaks stand on their heads in it, until somebody rolls through them. The painter draws it (draw/pools.ts), and only one place of a map may have such water: on the alp it is this one.

const S = near(ROUND, ...PUDDLE), HERE = besides(ROUND, S)
/** The path is a little hollow (Road.dish): so high it stands over its middle. */
const Y = HERE.y - 0.035, LONG = 13, WIDE = 6.4
/** How deep it is, 0.5 at its shore: a long drop with a bay to the right, and before and behind it the earth is only wet. */
function deep(x: number, z: number): number {
  const [dx, dz] = [x - HERE.x, z - HERE.z], a = dx * Math.cos(HERE.yaw) - dz * Math.sin(HERE.yaw), b = dx * Math.sin(HERE.yaw) + dz * Math.cos(HERE.yaw)
  const shore = 0.13 * hills(x / 2.6, z / 2.6, 111) + 0.05 * hills(x / 0.9, z / 0.9, 112), d = Math.hypot(a / 9.4, (b - 0.5) / 3.9) + shore
  return Math.max(0, Math.min(1, 1.5 - d)) * (1 - rise(LONG - 2.5, LONG, Math.abs(a))) * (1 - rise(WIDE - 1.2, WIDE, Math.abs(b)))
}
interface Ring { x: number; z: number; tick: number; power: number }
interface PuddleMe { rings: Ring[]; was: boolean }
const LASTS = 220, MOST = 10, ID = 'alp.puddle'
export const PUDDLES: Pools = {
  at: [HERE.x, Y, HERE.z], yaw: HERE.yaw, long: LONG, wide: WIDE, deep,
  rings: (s: State) => ((s.cast[ID] as PuddleMe | undefined)?.rings ?? []).map(({ x, z, tick, power }) => [x, z, (s.tick - tick) / 60, power] as const),
}
export function puddle(site: Site): void {
  site.actor<PuddleMe>({
    id: ID, at: [HERE.x, Y, HERE.z], wakes: 90, seen: 0, begin: () => ({ rings: [], was: false }), draw: () => {},
    step(me, s, _w) {
      while (me.rings[0] && s.tick - me.rings[0].tick > LASTS) me.rings.shift()
      const { at: [x, y, z], v, air } = s.ride, fast = Math.abs(v), on = !s.fall && air < 1 && Math.abs(y - Y) < 0.5 && deep(x, z) > 0.5
      const ring = (px: number, pz: number, power: number): void => { me.rings.push({ x: px, z: pz, tick: s.tick, power }); if (me.rings.length > MOST) me.rings.shift() }
      if (on && !me.was && fast > 1.5) say(s, 'splash', 1, [x, Y, z], Math.min(0.6, fast / 16), 'puddle')
      if (on && fast > 0.6 && s.tick % (fast > 5 ? 8 : 14) === 0) ring(x, z, Math.min(1, 0.3 + fast / 10))
      me.was = on
      // A gnat touches down now and then: so one sees that it is water, and how still it is.
      if (s.tick % 173 === 40) { const k = s.tick / 173, a = k * 2.4; ring(HERE.x + Math.cos(a) * 3 * Math.cos(HERE.yaw), HERE.z + Math.sin(a) * 2.2, 0.16) }
    },
  })
}
