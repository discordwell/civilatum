import { along, LONG, whereOn } from '../../places/ring/road'
import type { State } from '../../types'

// One thing at a time: where on the ring road something of its own is waiting for him, nobody else comes just then.

/** From and to, in metres along the ring: the road that sings, the ox, the car wash, ROAD CLOSED, the ten pins, the board with the bell. */
const TOYS = [[36, 92], [238, 254], [442, 468], [604, 652], [812, 850], [985, 1022]] as const
/** Is there nothing on the road before him for so many seconds? Off the road there is nothing of the kind. */
export function clearAhead(s: State, seconds: number): boolean {
  const { at, yaw, v } = s.ride, { s: here, side } = whereOn(at[0], at[2])
  if (Math.abs(side) > 7) return true
  const way = Math.cos(along(here).yaw - yaw) >= 0 ? 1 : -1, far = seconds * Math.max(5, v)
  return !TOYS.some(([from, to]) => {
    const near = way > 0 ? from - here : here - to, long = to - from
    const d = ((near % LONG) + LONG) % LONG
    return d < far || d > LONG - long
  })
}
