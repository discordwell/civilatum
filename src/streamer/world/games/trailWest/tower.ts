import { add, atIn, type Frame } from '../../../deadwatch/ending/mesh'
import { DT } from '../../ride/tuning'
import type { Ox, Run } from './run'

// Oxen on a roof. Each sits on the one below him, leans a little later than he does, and is squashed when one more lands.

/** Where the lowest sits, in the frame of the wagon, and how much higher each next one does. */
export const SEAT = [-1.1, 4.95, 0] as const
export const TALL = 1.52

const BEND = { swing: 6.5, calm: 0.16, lag: 0.5, hang: 1.5, most: 0.2 }
const PRESS = { swing: 17, calm: 0.2 }

/** Everybody ducks: how much lower each of them is then, and how far they have got with it. */
export const FLAT = 0.44
export const flatOf = (r: Run): number => (r.now === 'floats' ? r.float.crouch : 0)

/** fuelBackwards: with every litre over a hundred Greg is rounder. 1 as he is, 2 a ball. */
export const fatOf = (r: Run, o: Ox): number => (o.no === 1 ? 1 + Math.max(0, Math.min(1, (r.fuel - 100) / 110)) : 1)

export const riders = (r: Run): Ox[] => r.tower.map((i) => r.oxen[i]!)

/** One tick: `a` is how far the wagon leans, `turns` how fast that changes. */
export function sway(r: Run, a: number, turns: number): void {
  let lean = a
  for (const o of riders(r)) {
    lean += o.bend
    o.bendV += (-(BEND.swing ** 2) * o.bend - 2 * BEND.calm * BEND.swing * o.bendV - BEND.lag * turns + BEND.hang * Math.sin(lean)) * DT
    o.bend = Math.max(-BEND.most, Math.min(BEND.most, o.bend + o.bendV * DT))
    o.pressV += (-(PRESS.swing ** 2) * o.press - 2 * PRESS.calm * PRESS.swing * o.pressV) * DT
    o.press = Math.max(-0.25, Math.min(0.55, o.press + o.pressV * DT))
  }
}

/** Somebody has landed on them: it goes down through all of them. */
export function squash(r: Run, hard: number): void {
  riders(r).forEach((o, i, all) => { o.pressV += hard * 0.8 ** (all.length - 1 - i) })
}

/** Turned about its own x by `a`, its top to the right. */
export function leant(f: Frame, a: number): Frame {
  const [c, s] = [Math.cos(a), Math.sin(a)]
  return { o: f.o, x: f.x, y: add([f.y[0] * c, f.y[1] * c, f.y[2] * c], f.z, s), z: add([f.z[0] * c, f.z[1] * c, f.z[2] * c], f.y, -s) }
}

/** What each of them sits on, from the roof up; the last one is where the next will sit. */
export function seats(r: Run, wagon: Frame, sag: number): Frame[] {
  const tall = TALL * (1 - FLAT * flatOf(r))
  let f: Frame = { ...wagon, o: atIn(wagon, [SEAT[0], SEAT[1] - sag, SEAT[2]]) }
  const out: Frame[] = []
  for (const o of riders(r)) {
    f = leant(f, o.bend)
    out.push(f)
    f = { ...f, o: add(f.o, f.y, tall * (1 - o.press) * (0.25 + 0.75 * fatOf(r, o))) }
  }
  return [...out, f]
}
