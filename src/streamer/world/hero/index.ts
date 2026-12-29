import type { Shot, Sink, State, World } from '../types'
import { car } from './car'
import { fall } from './fall'
import { tower } from './hats'
import { mouse } from './mouse'
import { wheel } from './wheel'

export { registerHats } from './hats'

export function hero(sink: Sink, s: State, w: World, shot: Shot) {
  if (s.ride.kind === 'car') {
    const driver = car(sink, s, s.ride, shot)
    const lid = s.fall ? fall(sink, s, s.fall, shot, driver)
      : mouse(sink, s, driver.foot, driver.p, Math.sign(driver.eye) || -1)
    if (s.hats.length) tower(sink, s, lid)
  } else {
    const lid = s.fall ? fall(sink, s, s.fall, shot) : wheel(sink, s, s.ride, w, shot)
    if (s.hats.length) tower(sink, s, lid)
  }
}
