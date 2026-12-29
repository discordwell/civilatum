import { box, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import type { Actor, Site, State, V3 } from '../../types'

// The mouse pad before the screen. Jump on its button and it goes up, and the picture scrolls.

const MIDDLE: V3 = [0, 7, -78.9], HALF: V3 = [12, 0.25, 8.6]
/** A click takes it up so far, in so many ticks; it knows three of them. */
const STEP = 8.27, TICKS = 116, CLICKS = 3
/** Its button that says up: from the pad's middle, and half its side. */
const UP = { x: 6, z: 4, r: 1.6 }

export interface Pad { up: number; from: number; since: number }
/** How high it is, and how fast it goes up. */
export function padAt(me: Pad, tick: number): { y: number; v: number } {
  const u = Math.min(1, Math.max(0, (tick - me.since) / TICKS))
  const d = me.up * STEP - me.from
  return { y: me.from + d * u * u * (3 - 2 * u), v: (d * 6 * u * (1 - u) * 60) / TICKS }
}

export const pad: Actor<Pad & { tick: number }> = {
  id: 'heap.pad', at: MIDDLE, wakes: 90, seen: 260,
  begin: () => ({ up: 0, from: 0, since: -TICKS, tick: 0 }),
  step(me, s: State) {
    me.tick = s.tick
    const { at } = s.ride
    const { y, v } = padAt(me, s.tick)
    const here = Math.abs(at[0] - MIDDLE[0]) < HALF[0] && Math.abs(at[2] - MIDDLE[2]) < HALF[2]
    const down = s.moments.some((m) => m.kind === 'land' && m.tick === s.tick)
    if (down && !v && Math.abs(at[0] - UP.x) < UP.r + 0.5 && Math.abs(at[2] - MIDDLE[2] - UP.z) < UP.r + 0.5 && me.up < CLICKS) Object.assign(me, { up: me.up + 1, from: y, since: s.tick })
    // Nobody on it, and nobody up there: down it comes.
    if (!here && me.up && !v && Math.hypot(at[0], at[2] + 78.9) > 45) Object.assign(me, { up: 0, from: y, since: s.tick })
  },
  body(me) {
    const { y, v } = padAt(me, me.tick)
    return [{ shape: 'box', f: turned([MIDDLE[0], MIDDLE[1] + y, MIDDLE[2]], 0), half: HALF, floor: 'cloth', v: [0, v, 0] }]
  },
  draw(me, sink: Sink) {
    const { y } = padAt(me, me.tick)
    const o: V3 = [MIDDLE[0], MIDDLE[1] + y, MIDDLE[2]]
    box(sink, turned(o, 0), HALF, hex(0x2374de))
    box(sink, turned([UP.x, o[1] + 0.27, o[2] + UP.z], 0), [UP.r, 0.03, UP.r], hex(0xfff5d7))
  },
}

export function pads(site: Site): void {
  site.actor(pad)
}
