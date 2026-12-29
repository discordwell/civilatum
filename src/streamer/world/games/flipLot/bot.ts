import { clamp, wrap } from '../../../roll/math'
import { cannon, type CannonState } from '../../places/flips/cannon'
import { CANNON, DECK, F } from '../../places/flips/plan'
import type { Car, Input, State, V3, World } from '../../types'
import { flying, OUT } from './out'
import type { Evening } from './state'

// Somebody who likes it here: down the line, once over, out at the top every third time, and through the cannon back up to the deck.

/** Down the line. */
const LINE: readonly V3[] = [[146, F + 9, -150], [170, F, -150], [300, F, -150]]

function toward(c: Car, to: V3, fast: number): Input {
  const off = wrap(Math.atan2(-(to[2] - c.at[2]), to[0] - c.at[0]) - c.yaw)
  // Turned round altogether it backs out.
  if (Math.abs(off) > 2 && c.v < 4) return { drive: -1, lean: off > 0 ? 1 : -1 }
  const slow = Math.abs(off) > 0.6 ? Math.min(fast, 7) : fast
  return { drive: c.v < slow ? 1 : c.v > slow + 3 ? -1 : 0, lean: clamp(-off * 2.6, -1, 1) }
}

export function bot(r: Evening, s: State, w: World): Input {
  void w
  const c = s.ride as Car
  if (r.phase === 'title') return {}
  const out = flying(s)
  // Arms wide, a little to the side the third time.
  if (out) return { drive: out.him.v[1] < -OUT.sail ? -1 : 0, lean: r.round % 2 ? 0.3 : 0 }
  if (s.fall || s.held || s.rail) return {}
  const [x, y, z] = c.at
  const high = y - F
  if (c.air > 6) {
    const count = Math.floor(r.age / 600)
    // Off the ramp once over, off the canvas out at the top.
    if (r.go?.n.boing && !r.go.n.out && c.vy < 3 && c.vy > -4 && high > 7 && count % 3 !== 2) return { jump: s.tick % 6 < 3 }
    return { drive: Math.abs(c.trick[0]) < 5 && high > 3 ? 1 : 0 }
  }
  // On the deck and the slide and the ramp: straight on.
  if (Math.abs(z + 150) < 4.5 && x > DECK.x0 + 3.5 && x < 214 && (high > 5 || x > 150) && Math.abs(wrap(c.yaw)) < 1.2) return { drive: 1, lean: clamp((-150 - z) * -0.12 - wrap(c.yaw) * -1.6, -1, 1) }
  if (high > 7 && x < DECK.x1 + 1) {
    // Up there it turns to the edge.
    const to: V3 = z < -146.5 ? LINE[0]! : [141, F + 9, -150]
    return toward(c, to, 6)
  }
  // In at the cannon's door, from far enough to be straight.
  const me = s.cast[cannon.id] as CannonState
  const [cy, sy] = [Math.cos(me.yaw), -Math.sin(me.yaw)]
  const from: V3 = [CANNON.x - cy * 15, F, CANNON.z - sy * 15]
  const [dx, dz] = [x - CANNON.x, z - CANNON.z]
  const along = dx * cy + dz * sy, side = Math.abs(dz * cy - dx * sy)
  if (along < -4 && side < 2.5 - along * 0.3) return toward(c, [CANNON.x, F, CANNON.z], 11)
  // From the west it goes round its back.
  if (along > -8) return toward(c, side < 9 && along < 9 ? [x, F, z + (z > CANNON.z ? 9 : -9)] : [CANNON.x - cy * 17 + (z > CANNON.z ? -sy : sy) * -9, F, CANNON.z - sy * 17 + (z > CANNON.z ? 9 : -9)], 13)
  return toward(c, from, 12)
}
