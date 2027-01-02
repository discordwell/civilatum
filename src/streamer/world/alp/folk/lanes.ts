import { add, clamp, dot, type V3 } from '../../../deadwatch/ending/mesh'
import { at } from '../../cast/paint'
import type { State, World } from '../../types'
import { tallAt } from '../flora/grows'
import { SIZE, standing } from './jackdaw'
import { grassy, hidden } from './perches'
import { EDGE, inside, reach, RIM, type Box, type Lens } from './picture'

// Where the jackdaw flies as long as there is nothing to sit on (staged.ts). She has a lane in the picture: to his left, over his head or to his right, so high, and so far off; and in that lane she is wherever the way goes on in the world. He turns, and the lens turns after him, and she does not go along with either. Held to a place
// in the picture alone she was always a little beside the way, and whoever rode at her rode in a circle.

/** To his left (-1), over his head (0), to his right (1); how high; and how many metres before the lens. */
export interface Lane { k: number; y: number; far: number }

/** So wide she is in the picture, as a part of it, a sixth; upright the picture is so narrow that it has to be more. So many metres beyond him at least, and as a rule at most, upright too; and never farther before the lens than that, or one does not read her. */
const WIDE = { lies: 0.165, stands: 0.34 } as const, BEYOND = { least: 8, lies: 14, stands: 30 } as const, FAR = { beside: 32, over: 48 } as const
/** How high she is beside him, and where she is best: as high as his helmet, or a little higher; and how many lanes she tries. */
const BESIDE = [0.24, 0.5] as const, BEST = 0.5, TRIES = 14
/** What it costs to be so far round from the way, in radians; so far from her best height; over his head; farther off, and nearer; in another lane than now; and to go up or down. */
const DEAR = { round: 0.2, exactly: 0.11, high: 0.3, over: 0.4, far: 0.9, near: 0.3, other: 0.5, moves: 0.8 } as const
/** No farther round from the way than that, or she shows him a wrong one; and than that up on planks and ridges, where whoever steers at her beside the way steers over the edge. */
const WRONG = 0.6, NARROW = 0.17

