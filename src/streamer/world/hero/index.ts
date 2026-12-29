import type { Shot, Sink, State, V3, World } from '../types'
import { car } from './car'
import { fall } from './fall'
import { tower } from './hats'
import { mouse } from './mouse'
import { wheel } from './wheel'

export { hatOf, LANDS, registerHats } from './hats'

/** Draws him, what he rides and his hats; the point on top of it all comes back, for whoever sits there. */
export function hero(sink: Sink, s: State, w: World, shot: Shot): V3 {
  if (s.ride.kind === 'car') {
    const driver = car(sink, s, s.ride, shot)
    const lid = s.fall ? fall(sink, s, s.fall, shot, driver)
      : mouse(sink, s, driver.foot, driver.p, Math.sign(driver.eye) || -1)
    return tower(sink, s, lid)
  } else {
    const lid = s.fall ? fall(sink, s, s.fall, shot) : wheel(sink, s, s.ride, w, shot)
    return tower(sink, s, lid)
  }
}
