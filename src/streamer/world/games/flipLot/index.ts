import { frameOf } from '../../ride/cars'
import type { Car, Game } from '../../types'
import { DIAL, pressCar, presses, release, touchDown, type Press } from './boing'
import { LOT, map, RAMP } from './map'

export interface Evening {
  dial: number
  press: Press | null
  jump: boolean
}

/** The white arrows on the big ramp mean it: whoever drives up it leaves it at this speed, W or no W. */
const LEAVES = 15.4
function arrows(c: Car) {
  const [x, , z] = c.at
  if (c.air > 3 || x < RAMP.x0 - 1 || x > RAMP.x1 || Math.abs(z - LOT.deck.z) > 4.2 || c.v < 3 || Math.cos(c.yaw) < 0.8) return
  c.v += (LEAVES - c.v) * 0.12
}

export const game: Game<Evening> = {
  id: 'flipLot', title: 'Flip Lot', map, ride: 'stunt', style: 'sunset',
  begin(s, w) {
    const { at, yaw } = w.spots['flips.deck']
    Object.assign(s.ride, { at, yaw, v: 4 })
    return { dial: DIAL.low, press: null, jump: false }
  },
  input(r, s, w, key) {
    const c = s.ride as Car
    if (!r.press && !s.fall && !s.rail) {
      r.press = touchDown(w, s, c, key, r.dial)
      if (r.press) s.held = 'flipLot'
    }
    return key
  },
  step(r, s, _w, key) {
    const c = s.ride as Car
    const p = r.press
    if (p) {
      const leaves = presses(p, !!key.jump !== r.jump)
      pressCar(p, c, frameOf(c))
      if (leaves) {
        release(p, c)
        r.press = null
        s.held = null
      }
    } else if (c.air === 1) c.kept = [0, c.kept[1]]
    if (!p && !s.fall) arrows(c)
    r.jump = !!key.jump
  },
  bot: () => ({ drive: 1 }),
  goal: () => ({ have: 0, need: 3, done: false, unit: 'tens' }),
  showing: () => [],
}
