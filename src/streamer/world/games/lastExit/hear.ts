import { clamp } from '../../../deadwatch/ending/mesh'
import type { Sounds, State } from '../../types'
import type { Trip } from './state'
import { FROM } from './way'

// What the ears are told (noise/ear.ts): the car radio, which the storm eats before it eats anything else. In the desert it is
// gone for whole bars; at the filling station and in the jump there is none. Bends turn its knob by themselves.

export function hear(r: Trip, s: State): Sounds {
  const near = r.phase === 'drive' ? clamp(1 - (s.ride.at[0] - r.storm.x - 14) / 40) : 0
  const desert = r.way > FROM.climb && Math.sin(r.way / 38) > 0.35 ? 0.9 : 0
  return { band: r.phase === 'wait' || r.jump ? 'none' : 'radio', lost: Math.max(near, desert) }
}
