import { add, cross, Sink, stamp, unit, type V3 } from '../../deadwatch/ending/mesh'
import { say } from '../ride/moments'
import type { Site, State } from '../types'
import { flameAt } from './hours'
import { told } from './now'
import { lantern } from './places/yard/cheeses'

// A stable lantern on a hook: what lights a place under a roof, where no sun gets to. Somebody lights it when it gets dark, or it burns day and night where somebody needs to be warm; nobody has ever seen who. It sways, and his helmet knocks it.

const parts: Sink[] = []
/** 0: out, 1: lit. */
const made = (lit: 0 | 1): Sink => { let s = parts[lit]; if (!s) { s = parts[lit] = new Sink(); lantern(s, !!lit) } return s }
export interface Hung {
  id: string
  /** Where its ring hangs; it is 3.9 long. */
  at: V3
  /** The middle of its light on the floor, and how wide that is. */
  pool: V3; r: number
  /** How bright it burns, 0 to 1; it goes there by and by. Left out: from dusk on. */
  burns?(s: State): number
  /** How strong the pool of it is by day and in the red of the evening, 1 as the yard's two. At night it is the flame itself that lights what is round it. */
  strong?: number
  /** How far its wick is turned up at night, 1 as all the others; less for a night light over somebody who sleeps. */
  wick?: number
  seen?: number
}
interface Sways { much: number; tick: number; /** How far it hangs over, to two sides, and how fast that changes. */ over: [number, number]; v: [number, number]; knocked: number }
/** So far under the hook its flame is. */
const FLAME = 2.5
const flickers = (tick: number, at: V3, much: number): number => 1 - much + much * Math.sin(tick / 7 + at[0]) * Math.sin(tick / 3.1 + at[2])
const atDusk = (s: State): number => ((s.night ?? 0) > 0.08 ? 1 : 0)
export function hung(site: Site, { id, at, pool, r, burns = atDusk, strong = 1, wick = 1, seen = 330 }: Hung): void {
  site.actor<Sways>({
    id, at, wakes: Math.min(190, seen), seen,
    begin: () => ({ much: 0, tick: 0, over: [0, 0], v: [0, 0], knocked: -999 }),
    step(me, s) {
      const to = burns(s), ride = s.ride, v = ride.kind === 'wheel' ? ride.v : 0
      // It burns already where he sets out beside one.
      me.much = me.tick ? me.much + Math.min(0.012, Math.max(-0.03, to - me.much)) : to
      me.tick = s.tick
      if (Math.hypot(ride.at[0] - at[0], ride.at[1] + 6.6 - at[1], ride.at[2] - at[2]) < 2.1 && s.tick - me.knocked > 50 && !s.fall) {
        me.knocked = s.tick
        me.v[0] += Math.cos(ride.yaw) * v * 0.32
        me.v[1] -= Math.sin(ride.yaw) * v * 0.32
        say(s, 'lid', 2, at, 0.5)
      }
      for (const k of [0, 1] as const) {
        me.v[k] += (-9 * me.over[k] - 0.55 * me.v[k] + 0.1 * Math.sin(s.tick / 71 + k)) / 60
        me.over[k] += me.v[k] / 60
      }
    },
    // The lens goes round it: falling past the hives he had been behind this one for a second.
    hides: () => [{ shape: 'box', f: { o: add(at, [0, -2, 0]), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, half: [0.85, 1.9, 0.85], floor: 'metal' }],
    draw(me, sink) {
      // Its foot goes the way it was knocked: along x and along z.
      const y = unit([-me.over[0], 1, -me.over[1]]), x = unit(cross(y, [0.4, 0, 0.92]))
      stamp(sink, made(me.much > 0.05 ? 1 : 0), { o: at, x, y, z: cross(x, y) })
    },
    lights(me, s) {
      const as = 1 - flameAt(told(s).hour ?? 0)
      if (me.much < 0.05 || !as) return []
      // It is a flame, and never quite still.
      const k = as * me.much * strong * flickers(me.tick, at, 0.08)
      return [{ at: pool, r, high: at[1] - pool[1] - 1.9, hue: [1.1 * k, 0.58 * k, 0.2 * k], air: 0.05 * as * me.much }]
    },
    lamps(me, s) {
      const as = flameAt(told(s).hour ?? 0)
      // It swings with what it burns in.
      return me.much < 0.05 || !as ? [] : [{ at: [at[0] + FLAME * me.over[0], at[1] - FLAME, at[2] + FLAME * me.over[1]], much: 7 * wick * as * me.much * flickers(me.tick, at, 0.05), tin: { turn: Math.PI / 4, over: 0.55, under: 0.95 } }]
    },
  })
}
