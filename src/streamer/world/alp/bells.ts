import { add, hex, sub, tube, turned, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { say } from '../ride/moments'
import type { Site, State } from '../types'
import { ALP } from './stuff'

// The twelve brass bells of the alp, and the great one on the needle. Each hangs on top of something that takes balance to get up; whoever comes by near enough rings it. Every bell is a note of one chord.
//
//   bell(site, { id: 'garden', at: [150, 44, 96], note: 4 })      its crown, where it hangs from
//
// This is only what the places need to hang theirs: how it looks, swings, sounds, and what comes of it is made in the job `bells` (.drafts/streamer/units/finished/bells.md). The names and what one says here stay.

export interface Bell {
  /** One for each: hut, yard, garden, hens, edge, fall, mill, tree, hives, wood, greg, cairn; and `great`. */
  id: string
  /** Where it hangs from. */
  at: V3
  /** Which note of the chord, 0 the deepest to 11. */
  note: number
  /** How high it is, in metres (default 2.2, as a cow's). */
  size?: number
  /** It hangs on somebody who moves: where it is now, and which way he looks. */
  on?(s: State): { at: V3; yaw: number } | null
  /** One rings it from somewhere else: the strap on an ox's neck, when the bell is under his throat. By folk/greg.ts */
  by?(s: State): V3
}
/** `rang`: the tick at which it rang last, 0 never; how it swings, in radians, and how fast. */
export interface BellMe { rang: number; swing: number; v: number }
/** So near he rings it. */
const REACH = 2.6
const BRASS = hex(0xc79a3c), IRON = hex(0x3a3430)
export const BELLS = 'bell.'

/** From the crown down: how far, and how wide it is there, of a bell of 2.2 m. */
const SHAPE = [[0.2, 0.08], [0.26, 0.46], [0.5, 0.7], [1.3, 0.84], [1.95, 1.1], [2.2, 1.2]] as const
function draw(sink: Sink, at: V3, size: number, swing: number): void {
  const f = turned(at, 0, 0, swing), k = size / 2.2, ring = (y: number, r: number): Ring => ({ o: add(at, f.y, -y * k), x: f.x, z: f.z, rx: r * k, rz: r * k })
  tube(sink, SHAPE.map(([y, r]) => ring(y, r)), { c: BRASS, stuff: ALP.brass, segs: 20 })
  tube(sink, [ring(1.2, 0.07), ring(2.15, 0.08), ring(2.25, 0.2), ring(2.5, 0.2)], { c: IRON, stuff: ALP.iron, segs: 8 })
}
export function bell(site: Site, { id, at, note, size = 2.2, on, by }: Bell): void {
  const now = (s: State): V3 => on?.(s)?.at ?? at
  site.actor<BellMe>({
    id: BELLS + id, at, wakes: 260, seen: 420,
    begin: () => ({ rang: 0, swing: 0, v: 0 }),
    step(me, s) {
      const o = now(s), from = by?.(s), far = from ? Math.hypot(...sub(s.ride.at, from)) : Math.hypot(...sub(add(s.ride.at, [0, 1, 0], 2), add(o, [0, 1, 0], -size * 0.6)))
      if (far < REACH + (from ? 0 : size * 0.4) && (!from || Math.abs(s.ride.v) > 1) && !s.fall && (!me.rang || s.tick - me.rang > 90)) {
        me.rang = s.tick
        me.v += 5
        say(s, 'bell', 3, o, note, id)
      }
      // As a clock's weight: three quarters of a second there and back.
      me.v += (-70 * me.swing - 0.9 * me.v) / 60
      me.swing += me.v / 60
    },
    draw: (me, sink, s) => draw(sink, now(s), size, me.swing),
  })
}
