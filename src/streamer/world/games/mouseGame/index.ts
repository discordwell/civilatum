import { TOP } from '../../places/plate/ground'
import { place } from '../../places/plate/letters'
import { newCar } from '../../ride/cars'
import type { Game, Input, State } from '../../types'
import { after, before, odd, shows } from '../bigCheese/odd'
import * as oddly from '../bigCheese/oddview'
import { drawArrow, newArrow, waits } from './arrow'
import { bot } from './bot'
import { inGrey } from './colour'
import { behindCar, behindHim, breathing, over } from './first'
import * as course from './course'
import * as deleting from './deleting'
import { mapOf, ROUNDS } from './map'
import { Over } from './Over'
import { CAR, kindOf, paceOf, TITLE } from './plan'
import type { Round } from './round'
import type { Rules } from './rules'
import * as saving from './saving'
import { drawLeft, drawShy } from './shy'

// MOUSE GAME (1): "new idea. delete everything." The family's car goes piece by piece while he still sits in it, and what is left is a
// cylinder. After that each round is one more thing that a pointer can do.

/** What is kept of it from one time to the next: that he has seen the car go. */
interface Kept { seen: boolean }

function begin(s: State, level: number, kept?: Kept): Rules {
  const kind = kindOf(level)
  const first = kind === 'delete'
  if (first) s.ride = newCar('family', { at: [CAR.x, TOP, CAR.z], yaw: CAR.yaw })
  if (first) for (let i = 10; i < 15; i++) place(s, i, [CAR.x, -300, i], [0, 0, 0, 1], true)
  const r: Rules = { level, kind, pace: paceOf(level), began: 0, arrow: newArrow([0, TOP + 30, 200]), traces: [], greens: first ? course.greensOf() : [], need: 1,
    car: first ? deleting.begin(0, !!kept?.seen) : null, shark: { since: 0, up: 0, mouth: 0, done: false }, missed: 0, helped: 0, more: null, won: 0, asks: null, used: { jump: false, steer: false }, odd: odd() }
  if (kind !== 'delete') ROUNDS[kind].begin(r)
  return r
}
/** What this round is about; the first is told in deleting.ts and course.ts. */
const roundOf = (r: Rules): Round | null => (r.kind === 'delete' ? null : ROUNDS[r.kind])

const wakes = (i: Input): boolean => !!(i.drive || i.lean || i.jump || i.squeak)

/** Ticks from the first picture to the eye behind the car: so long one watches the title change. */
const STAYS = 130

const goalOf = (r: Rules): { have: number; need: number; unit: string } =>
  roundOf(r)?.goal?.(r) ?? { have: r.greens.filter((g) => g.faint).length, need: r.need, unit: r.need === 1 ? 'green thing' : 'green things' }

export const mouseGame: Game<Rules> = {
  id: 'mouseGame', title: 'MOUSE GAME (1)', map: mapOf(0), maps: mapOf, ride: 'wheel', style: 'grey', linger: saving.LINGER,
  begin: (s, _w, level, memory) => begin(s, level, memory as Kept | undefined),
  keep: (r): Kept | undefined => (r.car && (r.car.quick || r.car.scene !== 'drive') ? { seen: true } : undefined),
  input(r, s, _w, input) {
    if (!r.began) return wakes(input) ? input : {}
    // It is won, and the window asks. Whoever still holds W does not roll out of the picture.
    if (r.won || roundOf(r)?.shows?.(r, s)) return { squeak: input.squeak }
    if (r.car && r.car.scene !== 'over') return deleting.driven(r.car, s, input)
    return before(r.odd, s, r.kind === 'delete' ? course.keys(s, input) : input)
  },
  step(r, s, w, input) {
    if (!r.began) {
      if (!wakes(input)) return r.car ? waits(r.arrow, s, [TITLE[0] - 1.4, TOP + 5.6, TITLE[2] + 1.5]) : undefined
      r.began = s.tick
      if (r.car) r.car = deleting.begin(s.tick, r.car.quick)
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
    const { have, need } = goalOf(r)
    for (const g of r.greens) {
      drawShy(sink, g, s)
      if (need > 1 && !r.won) drawLeft(sink, g, s, need - have)
    }
    course.drawShark(r, sink, s)
    roundOf(r)?.draw?.(r, sink, s, shot)
    oddly.draw(r.odd, sink, s, shot)
    if (r.car) deleting.draw(r, sink, s, shot)
    saving.draw(r, sink, s)
    drawArrow(sink, r, s, shot)
  },
  hero: (r, sink, s, w, shot) => oddly.him(r.odd, sink, s, w, shot),
  bot,
  aims: (r, s) => r.greens.find((g) => !g.faint && Math.hypot(g.at[0] - s.ride.at[0], g.at[2] - s.ride.at[2]) < 40)?.at ?? null,
  goal: (r) => ({ ...goalOf(r), done: !!r.won }),
  eye(r, s, w, own, shape = 16 / 9) {
    const { start } = w.map
    const title = r.car ? behindCar(start, shape) : behindHim(start, shape)
    if (!r.began) return breathing(title, s.tick)
    if (r.car && s.tick - r.began < STAYS) return over(title, own, (s.tick - r.began) / STAYS)
    const mine = deleting.eye(r, s, own, shape) ?? roundOf(r)?.eye?.(r, s, own, shape) ?? null
    return saving.eye(r, s, mine ?? own, shape) ?? mine ?? oddly.eye(r.odd, s, own)
  },
  look: (r, s) => roundOf(r)?.look?.(r, s) ?? { style: 'grey' },
  // All of them are his cheese's and his own: while he still sits in the car there is none to see.
  showing: (r, s) => (s.ride.kind === 'wheel' ? shows(r.odd, false, s) : []),
  Over,
}
