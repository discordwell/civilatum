import { familyCar } from './familyCar'
import { coveredWagon } from './wagon'
import { kid } from './kid'
import { mom } from './mom'
import { grandma } from './grandma'
import { dog } from './dog'
import { ox } from './ox'
import type { Frame, Sink, View } from './paint'

interface Trip extends View { bend?: number, speed?: number, shout?: number, bags?: number }
export function roadTrip(s: Sink, f: Frame, p: Trip = {}) {
  const { bend = 0, shout = 0, speed = 0, bags = 3, far } = p
  const ride = familyCar(s, f, { bags, roll: 0.136 * bend, turn: speed * 7, steer: 0.329 * bend, far })
  const seat = { sit: 1, lean: bend * 0.459, far }
  mom(s, ride.mom, { ...seat, point: 0.931, look: -0.353, talk: shout })
  kid(s, ride.kid, { ...seat, out: 0.53, look: -0.679, spin: speed * 2, talk: 1 - shout })
  grandma(s, ride.grandma, { ...seat, out: -0.41, look: -0.293, sleep: 1 - shout, wave: shout })
  dog(s, ride.dog, { ...seat, out: 0.662, look: -0.648, talk: 0.82 + shout * 0.18, wave: shout })
}

export function team(s: Sink, f: Frame, p: View & { step?: number, refuse?: number, chew?: number } = {}) {
  const { step = 0, refuse = 0, far } = p
  const hitch = coveredWagon(s, f, { turn: step * 2.763 * (1 - refuse), honk: refuse, far })
  ox(s, hitch.ox, p)
}
