// Is the player playing the playtest, or sitting in front of it? The stream reads it to hear a keys player's call-out
// (senses handsPlaying, stream/played): a line about the game counts only while the hands do something in it. Pure, so
// the rule is tested here; BuildView only sends what it says.
import { has } from './core'
import { controlThrottle } from './engine'
import type { DriveInput, DriveState } from './types'

/** Ground speed (m/s) from which the steering keys turn the car: the engine scales the turn by speed / 5. */
export const STEER_MOVING = 1

/**
 * Did this tick's input do something in the game as it stands: a stop card's answer, Enter on the title, a pack move,
 * gas or brake the engine takes, steering a car that moves, a drive key in a jump? A key the moment ignores is not
 * play: W on the pack screen, anything while paused, wrecked or burst, and steering a parked car
 * (verify-keysplay-w3e-r2: steer taps on a car that sat at 0 m all minute, with T, held chat as well as driving did).
 */
export function inputPlays(s: DriveState, i: DriveInput): boolean {
  if (s.paused) return false
  if (s.card) return i.choice !== null
  if (s.phase === 'title') return i.start
  if (s.phase === 'pack') return i.pack !== null
  if (s.phase !== 'drive' || !has(s, 'car')) return false
  const car = s.car
  if (car.wrecked > 0 || car.burst > 0) return false
  if (!car.grounded) return i.throttle !== 0 || i.steer !== 0 || i.pitch !== 0 || i.spin !== 0
  if (controlThrottle(s, i) !== 0) return true
  return i.steer !== 0 && Math.hypot(car.vel[0], car.vel[2]) >= STEER_MOVING
}
