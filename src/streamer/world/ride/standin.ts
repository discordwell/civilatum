import { atIn, FLOATS, turned, within, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { create as climb } from '../../roll/engine'
import { mouse } from '../../roll/mouse'
import { at } from '../../roll/props/kit'
import { cardCar, carPose, coveredWagon, familyCar, ox, racer, stuntCar, type CarPose } from '../cast'
import type { Car, State } from '../types'
import { CARS, frameOf, HUGE, REST } from './cars'
import { toFrame } from './turns'

// He in the cars of cast/, until the job `hero` draws him: how a car is put together out of its state.

const still = climb()
/** How far the bodies of cast/ go on their springs. */
const CAST = 0.324

/**
 * A car as cast/ wants it: the frame of the ground under its four wheels, and in the pose how far its body is over from that.
 * So the wheels stay on the ground and the body is exactly where the rules have it.
 */
export function castPose(c: Car): { f: Frame; p: CarPose } {
  const k = CARS[c.model], body = frameOf(c)
  const [fl, fr, bl, br] = c.wheels.map((w) => w.press)
  const [front, , side] = k.wheels[1]
  const roll = (fr + br - fl - bl) / (4 * side), pitch = (bl + br - fl - fr) / (4 * front)
  const up = ((fl + fr + bl + br) / 4 - REST) * k.travel
  const f = within(body, turned([0, up, 0], 0, -roll * k.travel, -pitch * k.travel))
  return { f, p: { ...carPose(c), roll: roll * (k.travel - CAST), pitch: pitch * (k.travel - CAST), steer: -c.steer * k.lock, hit: c.dent, burst: c.burst } }
}

const draw = { wagon: coveredWagon, card: cardCar, racer, stunt: stuntCar, family: familyCar }

export function standIn(s: Sink, st: State) {
  const from = s.n
  whole(s, st)
  if (!st.bugs.includes('hugeCar')) return
  for (let i = from; i < s.n; i += FLOATS) for (let k = 0; k < 3; k++) s.data[i + k] = st.ride.at[k] + (s.data[i + k] - st.ride.at[k]) * HUGE
}

function whole(s: Sink, st: State) {
  const c = st.ride as Car, k = CARS[c.model]
  const { f, p } = castPose(c)
  still.tick = st.tick
  const draws = draw[c.model]
  let seat: Frame
  if (c.lost.length) {
    seat = draws(s, f, { ...p, part: 5 }).seat
    draws(s, f, { ...p, part: 6 })
    draws(s, f, { ...p, part: 7 })
    // A wheel by itself: the car it belongs to is somewhere else.
    c.lost.forEach((w, i) => {
      const g = toFrame(w.q, w.at)
      draws(s, within(g, turned([-k.wheels[i][0], -k.wheels[i][1], -k.wheels[i][2]], 0)), { part: i + 1 })
    })
  } else seat = draws(s, f, p).seat
  if (c.model === 'wagon') {
    const g = at(f, [k.wheels[0][0] + 0.6, 0, 0], -c.steer * k.lock)
    ox(s, at(g, [4.2, 0, 0]), { step: c.wheels[0].turn * 0.36, run: Math.min(1, Math.abs(c.v) / 11), refuse: c.bug.rests ? 1 : 0, look: c.bug.rests ? -1.2 : 0, chew: 1 - c.breath })
  }
  if (st.fall) {
    const h = toFrame(st.fall.him.q, st.fall.him.at)
    return mouse(s, { ...h, o: atIn(h, [0, -0.6, 0]) }, still)
  }
  mouse(s, at(seat, [0, 0, 0]), still)
}
