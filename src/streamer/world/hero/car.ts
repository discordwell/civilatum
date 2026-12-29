import { atIn, box, mix3, stamp, turned, within, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { pair, standing, toward, type Pose } from '../../roll/pose'
import { at, block, blue, gold, ink, lathe, line, metal, red, tau, teal, white } from '../../roll/props/kit'
import type { Car, Frame, Shot, Sink, State } from '../types'
import { cardCar, coveredWagon, familyCar, ox, racer, stuntCar } from '../cast'
import { CARS } from '../ride/cars'
import { oxAt } from '../ride/ox'
import { castPose } from '../ride/stance'
import { act } from './acts'
import { bearing, part, relative, scale, size, tumbling, zero } from './frame'

const books = part(m => {
  for (const [i, cover] of [red, teal, blue, gold].entries()) {
    const f = turned([0, 0.17 * i, 0], 0.18 * Math.cos(i * 2))
    box(m, at(f, [0, 0.085, 0]), [0.43, 0.08, 0.56], cover)
    box(m, at(f, [0.033, 0.085, 0]), [0.42, 0.056, 0.566], white)
    box(m, at(f, [0, 0.085, 0.558]), [0.43, 0.085, 0.02], cover)
    for (const x of [-0.31, 0.31]) box(m, at(f, [x, 0.085, 0.58]), [0.02, 0.075, 0.006], white)
  }
})
const rim = part(m => {
  lathe(m, WORLD, [[-0.071, 0.65], [0.067, 0.65], [0.074, 0.528], [-0.077, 0.528]], ink, 22, 0, 'loop')
  for (let i = 0; i < 3; i++) {
    const spoke = turned(zero, i * tau / 3)
    box(m, at(spoke, [0.29, 0, 0]), [0.287, 0.04, 0.061], metal)
  }
  lathe(m, WORLD, [[-0.139, 0.139, red], [-0.07, 0.196, ink], [0.09, 0.21], [0.29, 0.084]], red, 10)
  box(m, at(WORLD, [-0.59, 0, 0]), [0.071, 0.083, 0.069], gold)
})

/** What he sits at: the pile of books, the back of the seat, the column of the wheel. The rest of the car is cast/'s. */
const furniture = part(m => {
  const seat = turned(zero, 0)
  stamp(m, books, seat)
  block(m, at(seat, [-0.49, 0.43, 0], 0, 0, 0.17), [0.107, 0.49, 0.59], red, 0.094)
  line(m, seat, [0.79, 1.12, 0], [1.24, 0.24, 0], 0.081, ink)
  box(m, at(seat, [0.49, 0.39, 0.18], 0, 0, -0.32), [0.16, 0.067, 0.12], ink)
})
const vehicles = { wagon: coveredWagon, card: cardCar, racer, stunt: stuntCar, family: familyCar }
/** Its parts without the furniture: four wheels, the body, what is on top of it. */
const PARTS = [1, 2, 3, 4, 5, 6]

/** The car on its springs, and where he sits in it. Wheels that have come off are drawn where they roll. */
function vehicle(m: Sink, r: Car): Frame {
  const { f, p: sprung } = castPose(r)
  // The shafts of the wagon go with the ox.
  const p = r.ox ? { ...sprung, swing: r.ox.turn, nod: Math.asin(clamp(r.ox.high / 4.6, -0.6, 0.6)) } : sprung
  const draw = vehicles[r.model]
  // Somebody else draws it: only where he sits.
  if (r.bare) return draw(m, at(f, [0, r.bare.y, 0], 0, r.bare.roll, r.bare.pitch), { ...p, part: 9 }).seat
  let seat = f
  if (!r.burst && !r.lost.length) for (const n of PARTS) seat = draw(m, f, { ...p, part: n }).seat
  else for (const n of PARTS) {
    const off = n < 5 ? r.lost[n - 1] : undefined
    if (!off) seat = draw(m, f, { ...p, part: n }).seat
    else {
      const [x, y, z] = CARS[r.model].wheels[n - 1]
      draw(m, within(tumbling(off), turned([-x, -y, -z], 0)), { part: n })
    }
  }
  return seat
}

export interface Driver { foot: Frame; p: Pose; eye: number }
export function car(m: Sink, s: State, r: Car, shot: Shot): Driver {
  const t = s.tick / 60
  const wagon = r.model === 'wagon'
  const springs = r.wheels.reduce((a, b) => a + b.press, 0) / 4
  const top = vehicle(m, r)
  const pace = clamp(Math.abs(r.v) / 14)
  const bounce = Math.abs(Math.sin(t * 11)) * pace
  if (r.ox) {
    // Tired, he stands and looks at you.
    const rests = r.bug.rests ? 1 : 0
    ox(m, oxAt(r), { step: r.wheels[0].turn * 0.36, run: clamp(Math.abs(r.v) / 11), refuse: rests, look: rests * -1.2,
      chew: 0.5 + 0.5 * Math.sin(t * 7), toss: r.push > 0 ? 1 : 0 })
  }
  // The books are 0.68 high, and cast/ says where their top is.
  const perch = at(top, [0, -0.68, 0])
  const wheel = at(perch, [0.74, 1.17, 0], 0, 0, -tau / 4 - 0.51)
  const steering = at(wheel, zero, r.steer * 1.3)
  if (wagon) stamp(m, books, perch)
  else if (r.bare) {
    if (r.bare.rim) stamp(m, rim, steering)
  } else {
    stamp(m, furniture, perch)
    stamp(m, rim, steering)
  }
  const shock = clamp(Math.abs(r.vy) / 13 + Math.abs(springs - 0.5) * 1.38 + (r.air ? 0.42 : 0))
  const pedal = wagon ? 0 : clamp(s.input.drive * 1.5 - pace)
  const foot = at(perch, [0.18 * pedal, 0.684 + 0.34 * shock + bounce * 0.06 + pedal * 0.23, 0])
  const eye = bearing(foot, shot)
  const p = standing()
  Object.assign(p, {
    yaw: eye * 0.084, turn: eye * 0.17 - r.steer * 0.43, side: 0.42 * r.steer, cock: -0.26 * r.steer,
    roll: 0.1 - 0.41 * pedal, nod: 0.07 + 0.1 * bounce, up: 0.51, feet: pair(0.62, 0.14, 0.31),
    toes: [0.87, 0.87], ears: -pace * (0.75 + 0.21 * Math.sin(t * 27)), shell: shock * 0.16, arms: 1,
    curl: 0.73, lift: 0.64, wag: 0.82,
  })
  p.feet[1] = mix3(p.feet[1], [0.51, -0.62, 0.24], pedal)
  p.toes[1] *= 1 - pedal
  const look = Math.max(ease((Math.abs(r.side) - 1.1) / 2.8), ease(-s.input.drive), ease(Math.abs(r.spin[2])))
  toward(p, look, { yaw: eye * 0.36, turn: eye * 0.64, wide: 1, mouth: 0.35, nod: 0.24, ears: 1 })
  const body = bodyOf(scale(foot, size), p)
  for (const i of [0, 1] as const) {
    const d = 2 * i - 1
    if (wagon) {
      if (s.fall) continue
      p.hands[i] = [0.78, 0.01 + d * 0.13 * Math.sin(t * 9), d * 0.54]
    } else p.hands[i] = relative(body, atIn(steering, [-0.295, -0.044, 0.508 * d]))
  }
  return act(s, { foot, p, eye })
}
