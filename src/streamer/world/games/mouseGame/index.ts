import { add, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/plate/ground'
import { place } from '../../places/plate/letters'
import { newCar } from '../../ride/cars'
import type { Eye, Game, Input, State } from '../../types'
import { after, before, odd, shows } from '../bigCheese/odd'
import * as oddly from '../bigCheese/oddview'
import { drawArrow, newArrow, waits } from './arrow'
import { bot } from './bot'
import { inGrey } from './colour'
import * as course from './course'
import * as deleting from './deleting'
import { mapOf, ROUNDS } from './map'
import { Over } from './Over'
import { CAR, kindOf, paceOf, TITLE } from './plan'
import type { Round } from './round'
import type { Rules } from './rules'
import * as saving from './saving'
import { drawShy } from './shy'

// MOUSE GAME (1): "new idea. delete everything." The family's car goes piece by piece while he still sits in it, and what is left is a
// cylinder. After that each round is one more thing that a pointer can do.

function begin(s: State, level: number): Rules {
  const kind = kindOf(level)
  const first = kind === 'delete'
  if (first) s.ride = newCar('family', { at: [CAR.x, TOP, CAR.z], yaw: CAR.yaw })
  if (first) for (let i = 10; i < 15; i++) place(s, i, [CAR.x, -300, i], [0, 0, 0, 1], true)
  const r: Rules = { level, kind, pace: paceOf(level), began: 0, arrow: newArrow([0, TOP + 30, 200]), traces: [], greens: first ? course.greensOf() : [], need: 1,
    car: first ? deleting.begin(0) : null, shark: { since: 0, up: 0, mouth: 0, done: false }, missed: 0, helped: 0, more: null, won: 0, used: { jump: false, steer: false }, odd: odd() }
  if (kind !== 'delete') ROUNDS[kind].begin(r)
  return r
}
/** What this round is about; the first is told in deleting.ts and course.ts. */
const roundOf = (r: Rules): Round | null => (r.kind === 'delete' ? null : ROUNDS[r.kind])

const wakes = (i: Input): boolean => !!(i.drive || i.lean || i.jump || i.squeak)

/** From behind the car: the ten boxes, and all that nothing round them. */
const FIRST: Eye = { at: [CAR.x - 14.5, TOP + 4.6, CAR.z + 4.6], aim: [CAR.x + 18, TOP + 3.3, CAR.z + 5.4], up: [0, 1, 0], wide: 0.8 }
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]

export const mouseGame: Game<Rules> = {
  id: 'mouseGame', title: 'MOUSE GAME (1)', map: mapOf(0), maps: mapOf, ride: 'wheel', style: 'grey', linger: saving.LINGER,
  begin: (s, _w, level) => begin(s, level),
  input(r, s, _w, input) {
    if (!r.began) return wakes(input) ? input : {}
    if (r.car && r.car.scene !== 'over') return deleting.driven(r.car, s, input)
    return before(r.odd, s, r.kind === 'delete' ? course.keys(s, input) : input)
  },
  step(r, s, w, input) {
    if (!r.began) {
      if (!wakes(input)) return r.car ? waits(r.arrow, s, [TITLE[0] - 1.4, TOP + 5.6, TITLE[2] + 1.5]) : undefined
      r.began = s.tick
      if (r.car) r.car = deleting.begin(s.tick)
    }
    if (input.jump) r.used.jump = true
    if (input.lean) r.used.steer = true
    if (r.car && r.car.scene !== 'over') deleting.step(r, s, input)
    else if (r.kind === 'delete') course.step(r, s)
    else roundOf(r)!.step(r, s, w, input)
    saving.step(r, s)
    after(r.odd, s, w)
  },
  draw(r, sink, s, _w, shot) {
    inGrey(!roundOf(r)?.look?.(r, s))
    for (const g of r.greens) drawShy(sink, g, s)
    course.drawShark(r, sink, s)
    roundOf(r)?.draw?.(r, sink, s, shot)
    oddly.draw(r.odd, sink, s, shot)
    if (r.car) deleting.draw(r, sink, s, shot)
    saving.draw(r, sink, s)
    drawArrow(sink, r, s, shot)
  },
  hero: (r, sink, s, w, shot) => oddly.him(r.odd, sink, s, w, shot),
  bot,
  goal: (r) => ({ have: r.greens.filter((g) => g.faint).length, need: r.need, done: !!r.won, unit: 'green things' }),
  eye(r, s, _w, own) {
    if (!r.began && r.car) return { ...FIRST, at: add(FIRST.at, turned([0, 0, 0], 0).y, 0.12 * Math.sin(s.tick / 50)) }
    const t = (s.tick - r.began) / 75
    if (r.car && t < 1) {
      const k = t * t * (3 - 2 * t)
      return { at: mix(FIRST.at, own.at, k), aim: mix(FIRST.aim, own.aim, k), up: own.up, wide: FIRST.wide + (own.wide - FIRST.wide) * k }
    }
    const mine = deleting.eye(r, s, own) ?? roundOf(r)?.eye?.(r, s, own) ?? null
    return saving.eye(r, s, mine ?? own) ?? mine ?? oddly.eye(r.odd, s, own)
  },
  look: (r, s) => roundOf(r)?.look?.(r, s) ?? { style: 'grey' },
  // All of them are his cheese's and his own: while he still sits in the car there is none to see.
  showing: (r, s) => (s.ride.kind === 'wheel' ? shows(r.odd, false, s) : []),
  Over,
}
