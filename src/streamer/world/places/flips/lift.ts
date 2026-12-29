import { add, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { duck } from '../../../roll/props'
import { at, block } from '../../../roll/props/kit'
import type { Actor, Body, Site, State } from '../../types'
import { F, LANE } from './plan'
import { C, slab } from './shapes'

// The jury: three ducks on a scissor lift that keeps to its lane. In the game the rules lead it (`led`); on the island it
// has the car to mark that never came down.

export interface LiftState {
  /** Where it is on its lane, how high its platform is above the floor, and how far it leans to its right. */
  x: number
  y: number
  sway: number
  /** Where it goes. */
  toX: number
  toY: number
  /** What each of the three shows, and how far his paddle is up. */
  marks: [number, number, number]
  up: [number, number, number]
  /** They look at this point. */
  look: V3
  /** Somebody else tells it where to go. */
  led: boolean
}
const FAST = { along: 24, up: 14 }

export const lift: Actor<LiftState> = {
  id: 'flips.lift', at: [(LANE.x0 + LANE.x1) / 2, F, LANE.z], wakes: 400,
  begin: () => ({ x: 186, y: 6, sway: 0, toX: 186, toY: 6, marks: [10, 8, 0], up: [0, 0, 0], look: [186, F + 3, -140], led: false }),
  step(me, s) {
    if (!me.led) me.look = s.fall?.him.at ?? s.ride.at
    const dx = clamp(clamp(me.toX, LANE.x0, LANE.x1) - me.x, -FAST.along / 60, FAST.along / 60)
    me.x += dx
    me.y += clamp(clamp(me.toY, 2, 30) - me.y, -FAST.up / 60, FAST.up / 60)
    // The higher, the more it swings, and it swings after it has stopped.
    const most = (6 * Math.PI * clamp(me.y / 30)) / 180
    me.sway += (most * Math.sin(s.tick * 0.045) - dx * 0.25 * clamp(me.y / 12) - me.sway) * 0.06
  },
  body: (me): readonly Body[] => [{ shape: 'box', f: platform(me), half: [4.2, 0.3, 1.9], floor: 'wood' },
    { shape: 'box', f: turned([me.x, F + 0.6, LANE.z], 0), half: [2.4, 0.6, 1.4], floor: 'metal' }],
  draw(me, sink, s) { paint(sink, me, s) },
}
/** The platform's middle: x along the lane, z to the south, where they look. */
export const platform = (me: LiftState) => {
  const f = turned([me.x, F + 0.9, LANE.z], 0, 0, -me.sway)
  return { ...f, o: add(f.o, f.y, me.y) }
}

function paint(s: Sink, me: LiftState, _state: State): void {
  const cart = turned([me.x, F, LANE.z], 0)
  block(s, at(cart, [0, 0.62, 0]), [2.4, 0.36, 1.4], C.yellow, 0.1, 1)
  for (const x of [-1.6, 1.6]) for (const z of [-1.25, 1.25]) block(s, at(cart, [x, 0.34, z]), [0.42, 0.34, 0.2], C.ink, 0.12)
  const f = turned([me.x, F + 0.9, LANE.z], 0, 0, -me.sway)
  const n = Math.max(2, Math.ceil(me.y / 4.2)), h = me.y / n
  const long = 2.1, slope = Math.atan2(h, long * 2)
  for (let i = 0; i < n; i++) for (const z of [-1.1, 1.1]) for (const k of [-1, 1])
    block(s, at(f, [0, (i + 0.5) * h, z + k * 0.08], 0, 0, k * slope), [Math.hypot(h, long * 2) / 2, 0.13, 0.07], k > 0 ? C.yellow : C.ink, 0.03)
  const p = platform(me)
  block(s, p, [4.2, 0.3, 1.9], C.yellow, 0.1, 1)
  for (const x of [-4, -1.35, 1.35, 4]) block(s, at(p, [x, 0.75, 1.8]), [0.06, 0.55, 0.06], C.ink, 0.02)
  block(s, at(p, [0, 1.3, 1.8]), [4.1, 0.08, 0.08], C.ink, 0.03)
  for (const i of [0, 1, 2]) {
    const seat = at(p, [(i - 1) * 2.55, 0.3, 0])
    const turn = clamp(Math.atan2(me.look[0] - seat.o[0], me.look[2] - seat.o[2]), -1.2, 1.2)
    duck(s, at(seat, [0, 0, 0], turn), me.up[i], me.marks[i], i)
  }
}

export function setLift(site: Site): void {
  site.actor(lift)
  site.draw((s) => slab(s, LANE.x0 - 3, LANE.x1 + 3, F - 0.1, F + 0.02, LANE.z - 0.1, LANE.z + 0.1, C.yellow))
}
