import type { Actor, State, World } from '../../types'
import { say } from '../../ride/moments'
import { yardAt, PLANT, YARD } from './stands'
import { FLOWERS } from './sown'

// Dandelion clocks: whoever rolls through one has a hundred parachutes round his ears, and they go up into the light and drift away on the wind. Where the clocks stand is worked out from the land (stands.ts); which of them have burst, and when, is remembered here. The
// painter does the rest from that alone (draw/alp/fluff.ts), so a film tells it again.

const CLOCK = FLOWERS.indexOf('clock')
/** Metres from the middle of his wheel at which he touches one. */
const TOUCHES = 1.5
/** Ticks until a new one stands there: he has to have been somewhere else. */
export const AGAIN = 60 * 150
/** At most so many are remembered. */
const MOST = 40
/** A clock that has burst: where it stood, which way he went (metres a second) and when. */
export interface Burst { x: number; z: number; v: readonly [x: number, z: number]; tick: number }
export interface Meadow {
  bursts: Burst[]
  /** Where a bell has rung, and when: a ring runs through the grass from there (draw/alp/glsl.ts, `rung_`). */
  rung: { at: readonly [x: number, y: number, z: number]; tick: number }[]
}
export const meadowOf = (s: State): Meadow | undefined => s.cast.meadow as Meadow | undefined
/** For whoever rings a bell: the grass hears it. */
export function ringThrough(s: State, at: readonly [x: number, y: number, z: number]): void {
  const me = meadowOf(s)
  if (!me) return
  me.rung.push({ at, tick: s.tick })
  if (me.rung.length > 4) me.rung.shift()
}

/** What of the meadow remembers something. */
export const meadow: Actor<Meadow> = {
  id: 'meadow', at: [0, 0, 0], wakes: 2000,
  begin: () => ({ bursts: [], rung: [] }),
  step(me, s, w) {
    const { ride, fall } = s, [x, , z] = fall ? fall.him.at : ride.at
    if (me.rung.length && s.tick - me.rung[0]!.tick > 60 * 14) me.rung.shift()
    if (ride.air > 4 || (s.tick & 1)) return
    for (const [cx, cz] of clocksNear(w, x, z, TOUCHES)) {
      if (me.bursts.some((b) => b.x === cx && b.z === cz && s.tick - b.tick < AGAIN)) continue
      me.bursts = me.bursts.filter((b) => (b.x !== cx || b.z !== cz) && s.tick - b.tick < AGAIN).slice(1 - MOST)
      me.bursts.push({ x: cx, z: cz, v: fall ? [0, 0] : [Math.cos(ride.yaw) * ride.v, -Math.sin(ride.yaw) * ride.v], tick: s.tick })
      say(s, 'puffs', 2, [cx, w.solid.under(cx, 300, cz)?.y ?? 0, cz], Math.min(1, Math.abs(ride.v) / 9))
    }
  },
  draw() {},
}

/** The clocks within so many metres of a point. */
export function* clocksNear(w: World, x: number, z: number, r: number): Generator<readonly [x: number, z: number]> {
  for (let j = Math.floor((z - r) / YARD); j <= Math.floor((z + r) / YARD); j++) for (let i = Math.floor((x - r) / YARD); i <= Math.floor((x + r) / YARD); i++) {
    const list = yardAt(w, i, j)[CLOCK]!
    for (let q = 0; q < list.length; q += PLANT) if (Math.hypot(list[q]! - x, list[q + 1]! - z) < r) yield [list[q]!, list[q + 1]!]
  }
}
