import { clamp } from '../../deadwatch/ending/mesh'
import type { CarModel } from '../types'

// A gearbox, for whatever has a motor, one with cylinders or one with lips.

/** Up to how many m/s each gear goes. */
const BOXES: Record<Exclude<CarModel, 'wagon'>, readonly number[]> = {
  card: [5, 9.5, 14, 19],
  racer: [6.5, 12, 17.5, 23.5, 31],
  stunt: [8, 15, 22, 29],
  family: [7.5, 15, 25],
}
export interface Gears {
  last: number
  /** `turns`: 0 idling, 1 at the top of a gear; more when the wheels are in the air. `shifts`: this very moment. */
  at(speed: number, gas: number, air: number, dt: number): { gear: number; turns: number; shifts: boolean }
}
export function gears(model: Exclude<CarModel, 'wagon'>): Gears {
  const top = BOXES[model]
  let gear = 0
  let turns = 0
  let pause = 0
  return {
    last: top.length - 1,
    at(speed, gas, air, dt) {
      const was = gear
      if (!air) {
        if (gear < top.length - 1 && speed > top[gear]) gear++
        else if (gear > 0 && speed < top[gear - 1] * 0.82) gear--
      }
      if (gear > was) pause = 0.09
      pause = Math.max(0, pause - dt)
      const from = gear ? top[gear - 1] * 0.55 : 0
      let to = clamp((speed - from) / (top[gear] - from))
      if (gear) to = 0.3 + 0.7 * to
      // Nothing holds the wheels in the air.
      if (air > 0.1) to = gas ? 1.12 : to * 0.8
      else if (gas) to = Math.max(to, 0.16)
      turns += (to - turns) * Math.min(1, dt * (air > 0.1 ? 5 : 14))
      return { gear, turns, shifts: pause > 0 }
    },
  }
}
