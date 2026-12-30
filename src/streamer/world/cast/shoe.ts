import { at, type Frame, type Sink } from './paint'
import { shoe } from './figures/rides'
import { race, type RacePose } from './race'

export function shoeDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 2, [1.13, 0.804, 0.308, 1.13], (s, g, { air = 0, drive = 0 }) => {
    const heel = at(g, [-1.64, 0.64, 0], 0, 0, -air * (0.4 + 0.296 * Math.cos(drive * 14)))
    const foot = at(heel, [1.64, -0.64, 0])
    shoe(s, g, foot)
  })
}
