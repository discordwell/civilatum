import { add, along, atIn, bend, box, mix3, stamp, tube, turned, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { pair, standing, toward, type Pose } from '../../roll/pose'
import { at, block, blue, gold, ink, lathe, line, metal, red, tau, teal, white } from '../../roll/props/kit'
import type { Car, CarModel, Frame, Shot, Sink, State } from '../types'
import { bearing, part, relative, scale, size, tumbling, zero } from './frame'
import { bull, garage, tyreAt } from './garage'
import { cues } from './cue'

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

const models = new Map<CarModel, Sink>()
function model(kind: CarModel) {
  let shape = models.get(kind)
  if (!shape) {
    const body = garage[kind]
    shape = part(m => {
      body.build(m)
      const seat = turned(body.seat, 0)
      stamp(m, books, seat)
      if (kind === 'wagon') return
      block(m, at(seat, [-0.49, 0.43, 0], 0, 0, 0.17), [0.107, 0.49, 0.59], red, 0.094)
      line(m, seat, [0.79, 1.12, 0], [1.24, 0.24, 0], 0.081, ink)
      box(m, at(seat, [0.49, 0.39, 0.18], 0, 0, -0.32), [0.16, 0.067, 0.12], ink)
    })
    models.set(kind, shape)
  }
  return shape
}

export interface Driver { foot: Frame; p: Pose; eye: number; reins?: (body: Frame) => void }
export function car(m: Sink, s: State, r: Car, shot: Shot): Driver {
  const { seat, radius, axle, track } = garage[r.model]
  const t = s.tick / 60
  const wagon = r.model === 'wagon'
  const springs = r.wheels.reduce((a, b) => a + b.press, 0) / 4
  let pose = s.fall ? tumbling(s.fall.thing) : turned(r.at, r.yaw, r.roll, r.pitch)
  // Pivot on the rear axle until the physics takes over at liftoff.
  const { now, prev, enter, leave } = cues(s)
  const lift = (now?.kind === 'wheelie' ? enter : 0) + (prev?.kind === 'wheelie' ? leave : 0)
  if (lift && !r.air && !s.fall) {
    const rear = at(pose, [-axle, radius, 0], 0, 0, lift * Math.max(0, 0.4 - r.pitch))
    pose = at(rear, [axle, -radius, 0])
  }
  const axles = r.air || s.fall || lift ? pose : turned(r.at, r.yaw)
  const f = at(pose, [0, (0.5 - springs) * 0.28 - r.crouch * 0.19, 0])
  const missing = s.act?.kind === 'nothing'
  if (!missing) stamp(m, model(r.model), f)
  if (!missing) for (const [i, wheel] of r.wheels.entries()) {
    const dir = i % 2 === 0 ? -1 : 1
    const hub = at(axles, [i < 2 ? axle : -axle, radius + (wheel.press - springs) * 0.28, dir * track],
      i < 2 ? -r.steer * 0.46 : 0, 0, -wheel.turn)
    tyreAt(m, dir === 1 ? hub : at(hub, zero, Math.PI), r.model)
  }
  const pace = clamp(Math.abs(r.v) / 14)
  const bounce = Math.abs(Math.sin(t * 11)) * pace
  const ox = at(f, [5.61, bounce * 0.13, 0], -0.16 * r.steer, 0, -0.06 * bounce)
  if (wagon && !missing) stamp(m, bull, ox, 0.89)
  const perch = at(f, seat)
  const wheel = at(perch, [0.74, 1.17, 0], 0, 0, -tau / 4 - 0.51)
  const steering = at(wheel, zero, r.steer * 0.52)
  if (!wagon && !missing) stamp(m, rim, steering)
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
  const reins = (body: Frame) => {
    for (const i of [0, 1] as const) {
      const d = 2 * i - 1
      const a = atIn(body, p.hands[i]), b = atIn(ox, [1.61, 1.74, 0.59 * d + 0.42])
      const mid = add(mix3(a, b, 0.5), f.y, -0.63 + 0.14 * bounce)
      tube(m, along(bend(a, mid, b, 6, 1), () => 0.026, f.z), { c: ink, segs: 5, caps: false })
    }
  }
  return { foot, p, eye, reins: wagon && !missing ? reins : undefined }
}
