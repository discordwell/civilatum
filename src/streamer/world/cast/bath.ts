import { STUFF } from '../types'
import { at, hex, puff, sides, white, type Frame, type Sink } from './paint'
import { bath as fill, tub } from './figures/rides'
import { race, type RacePose } from './race'

const soap = hex(0xd9f3ff)
export function bathDuck(s: Sink, f: Frame, p: RacePose = {}) {
  const waterline = p.sea ? at(f, [0, -0.639, 0], 0, 0, 0.135) : f
  return race(s, waterline, p, 1, [1.06, 0.69, 0.336, 1.016], (s, g, { drive = 0, air = 0 }) => {
    const bath = at(g, [-0.37 * air, 0.92 * air, 2.3 * air], 0, -0.14 * air)
    if (p.sea) for (const k of sides) for (let i = 0; i < 4; i++) {
      const t = ((drive + i / 4) % 1 + 1) % 1
      const r = 0.327 - t * 0.212
      puff(s, at(g, [-0.84 - t * 2.83, 0.801 + t * 0.38, k * (0.738 + t * 0.593)]),
        [0.641, r, r], white, 6)
    }
    tub(s, g)
    fill(s, bath)
    for (let i = 0; i < 3; i++) {
      const u = (drive + i / 3) % 1
      const r = 0.061 + 0.115 * Math.sin(Math.PI * u)
      puff(s, at(bath, [-1.15 - u * 0.88, 1.53 + u * 1.73, 0.22 * Math.sin(10 * u)]), [r, r, r], soap, 14, STUFF.glass)
    }
  })
}
