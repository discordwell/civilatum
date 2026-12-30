import type { Sounds, State } from '../../types'
import { lapsOf } from './cups'
import { fieldOf } from './field'
import type { Rally } from './state'

// What the ears are told (noise/ear.ts): a marching band that is out of breath on the last lap and sounds as if from a bucket
// inside the cone, and the motors of whoever is near. Everything else is said as a moment, whose `what` is the name of its sound.

const MOTOR = { one: 'racer', tub: 'family', shoe: 'stunt', trolley: 'stunt', cabinet: 'family' } as const
export function hear(r: Rally, s: State): Sounds {
  return {
    band: 'march', dull: r.roof ? 0.85 : 0, rush: r.done ? 0 : r.laps === lapsOf(r.cup) - 1 ? 1 : r.laps * 0.3, hush: r.paused,
    motors: r.done || r.paused ? [] : fieldOf(s).ducks.filter((d) => d.near && !d.held).map((d) => ({ id: d.who, motor: MOTOR[d.who], at: d.car.at, v: d.car.v })),
  }
}