const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** So many metres before the lens she is as wide as she should be. */
function farOf(l: Lens, his: number): number {
  const lies = l.wide > l.tall
  return clamp((8 * SIZE) / (2 * l.wide * (lies ? WIDE.lies : WIDE.stands)), his + BEYOND.least, his + (lies ? BEYOND.lies : BEYOND.stands))
}
/** From where to where across the picture she may be in a lane, as far as she reaches round her middle; null: there is no room. */
export function across(k: number, y: number, b: Box, h: readonly Box[]): readonly [from: number, to: number] | null {
  const mid = (h[0]!.left + h[0]!.right) / 2, by = k ? h.filter((o) => y - b.low < o.top && y + b.top > o.low) : []
  const from = k > 0 ? Math.max(mid, ...by.map((o) => o.right + b.left)) : EDGE - 1 + b.left, to = k < 0 ? Math.min(mid, ...by.map((o) => o.left - b.right)) : 1 - EDGE - b.right
  return from < to ? [from, to] : null
}
/** Where across the picture somebody is, so many metres before the lens, who is in that direction from him. */
export function towards(l: Lens, him: V3, way: number, far: number): number {
  const d: V3 = [Math.cos(way), 0, -Math.sin(way)], goes = dot(d, l.ahead), [x, , his] = l.see(him)
  if (goes < 0.12) return 9 * Math.sign(dot(d, l.right))
  return (x * l.wide * his + ((far - his) / goes) * dot(d, l.right)) / (l.wide * far)
}
/** The lane in which she is nearest to the way, of those that are free where she would be in it; null: none is. `h`: where he is, with room to fly beside him, and `near`, over his head, where she sails. `was`: the one in which she is. */
export function laneOf(l: Lens, s: State, w: World, way: number, exactly: boolean, h: readonly Box[], near: readonly Box[], was: Lane | null): Lane | null {
  const him = add(s.ride.at, [0, 1, 0], 2), far = farOf(l, l.see(him)[2]), head = h[0]!, { top } = near[0]!, all: { lane: Lane; x: number; dear: number }[] = [], aside = turn(way - s.ride.yaw)
  for (const k of [-1, 0, 1]) for (const [f0, dear] of [[far, 0], [far * 1.3, DEAR.far], ...(Math.abs(aside) > 0.5 ? [[far * 0.8, DEAR.near] as const] : [])] as const) {
    const side = k || (towards(l, him, way, f0) < 0 ? -1 : 1), turned = at(standing([0, 0, 0], l.yaw - 0.92 * side), [0, 0, 0], 0, -0.25 * side, 0), large = (f: number): Box => l.round(l.put([side * 0.4, 0.4], f), reach(k ? 0.35 : 0.15, 0), turned)
    // Between him and the edge there is so much room, and over his head: where it is not enough she is farther off.
    let b = large(f0)
    const room0 = k ? (k < 0 ? head.left - (EDGE - 1) : 1 - EDGE - head.right) : 1 - RIM - top, f = f0 * Math.max(1, ((k ? b.left + b.right : b.low + b.top) + 0.07) / Math.max(0.05, room0))
    if (f > (k ? FAR.beside : FAR.over)) continue
    if (f > f0) b = large(f)
    for (const low of k ? BESIDE : [top + b.low + 0.03]) {
      let y: number = low, x = 0, room: ReturnType<typeof across> = null
      // Where the ground goes up before him she is so much higher.
      for (let i = 0; i < 3; i++) {
        room = across(k, y, b, h)
        if (!room) break
        x = clamp(towards(l, him, way, f), room[0], room[1])
        const lacks = lowest(w, l.put([x, y], f))
        if (lacks < 0.05) break
        y += (lacks + 0.1) / (f * l.tall)
      }
      if (!room || !inside(0, y, { ...b, left: 0, right: 0 }, k ? EDGE : RIM)) continue
      const q = l.put([x, y], f), off = turn(Math.atan2(him[2] - q[2], q[0] - him[0]) - way), edge = aside > 0 ? x <= EDGE - 1 + b.left + 0.01 : x >= 1 - EDGE - b.right - 0.01
      // Where the way is beyond the edge of the picture she is at that edge.
      if (Math.abs(off) > (exactly ? NARROW : WRONG) && (exactly || !edge)) continue
      all.push({ lane: { k, y, far: f }, x, dear: (off / (exactly ? DEAR.exactly : DEAR.round)) ** 2 + (k ? ((y - BEST) / DEAR.high) ** 2 : DEAR.over) + dear + (f / f0 - 1) * DEAR.far * 2 + (was ? (was.k === k ? 0 : DEAR.other) + Math.abs(y - was.y) * DEAR.moves : 0) })
    }
  }
  let half: Lane | null = null
  for (const { lane, x } of all.sort((a, b) => a.dear - b.dear).slice(0, TRIES)) {
    const is = free(w, l, l.put([x, lane.y], lane.far))
    if (is === 'free') return lane
    if (is === 'half') half ??= lane
  }
  return half
}
/** So many metres she is too low there: over whatever is under her she has room, over the grass too. */
function lowest(w: World, q: V3): number {
  const g = w.solid.under(q[0], q[1] + 9, q[2])?.y ?? -1e3
  return 2.4 + tallAt(w, q[0], q[2]) * 1.15 - (q[1] - g)
}
/** Nothing stands between the lens and her, she is in nothing, and under her there is room. `half`: one sees her, but not all of her wings. */
function free(w: World, l: Lens, q: V3): 'free' | 'half' | null {
  const eye = l.shot.at, under = w.solid.under(q[0], q[1] + 1, q[2])?.y ?? -1e3
  if (q[1] - under < 2.3 + tallAt(w, q[0], q[2]) * 1.15 || w.solid.touch(q, 1.9).length || w.solid.ray(eye, q) || hidden(w, l, q) || grassy(w, eye, q)) return null
  return [-3.2, 3.2].some((k) => w.solid.ray(eye, add(q, l.right, k))) ? 'half' : 'free'
}
