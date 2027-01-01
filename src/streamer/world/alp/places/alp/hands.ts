import { clamp, wrap } from '../../../ride/tuning'
import { bringAll, liftsOf, meOf } from '../../../isle/lift'
import { create, step } from '../../../ride'
import type { Input, State, V3, Wheel, World } from '../../../types'

// Three people who ride the ways of the alp, for way.check.ts and way.test.ts: one who holds W and does nothing else, one for whom it is the first time, and one who has done it often.

/** Seconds until he does something about what he sees, how far off he lets it get before he does, how long he holds a key at least, how far ahead he looks (in seconds), and whether he crouches before an edge and lets go on it. */
const HANDS = {
  idle: null,
  beginner: { late: 0.5, dead: 0.2, holds: 0.28, sees: 0.75, leaps: false },
  good: { late: 0.18, dead: 0.06, holds: 0.08, sees: 0.9, leaps: true },
} as const
export type Hand = keyof typeof HANDS
export const ALL: readonly Hand[] = ['idle', 'beginner', 'good']

export interface Ridden {
  /** Seconds it took, whether he got there, how often he fell, seconds he was farther beside the way than it is wide. */
  took: number; there: boolean; falls: number; off: number
  /** The slowest he was over a whole second (not while he lay there), and where; his fastest. */
  slowest: number; at: V3; fastest: number
  /** Every flight of a third of a second and more: how long. */
  flights: number[]
  /** Each fall: how far along, where, and what it was. */
  fell: { along: number; at: V3; kind: string }[]
  /** Seconds in which he had to be put back. */
  lost: number
}
/** From one end of a way to the other (`back`: the other way round), or once round. */
export function ride(w: World, id: string, hand: Hand, back = false, seed = 1, most = 420): Ridden {
  const way = w.ways[id]!, points = (back ? [...way.points].reverse() : [...way.points]).slice(0, way.loop ? -1 : undefined), n = points.length, h = HANDS[hand]
  const get = (i: number): V3 => points[way.loop ? ((i % n) + n) % n : clamp(i, 0, n - 1)]!
  const [a, b] = [get(0), get(2)], s = create(w, { seed, ride: 'wheel', at: { at: a, yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) } }) as State & { ride: Wheel }
  s.saves = hand === 'good' ? 99 : 0
  // He rides for the way: whoever would jump on and have himself brought home is there already. (The game takes the keys while one looks at that, and nobody does here.)
  bringAll(w, s, liftsOf(w).map((l) => l.id))
  const out: Ridden = { took: 0, there: false, falls: 0, off: 0, slowest: Infinity, at: a, fastest: 0, flights: [], fell: [], lost: 0 }
  const seen: { lean: number; dist: number }[] = []
  let [k, lean, till, slow, long, wasIn, fell, stood] = [0, 0, 0, 0, 0, 0, false, 0]
  for (let t = 0; t < most * 60; t++) {
    // Nobody gets on: with a hedgehog on his head W alone goes to where that lives, and only the rules of the game, which are not here, let him stand there and go on.
    if (t === 1) for (const { id } of liftsOf(w)) { const guest = meOf(s, id); if (guest) guest.does = 'there' }
    const r = s.ride, [x, , z] = r.at
    let [near, on] = [Infinity, k]
    for (let i = k - 3; i < k + 14; i++) { const p = get(i), d = Math.hypot(p[0] - x, p[2] - z); if (d < near) [near, on] = [d, i] }
    k = Math.max(k, on)
    out.took = t / 60
    if (k >= (way.loop ? n : n - 2)) { out.there = true; break }
    let keys: Input = { drive: 1, lean: 0 }
    if (h) {
      let left = 3 + Math.max(3, r.v) * h.sees, i = k
      while (left > 0 && (way.loop || i < n - 1)) { left -= Math.hypot(get(i + 1)[0] - get(i)[0], get(i + 1)[2] - get(i)[2]); i++ }
      const p = get(i), err = wrap(Math.atan2(z - p[2], p[0] - x) - r.yaw)
      seen.push({ lean: err > h.dead ? -1 : err < -h.dead ? 1 : 0, dist: near })
      const then = seen[Math.max(0, seen.length - 1 - Math.round(h.late * 60))]!
      if (s.tick >= till && then.lean !== lean) { lean = Math.abs(r.lean) > 0.62 ? 0 : then.lean; till = s.tick + Math.round(h.holds * 60) }
      // Before an edge he goes down on his wheel, and lets go where the ground does.
      const down = (d: number): number => { let l = d, j = k; while (l > 0) { l -= Math.hypot(get(j + 1)[0] - get(j)[0], get(j + 1)[2] - get(j)[2]) || 1; j++ } return (get(j + 1)[1] - get(j)[1]) / (Math.hypot(get(j + 1)[0] - get(j)[0], get(j + 1)[2] - get(j)[2]) || 1) }
      const edge = h.leaps && r.v > 6 && down(r.v * 0.35) < -0.2 && down(0) > -0.12
      keys = { drive: 1, lean, jump: edge }
    }
    step(w, s, keys)
    if (s.fall && !fell) { out.falls++; out.fell.push({ along: k, at: r.at, kind: s.fall.kind }) }
    fell = !!s.fall
    stood = fell ? 90 : Math.max(0, stood - 1)
    if (near > 8 && !fell) out.off += 1 / 60
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'lost')) out.lost++
    if (!fell && !stood && t > 150) {
      slow += r.v
      if (++wasIn === 60) { if (slow / 60 < out.slowest) [out.slowest, out.at] = [slow / 60, r.at]; [slow, wasIn] = [0, 0] }
    } else [slow, wasIn] = [0, 0]
    out.fastest = Math.max(out.fastest, r.v)
    if (r.air) long++
    else { if (long >= 20) out.flights.push(long / 60); long = 0 }
  }
  return out
}
