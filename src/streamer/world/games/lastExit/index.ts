// Last Exit: pack a family into a station wagon and drive it away from a storm that eats the world.
import { frameOf } from '../../ride/cars'
import { say } from '../../ride'
import type { Car, Game, Input, State } from '../../types'
import { clamp, wrap } from '../../../roll/math'
import { THINGS, type ThingId } from '../../places/exit/luggage'
import { tripEye } from './eye'
import { dad, rider, calm } from './folk'
import { exitMap } from './map'
import { stack } from './stack'
import type { Trip } from './state'
import { newTower, stepTower } from './tower'
import { wagon } from './wagon'
import { along, LONG } from './way'

const DT = 1 / 60
const car = (s: State) => s.ride as Car

export const load = (id: ThingId) => ({ id, tall: THINGS[id].size[1], weight: THINGS[id].weight })

export const lastExit: Game<Trip> = {
  id: 'lastExit', title: 'Last Exit', map: exitMap, ride: 'family', style: 'trash',
  begin(s, _w, level) {
    const c = car(s)
    const tower = newTower()
    tower.up = (['tv', 'tent', 'mattress', 'gascan', 'gascan', 'lamp'] as const).map(load)
    return { level, phase: 'drive', since: s.tick, way: 0, off: 0, tower, hang: 0, hangV: 0, was: { yaw: c.yaw, v: c.v, off: 0 } }
  },
  step(r, s) {
    const c = car(s)
    Object.assign(r, along(c.at[0], c.at[2], r.way))
    const side = (-c.v * wrap(c.yaw - r.was.yaw)) / DT, fore = (c.v - r.was.v) / DT
    const { up } = r.tower
    const told = stepTower(r.tower, { side: clamp(side, -20, 20), fore: clamp(fore, -16, 16), air: c.air > 8 })
    if (told === 'falls') {
      up.pop()
      say(s, 'lost', 2, c.at)
    }
    if (told === 'saved') say(s, 'save', 2, c.at)
    r.hangV += ((r.tower.tip - r.hang) * 90 - r.hangV * 13) * DT
    r.hang += r.hangV * DT
    r.was = { yaw: c.yaw, v: c.v, off: r.off }
  },
  draw(r, sink, s) {
    const c = car(s), { body, seat, roof } = wagon(sink, frameOf(c), c, 0, r.hang)
    const bend = clamp(c.steer * c.v / 22, -1, 1) * -1
    for (const who of ['mom', 'kid', 'grandma', 'dog'] as const) rider(sink, body, who, calm(), r.hang, bend, s.tick)
    dad(sink, seat, c, bend, { back: 0, scared: Math.abs(r.hang), up: 0, shut: 0 }, s.tick)
    stack(sink, r.tower, roof, s.tick)
  },
  bot: (r, s): Input => follow(r, s, 24),
  goal: (r) => ({ have: Math.min(1500, Math.round(r.way)), need: 1500, done: r.way > LONG - 40, unit: 'm' }),
  eye: tripEye,
  showing: () => [],
}

/** Drives along the middle at such a speed, as somebody does who looks ahead. */
export function follow(r: Trip, s: State, speed: number, beside = 0): Input {
  const c = car(s)
  const see = 5 + Math.max(0, c.v) * 0.55
  const want = along(c.at[0], c.at[2], r.way)
  const p = point(want.way + see, beside)
  const turn = wrap(Math.atan2(c.at[2] - p[2], p[0] - c.at[0]) - c.yaw)
  return { drive: c.v < speed - 0.5 ? 1 : c.v > speed + 1.5 ? -1 : 0, lean: clamp(-turn * 4.2, -1, 1), jump: false, squeak: false }
}
import { beside as point } from './way'
