import { turned, WORLD } from '../../../deadwatch/ending/mesh'
import { beginFall, say } from '../../ride'
import type { Actor, Body, Site, State, V3 } from '../../types'
import { at } from './bake'
import { ARMS, footbridge, footbridgeSolid, ROPE } from './river'

// The footbridge hangs low over the river: on a log he fits under it when he crouches. If he does not, it takes him off his cheese, and
// the river carries both of them through below. On top of it the ropes hold him: who wants to go over them has to jump.

/** Its south end, and how it runs, north, until there is firm ground on both sides; its middle hangs `sag` lower, 1.9 m over the water. */
export const BRIDGE = { x: -236, z: 75.4, y: 3.05, long: 34.4, sag: 0.6 } as const
const WIDE = 1.05, THICK = 0.26
/** From the foot of the cheese to the top of his helmet, and so near before the bridge, coming down the river, he is at it. */
const TALL = 3.15, NEAR = WIDE + 0.55
const FRAME = turned([BRIDGE.x, BRIDGE.y, BRIDGE.z], Math.PI / 2)

/** Its underside where it crosses this z; null beside it. */
function under(z: number): number | null {
  const u = (BRIDGE.z - z) / BRIDGE.long
  return u < 0 || u > 1 ? null : BRIDGE.y - BRIDGE.sag * 4 * u * (1 - u) - THICK
}

/** The ropes on both sides, and the arms with which it takes in whoever comes a little beside it. They belong to an actor and not to the still
 * world: the eye looks through between them. Whoever swims by below goes under them. */
const ROPES: readonly Body[] = [-1, 1].flatMap((side) => {
  const beside = side * (1 + ROPE.aside)
  const rope = ([x0, z0]: readonly [number, number], [x1, z1]: readonly [number, number], low: number, high: number): Body => ({
    shape: 'box', floor: 'wood', gives: true, f: at(FRAME, [(x0 + x1) / 2, (low + high) / 2, (z0 + z1) / 2], Math.atan2(z0 - z1, x1 - x0)),
    half: [Math.hypot(x1 - x0, z1 - z0) / 2 + 0.05, (high - low) / 2, 0.07],
  })
  const arm = (x: number, way: number): Body => rope([x, beside], [x + way * ARMS.back, side * (1 + ARMS.out)], -0.6, 1.9)
  return [rope([0, beside], [BRIDGE.long, beside], -0.25, ROPE.high - 0.35), arm(0, -1), arm(BRIDGE.long, 1)]
})

const knocks: Actor<{ creak: number }> = {
  id: 'trail.low', at: [BRIDGE.x, 1, BRIDGE.z - BRIDGE.long / 2], wakes: 34,
  begin: () => ({ creak: -99 }),
  step(_me, s, w) {
    const r = s.ride
    const before = r.at[0] - BRIDGE.x
    if (r.kind !== 'wheel' || s.fall || s.held || r.wet < 0.4 || r.crouch >= 0.5 || before < 0 || before > NEAR) return
    const low = under(r.at[2])
    if (low === null || r.at[1] > low - 1 || r.at[1] + TALL < low) return
    say(s, 'tonk', 3, [r.at[0], low, r.at[2]], 0.9)
    beginFall(w, s, 'bonk')
    // Under it he goes, and the way the river goes: from below its edge, or that would throw him back.
    const f = s.fall as State['fall']
    if (f) f.him = { ...f.him, at: [f.him.at[0], Math.min(f.him.at[1], low - 0.5), f.him.at[2]], v: [-8, -1, -1] }
  },
  body: () => ROPES,
  hit(me, _i, hard, s) {
    if (hard < 0.8 || s.tick - me.creak < 40) return
    me.creak = s.tick
    say(s, 'creak', 1, s.ride.at, Math.min(1, hard / 4))
  },
  draw() {},
}

export function low(site: Site): void {
  const { x, y, z, long, sag } = BRIDGE
  site.put({ id: 'footbridge', seen: 500, draw: (s) => footbridge(s, WORLD, long, sag) }, x, z, { y, abs: true, yaw: Math.PI / 2 })
  // He drifts under it right before the eye, which comes along over the planks.
  site.draw((s) => footbridgeSolid(s, FRAME, long, sag), { solid: 'only', airy: true, floor: 'wood' })
  site.actor(knocks)
  // W alone goes over it, from one road to the other.
  site.way({ id: 'footbridge', pull: 4, points: [[x, y + 0.2, z + 3.4], ...[0, 0.25, 0.5, 0.75, 1].map((u): V3 => [x, y - sag * 4 * u * (1 - u), z - long * u]), [x - 0.2, y + 0.4, z - long - 2.4]] })
}
