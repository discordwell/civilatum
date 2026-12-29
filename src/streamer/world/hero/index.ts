import type { Shot, Sink, State, V3, World } from '../types'
import { car } from './car'
import { fall } from './fall'
import { tower } from './hats'
import { mouse, onFoot } from './mouse'
import type { HeroFrames } from './props'
import { wheel } from './wheel'

export { hatOf, LANDS } from './hats'
export { onFoot } from './mouse'
export { carryFrame, signFrame, type HeroFrames } from './props'

/** Draws him, what he rides and his hats. Returns the passenger perch. Pass an empty object for the prop frames. */
export function hero(sink: Sink, s: State, w: World, shot: Shot, frames?: HeroFrames): V3 {
  if (s.foot) return tower(sink, s, onFoot(sink, s, s.foot, shot, frames))
  if (s.ride.kind === 'car') {
    const driver = car(sink, s, s.ride, shot)
    const lid = s.fall ? fall(sink, s, s.fall, shot, frames, driver)
      : mouse(sink, s, driver.foot, driver.p, Math.sign(driver.eye) || -1, shot, frames, driver.reins)
    return tower(sink, s, lid)
  } else {
    const lid = s.fall ? fall(sink, s, s.fall, shot, frames) : wheel(sink, s, s.ride, w, shot, frames)
    return tower(sink, s, lid)
  }
}
export { mirror, type Expression } from './mirror'
export { landing, mark } from './mark'
