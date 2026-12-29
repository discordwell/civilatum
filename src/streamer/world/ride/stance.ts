import { turned, within, type Frame } from '../../deadwatch/ending/mesh'
import { carPose, type CarPose } from '../cast'
import type { Car } from '../types'
import { CARS, frameOf, REST } from './cars'

/** How far the bodies of cast/ go on their springs. */
const CAST = 0.324

/**
 * A car as cast/ draws it: the frame of the ground under its four wheels, and in the pose how far its body is over from that.
 * So the wheels stay on the ground, on any slope and in the air, and the body is exactly where the rules have it.
 */
export function castPose(c: Car): { f: Frame; p: CarPose & { bites?: number; flat?: number } } {
  const k = CARS[c.model]
  const [fl, fr, bl, br] = c.wheels.map((w) => w.press)
  const [front, , side] = k.wheels[1]
  const roll = (fr + br - fl - bl) / (4 * side), pitch = (bl + br - fl - fr) / (4 * front)
  const up = ((fl + fr + bl + br) / 4 - REST) * k.travel
  const f = within(frameOf(c), turned([0, up, 0], 0, -roll * k.travel, -pitch * k.travel))
  return { f, p: { ...carPose(c), roll: roll * (k.travel - CAST), pitch: pitch * (k.travel - CAST), steer: -c.steer * k.lock, hit: c.dent, burst: c.burst,
    // What the shark and the SUN have done to the cardboard one (games/carGame).
    bites: c.bug.bites, flat: c.bug.flat } }
}
