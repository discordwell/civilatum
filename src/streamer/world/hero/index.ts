import { FLOATS } from '../../deadwatch/ending/mesh'
import { HUGE } from '../ride/cars'
import type { Shot, Sink, State, V3, World } from '../types'
import { car } from './car'
import { fall } from './fall'
import { hang } from './hang'
import { scale } from './frame'
import { tower } from './hats'
import { knitted } from './knitted'
import { mouse, onFoot } from './mouse'
import { eachFrame, type HeroFrames } from './props'
import { wheel } from './wheel'

export { hatOf, LANDS, landsIn } from './hats'
export { onFoot, tail } from './mouse'
export { carryFrame, signFrame, type HeroFrames } from './props'

/** Draws him, what he rides and his hats. Returns the passenger perch. Pass an empty object for the prop frames. */
export function hero(sink: Sink, s: State, w: World, shot: Shot, frames: HeroFrames = {}): V3 {
  const start = sink.n
  if (s.foot) {
    const lid = onFoot(sink, s, s.foot, shot, frames)
    knitted(sink, s, start)
    return tower(sink, s, lid, frames.body)
  }
  if (s.ride.kind === 'car') {
    const from = sink.n
    const driver = car(sink, s, s.ride, shot)
    const lid = s.fall ? fall(sink, s, s.fall, shot, frames, driver)
      : mouse(sink, s, driver.foot, driver.p, Math.sign(driver.eye) || -1, shot, frames, driver.reins)
    const top = tower(sink, s, lid, frames.body)
    if (!s.bugs.includes('hugeCar')) return top
    // He and it and everything on his head, so much too big.
    const grown = (p: ArrayLike<number>, i = 0) => [0, 1, 2].map((k) => s.ride.at[k] + (p[i + k] - s.ride.at[k]) * HUGE) as unknown as V3
    for (let i = from; i < sink.n; i += FLOATS) sink.data.set(grown(sink.data, i), i)
    eachFrame(frames, f => ({ ...scale(f, HUGE), o: grown(f.o) }))
    return grown(top)
  } else {
    const lid = s.fall ? fall(sink, s, s.fall, shot, frames) : s.hang ? hang(sink, s, s.ride, s.hang, shot, frames) : wheel(sink, s, s.ride, w, shot, frames)
    knitted(sink, s, start)
    return tower(sink, s, lid, frames.body)
  }
}
export { mirror, type Expression } from './mirror'
export { landing, type Below } from './mark'
export { worn } from './worn'
