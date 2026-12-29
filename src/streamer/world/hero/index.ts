import { FLOATS } from '../../deadwatch/ending/mesh'
import { HUGE } from '../ride/cars'
import type { Shot, Sink, State, V3, World } from '../types'
import { car } from './car'
import { fall } from './fall'
import { tower } from './hats'
import { mouse } from './mouse'
import { wheel } from './wheel'

export { hatOf, LANDS } from './hats'

/** Draws him, what he rides and his hats; the point on top of it all comes back, for whoever sits there. */
export function hero(sink: Sink, s: State, w: World, shot: Shot): V3 {
  if (s.ride.kind === 'car') {
    const from = sink.n
    const driver = car(sink, s, s.ride, shot)
    const lid = s.fall ? fall(sink, s, s.fall, shot, driver)
      : mouse(sink, s, driver.foot, driver.p, Math.sign(driver.eye) || -1)
    const top = tower(sink, s, lid)
    if (!s.bugs.includes('hugeCar')) return top
    // He and it and everything on his head, so much too big.
    const grown = (p: ArrayLike<number>, i = 0) => [0, 1, 2].map((k) => s.ride.at[k] + (p[i + k] - s.ride.at[k]) * HUGE) as unknown as V3
    for (let i = from; i < sink.n; i += FLOATS) sink.data.set(grown(sink.data, i), i)
    return grown(top)
  } else {
    const lid = s.fall ? fall(sink, s, s.fall, shot) : wheel(sink, s, s.ride, w, shot)
    return tower(sink, s, lid)
  }
}
