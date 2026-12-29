import { familyCar } from './familyCar'
import { coveredWagon } from './wagon'
import { kid } from './kid'
import { mom } from './mom'
import { grandma } from './grandma'
import { dog } from './dog'
import { ox } from './ox'
import { at, atIn, type Frame, type Sink, type View } from './paint'

interface Trip extends View { bend?: number, speed?: number, shout?: number, bags?: number, closed?: number }
export function roadTrip(s: Sink, f: Frame, p: Trip = {}) {
  const { bend = 0, shout = 0, speed = 0, bags = 3, far } = p
  const ride = familyCar(s, f, { bags, closed: p.closed, roll: 0.136 * bend, turn: speed * 7, steer: 0.329 * bend, far })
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

export function river(s: Sink, f: Frame, p: View & {
  count?: number, sway?: number, flat?: number, step?: number
} = {}) {
  const { count = 7, sway = 0, flat = 0, step = 0, far } = p
  const sag = 0.29
  const wagon = coveredWagon(s, f, { barrels: 1, sag, current: step, far,
    reins: atIn(f, [-0.78, 5.36 - 0.51 * flat, 0]) })
  let base = wagon.roof
  for (let i = 0; i < count; i++) {
    base = at(base, [0, 0, 0], 0, sway * 0.036)
    ox(s, base, { sit: 1, flat, daisy: +(i === 0), chew: 0.5 + 0.48 * Math.cos(step * 6 - i),
      look: 0.49 * Math.cos(step * 2 - i * 0.41), far })
    base = at(base, [0, 1.75 - flat, 0])
  }
}

// The four faces in the rear view.
export function mirror(s: Sink, f: Frame, p: View & { shout?: number, speed?: number, sleep?: number } = {}) {
  const { shout = 0, speed = 0, sleep = 0, far } = p
  const seat = { sit: 1, far, scream: shout, sleep }
  mom(s, at(f, [0, 0.48, 2.322]), { ...seat, look: -0.21 })
  kid(s, at(f, [0, 0.58, 0.754]), { ...seat, spin: speed })
  grandma(s, at(f, [0, 0.48, -0.719]), { ...seat, look: -0.163 })
  dog(s, at(f, [0, 0.38, -2.366]), { ...seat, talk: 0.94 - sleep * 0.94 })
}
