import { add, along, atIn, bend, box, dirIn, mix3, stamp, tube, turned, within, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { pair, standing, toward, type Pose } from '../../roll/pose'
import { at, block, blue, gold, ink, lathe, line, metal, red, tau, teal, white } from '../../roll/props/kit'
import type { Car, Frame, Shot, Sink, State } from '../types'
import { cardCar, coveredWagon, familyCar, ox, racer, stuntCar } from '../cast'
import { shaftsOf } from '../cast/wagon'
import { CARS } from '../ride/cars'
import { oxAt } from '../ride/ox'
import { castPose } from '../ride/stance'
import { bearing, gripOf, part, relative, rimOf, scale, size, tumbling, zero } from './frame'
import { cues } from './cue'
import { FACES } from './faces'
import { HELD } from './rig'
import { turnsSlowly } from './springs'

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
  line(m, seat, [0.79, 1.01, 0], [1.24, 0.24, 0], 0.081, ink)
  box(m, at(seat, [0.49, 0.39, 0.18], 0, 0, -0.32), [0.16, 0.067, 0.12], ink)
})
const vehicles = { wagon: coveredWagon, card: cardCar, racer, stunt: stuntCar, family: familyCar }
/** Its parts without the furniture: four wheels, the body, what is on top of it. */
const PARTS = [1, 2, 3, 4, 5, 6]

interface Tilt { y: number; pitch: number; roll: number }
/** The shafts of the wagon go with the ox. */
const pole = ({ ox: o }: Car) => (o ? { swing: o.turn, nod: Math.asin(clamp(o.high / 4.6, -0.6, 0.6)) } : { swing: 0, nod: 0 })
/** The car on its springs, and where he sits in it. Wheels that have come off are drawn where they roll. */
function vehicle(m: Sink, r: Car, bare: Tilt | null, rear: number) {
  const { f: stands, p: pose } = castPose(r)
  // The reins are in his paws: he draws them. And the shark has had its share of the cardboard (games/carGame).
  const p = { ...pose, ...pole(r), held: 1, bites: r.bug.bites }
  const draw = vehicles[r.model]
  const [x, y] = CARS[r.model].wheels[2]
  // Up on its back wheels, until it is in the air by itself.
  const f = rear ? at(at(stands, [x, y, 0], 0, 0, rear), [-x, -y, 0]) : stands
  // Somebody else draws it: only where he sits.
  if (bare) return { f, seat: draw(m, at(f, [0, bare.y, 0], 0, bare.roll, bare.pitch), { ...p, part: 9 }).seat }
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
  return { f, seat }
}

export interface Driver { foot: Frame; p: Pose; eye: number; reins?: (body: Frame) => void }
export function car(m: Sink, s: State, r: Car, shot: Shot): Driver {
  const t = s.tick / 60
  const wagon = r.model === 'wagon'
  const springs = r.wheels.reduce((a, b) => a + b.press, 0) / 4
  const { now, prev, enter, leave } = cues(s)
  const rear = r.air || s.fall || wagon ? 0 : (now?.kind === 'wheelie' ? enter : 0) + (prev?.kind === 'wheelie' ? leave : 0)
  // `nothing`: there is no car any more, whoever took it.
  const bare = r.bare ?? (now?.kind === 'nothing' ? { y: 0, pitch: 0, roll: 0, rim: false } : null)
  const { f, seat } = vehicle(m, r, bare, rear * Math.max(0, 0.4 - r.pitch))
  const pace = clamp(Math.abs(r.v) / 14)
  const bounce = Math.abs(Math.sin(t * 11)) * pace
  if (r.ox && !bare) {
    // The rules say where he stands; tired, he looks at you.
    const rests = r.bug.rests ? 1 : 0
    ox(m, oxAt(r), { step: r.wheels[0].turn * 0.36, run: clamp(Math.abs(r.v) / 11), refuse: rests, look: rests * -1.2,
      chew: 0.5 + 0.5 * Math.sin(t * 7), toss: r.push > 0 ? 1 : 0 })
  }
  // The books are 0.68 high, and cast/ says where their top is.
  const perch = at(seat, [0, -0.68, 0])
  const steering = scale(within(at(perch, [0.74, 1.06, 0]), rimOf(r.steer)), 0.85)
  if (bare) {
    if (bare.rim) stamp(m, rim, steering)
  } else if (wagon) stamp(m, books, perch)
  else {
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
    toes: [0.87, 0.87], ears: -pace * (0.75 + 0.21 * Math.sin(t * 27)), shell: shock * 0.16, arms: 1.16,
    curl: 0.73, lift: 0.64, wag: 0.82, gaze: [8, 0.8, r.steer * 6],
  })
  toward(p, 1, FACES.calm)
  toward(p, clamp(Math.abs(r.steer) * 1.6 - 0.4), FACES.works)
  toward(p, 0.8 * pace * (1 - clamp(Math.abs(r.steer) * 2)), FACES.wind)
  p.feet[1] = mix3(p.feet[1], [0.51, -0.62, 0.24], pedal)
  p.toes[1] *= 1 - pedal
  const look = Math.max(ease((Math.abs(r.side) - 1.1) / 2.8), ease(-s.input.drive), ease(Math.abs(r.spin[2])))
  toward(p, look, { ...FACES.scream, mouth: 0.6, yaw: eye * 0.36, turn: eye * 0.64, nod: 0.24, ears: 1, you: 1 })
  turnsSlowly(m, s, p)
  const body = bodyOf(scale(foot, size), p)
  for (const i of [0, 1] as const) {
    const d = 2 * i - 1
    if (wagon) {
      if (s.fall) continue
      p.hands[i] = [0.78, 0.01 + d * 0.13 * Math.sin(t * 9), d * 0.54]
    } else {
      // The rim goes through his hand, wherever that is on it.
      const grip = within(foot, gripOf(r.steer, d)), rim = add(steering.o, dirIn(foot, gripOf(r.steer, d).o), 0.59 * 0.85)
      p.hands[i] = relative(body, add(add(rim, grip.x, -HELD[0] * size), grip.y, -HELD[1] * size))
    }
  }
  const { swing, nod } = pole(r), shafts = shaftsOf(f, swing, nod)
  const reins = (body: Frame) => {
    for (const i of [0, 1] as const) {
      const d = 2 * i - 1
      const a = atIn(body, p.hands[i]), b = atIn(shafts, [7.79, 2.79, 0.868 * d])
      const mid = add(mix3(a, b, 0.5), f.y, -0.53 + 0.14 * bounce)
      tube(m, along(bend(a, mid, b, 8, 1), () => 0.04, f.z), { c: ink, segs: 4, caps: false })
    }
  }
  return { foot, p, eye, reins: wagon && !bare && !s.fall ? reins : undefined }
}
