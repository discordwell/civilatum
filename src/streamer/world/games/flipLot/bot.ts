import { clamp, wrap } from '../../../roll/math'
import { canvas } from '../../places/flips/canvas'
import { cannon, type CannonState } from '../../places/flips/cannon'
import { CANNON, DECK, F } from '../../places/flips/plan'
import { bucket, type BucketState } from '../../places/flips/toys'
import { speedOf } from '../../ride/cars'
import type { Car, Fall, Input, State, V3, World } from '../../types'
import { flying, heading, lands, OUT } from './out'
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

const wants = (r: Evening, s: State): boolean => r.wish === 'bucket' && !r.seen && (s.cast[bucket.id] as BucketState).shown
/** Out now: is the bucket somewhere between a dive and a glide, near enough to the side? */
function over(c: Car, b: BucketState): boolean {
  const v = speedOf(c), up = v[1] + OUT.up, high = c.at[1] - F
  const fast = Math.hypot(v[0], v[2])
  if (high < 5 || fast < 2) return false
  const falls = (g: number) => (up + Math.sqrt(Math.max(0, up * up + 2 * g * high))) / g
  const [x, z] = [b.x - c.at[0], b.z - c.at[2]]
  const along = (x * v[0] + z * v[2]) / fast
  return along > fast * falls(17 + OUT.dive) - 1 && along < fast * falls(17) + 3 && Math.abs((z * v[0] - x * v[2]) / fast) < 7
}
/** Arms wide when he would come down short of it, head first when he would fly over it. */
function steer(w: World, f: Fall, to: BucketState): Input {
  const l = lands(w, f, {})
  if (!l) return {}
  const [x, z] = [to.x - l.at[0], to.z - l.at[2]], way = heading(f)
  const along = x * way[0] + z * way[2], side = z * way[0] - x * way[2]
  return { drive: along > 1.5 ? -1 : along < -1.5 ? 1 : 0, lean: clamp(side * 0.5, -1, 1) }
}

/** After the first go he has found out what is wrong with the keys. */
export function bot(r: Evening, s: State, w: World): Input {
  const key = plays(r, s, w), knows = !!r.last
  return { ...key, lean: (key.lean ?? 0) * (knows && s.bugs.includes('steerInverted') ? -1 : 1), drive: (key.drive ?? 0) * (knows && !s.fall && s.ride.air < 6 && s.bugs.includes('reverseOnly') ? -1 : 1) }
}

function plays(r: Evening, s: State, w: World): Input {
  const c = s.ride as Car
  if (r.phase === 'title') return { drive: Number(r.age > 150) }
  const out = flying(s)
  // Arms wide, a little to the side the third time.
  if (out) return wants(r, s) ? steer(w, out, s.cast[bucket.id] as BucketState) : { drive: out.him.v[1] < -OUT.sail ? -1 : 0, lean: r.round % 2 ? 0.3 : 0 }
  const boings = r.go?.n.boing ?? 0
  // The moon hangs over the canvas: higher and higher, until it is there. Else through to the pins, out at the top, or three times and on.
  const moon = r.wish === 'moon' && !r.seen, plan = Math.floor(r.age / 900) % 3
  const stays = moon || (plan === 2 && boings < 3)
  if (s.held === canvas.id) return { drive: stays ? 0 : 1 }
  if (s.fall || s.held || s.rail) return {}
  const [x, y, z] = c.at
  const high = y - F
  if (c.air > 6) {
    if (wants(r, s) && over(c, s.cast[bucket.id] as BucketState)) return { jump: s.tick % 4 < 2 }
    if (!boings) return { drive: Math.abs(c.trick[0]) < 5 && high > 3 ? 1 : 0 }
    if (moon) return {}
    if (plan === 1 && !wants(r, s) && c.vy < 3 && c.vy > -4 && high > 7) return { jump: s.tick % 6 < 3 }
    return { drive: Math.abs(c.trick[0]) < (stays ? 5 : 11) ? 1 : 0 }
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
