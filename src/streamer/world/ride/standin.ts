import { atIn, box, hex, rod, turned, within, type Frame, type RGB, type Sink } from '../../deadwatch/ending/mesh'
import { create as climb } from '../../roll/engine'
import { mouse } from '../../roll/mouse'
import { stationWagon } from '../../roll/props'
import { at, block, gold, ink, lathe, metal, orange, tau, tyreBlack, white } from '../../roll/props/kit'
import { coveredWagon, ox } from '../../roll/props/trail'
import type { Car, State } from '../types'
import { CARS, frameOf, REST } from './cars'
import { toFrame } from './turns'

// Plain cars to drive until the jobs `cast` and `hero` have theirs: a body on its springs, four wheels that stay on the
// ground, and he at his wheel. It shows how to put a car together out of its state.

const still = climb()

/** Wheel `i`: its middle, with x ahead and y up as the car has them, steered and turned. */
export function wheelAt(c: Car, i: number, f = frameOf(c)): Frame {
  const k = CARS[c.model]
  const [x, y, z] = k.wheels[i]
  const press = c.wheels[i].press
  return within(f, turned([x, y + (press - REST) * k.travel, z], i < 2 ? -c.steer * k.lock : 0, 0, -c.wheels[i].turn))
}

function tyre(s: Sink, f: Frame, r: number, side: number, wide = 0.24) {
  const hub = at(f, [0, 0, 0], 0, (side * tau) / 4)
  lathe(s, hub, [[-wide, r * 0.94], [-wide * 0.6, r], [wide * 0.6, r], [wide, r * 0.9, white], [wide, r * 0.62], [wide * 1.02, r * 0.55, metal]], tyreBlack, 16)
  for (let i = 0; i < 3; i++) box(s, at(f, [0, 0, side * wide * 1.05], 0, 0, (i * tau) / 6), [r * 0.52, r * 0.09, 0.03], gold)
}

const glass = hex(0x9adcf0)
function body(s: Sink, f: Frame, c: Car) {
  const paint: RGB = { wagon: hex(0x934031), card: hex(0xd79a5f), racer: hex(0x2374de), stunt: hex(0xef273a), family: hex(0x4c9a8a) }[c.model]
  if (c.model === 'wagon') return coveredWagon(s, f, 0, 0)
  if (c.model === 'family') return stationWagon(s, f)
  const y = c.model === 'stunt' ? 1.55 : 0.95
  if (c.model === 'card') {
    const bent = c.dent * 0.5
    block(s, at(f, [0.1, y + 0.05, 0], 0, 0, bent * 0.3), [2.5 - bent, 0.55, 1.15], paint, 0.02)
    box(s, at(f, [-1.4, y + 1.1, 0], 0, 0, 0.12 + bent), [0.06, 0.65, 1.1], paint)
    box(s, at(f, [1.0, y + 0.9, 0], 0, 0, 0.35 + bent), [0.05, 0.42, 1.05], paint)
    for (const z of [-1, 1]) box(s, at(f, [0.2, y + 0.1, z * 1.152]), [0.7, 0.2, 0.005], white)
    return
  }
  block(s, at(f, [0.2, y, 0]), [2.35, 0.42, 1.0], paint, 0.2, 1)
  block(s, at(f, [1.9, y - 0.04, 0]), [0.75, 0.3, 0.75], white, 0.16, 1)
  for (const z of [-1, 1]) {
    block(s, at(f, [-0.7, y + 0.42, z * 0.86]), [1.35, 0.22, 0.16], paint, 0.12, 1)
    lathe(s, at(f, [2.55, y + 0.05, z * 0.55], 0, 0, -tau / 4), [[0, 0.17], [0.08, 0.17, gold], [0.1, 0.12]], ink, 10, 1)
  }
  box(s, at(f, [0.75, y + 0.68, 0], 0, 0, 0.5), [0.04, 0.32, 0.72], glass, 1)
  box(s, at(f, [-0.35, y + 0.44, 0]), [0.8, 0.04, 0.7], ink)
  box(s, at(f, [-2.05, y + 0.9, 0], 0, 0, 0.1), [0.42, 0.05, 1.25], c.model === 'stunt' ? gold : orange)
  for (const z of [-1, 1]) box(s, at(f, [-2, y + 0.62, z * 0.7]), [0.06, 0.28, 0.06], ink)
}

export function standIn(s: Sink, st: State) {
  const c = st.ride as Car, k = CARS[c.model], f = frameOf(c)
  still.tick = st.tick
  if (c.burst < 0.02) body(s, f, c)
  else for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + 0.3, r = c.burst * (2.4 + (i % 3))
    block(s, at(f, [Math.cos(a) * r, 1 + c.burst * (1 + (i % 4)), Math.sin(a) * r], a * c.burst * 3, c.burst * i, c.burst * 4), [0.75, 0.3, 0.6], hex(0xef273a), 0.1, 1)
  }
  if (c.model !== 'wagon' && c.model !== 'family') c.wheels.forEach((_, i) => {
    const side = k.wheels[i][2] < 0 ? -1 : 1
    if (c.lost.length) return tyre(s, toFrame(c.lost[i].q, c.lost[i].at), k.wheels[i][1], side)
    const w = wheelAt(c, i, f)
    if (c.model === 'stunt') rod(s, atIn(f, [k.wheels[i][0] * 0.8, 1.55, k.wheels[i][2] * 0.45]), w.o, 0.13, metal, 0, 6)
    tyre(s, w, k.wheels[i][1], side, c.model === 'stunt' ? 0.38 : 0.26)
  })
  if (c.model === 'wagon') {
    const g = turned(atIn(f, [6.2, 0, 0]), c.yaw - c.steer * k.lock, 0, 0)
    const step = Math.sin(c.wheels[0].turn * 3)
    ox(s, { ...g, o: [g.o[0] + g.x[0] * 2.4, c.at[1] + Math.abs(step) * 0.14 * Math.min(1, Math.abs(c.v) / 4), g.o[2] + g.x[2] * 2.4] }, 0.5 + 0.5 * step, 1 - c.breath)
  }
  if (st.fall) {
    const h = toFrame(st.fall.him.q, st.fall.him.at)
    return mouse(s, { ...h, o: atIn(h, [0, -0.6, 0]) }, still)
  }
  const seat = within(f, turned([k.seat[0], k.seat[1] - 0.75, 0], 0, 0, 0))
  mouse(s, seat, still)
  const wheel = at(f, [k.seat[0] + 0.95, k.seat[1] - 0.25, 0], 0, 0, -0.95)
  lathe(s, at(wheel, [0, 0, 0], c.steer * 1.6), [[-0.05, 0.52], [0.05, 0.52], [0.05, 0.42], [-0.05, 0.42]], ink, 14, 0, 'loop')
}
