import { WORLD, type Sink } from '../../deadwatch/ending/mesh'
import { squash } from '../hero/frame'
import type { Actor, State, V3, World } from '../types'

// While he is about to fall, and falls, one looks at him and at nothing else. Whatever small thing (a mug, a sign, a flower) stands between the eye and him then, or fills the picture right
// before the lens, makes itself small, all of it and in a few ticks, and is there again when it is over. Larger things the eye goes round by itself (ride/eye.ts). What stands on
// the map asks from draw/still.ts, who is an actor from land/stage.ts. Only the eye: to the rules nothing has moved.

/** How large at least and at the most, in metres, half; and in how many ticks it is gone, and back. */
export const BY = { least: 0.45, most: 3.4, goes: 8, back: 18 }
/** So near the lens it is in the way wherever it stands, if it is so large for its distance. */
const LENS = { near: 6, large: 0.2 }

/** While he is in danger where he is, and how high the ground is there; null, and nobody makes way. */
export interface Danger { at: V3; floor: number }
export function inDanger(s: State): Danger | null {
  const [x, y, z] = s.ride.at
  if (s.fall) return { at: s.fall.him.at, floor: Math.min(y, s.fall.from.at[1]) }
  return s.ride.kind === 'wheel' && s.ride.danger > 0.05 ? { at: [x, y + 2, z], floor: y } : null
}
/** What reaches no higher than this over the ground, its middle, is ground itself: a plank of the pier before the lens stays where it is. */
const LOW = 0.45

/** Is a ball of this size in the way? */
export function inTheWay(eye: V3, { at: him, floor }: Danger, x: number, y: number, z: number, r: number): boolean {
  if (r < BY.least || r > BY.most || y < floor + LOW) return false
  const dx = him[0] - eye[0], dy = him[1] - eye[1], dz = him[2] - eye[2], ax = x - eye[0], ay = y - eye[1], az = z - eye[2]
  const u = (ax * dx + ay * dy + az * dz) / (dx * dx + dy * dy + dz * dz || 1)
  // What he is at himself is not.
  if (u < 0 || u > 0.86) return false
  const far = ax * ax + ay * ay + az * az
  if (far < LENS.near * LENS.near && r * r > far * LENS.large * LENS.large) return true
  const bx = ax - dx * u, by = ay - dy * u, bz = az - dz * u, room = r * 0.8 + 0.75 * Math.max(0.35, u)
  return bx * bx + by * by + bz * bz < room * room
}
/** How much of it is still there, 0 to 1, `ticks` later. */
export const goesOn = (k: number, away: boolean, ticks: number): number => Math.min(1, Math.max(0, k + (away ? -ticks / BY.goes : ticks / BY.back)))
export const sizeOf = (k: number): number => k * k * (3 - 2 * k)

interface Box { low: V3; high: V3 }
interface Gone { k: number; away: boolean; tick: number }
const gone = new WeakMap<World, { tick: number; of: Map<string, Gone> }>()
/** For one picture: how much of an actor is to be seen in it, 1 all of him; `box` is what he took up when he was drawn last. Null while nobody has to make way, and nobody has. */
export function makesWay(w: World, s: State, eye: V3): ((a: Actor, box: Box | undefined) => number) | null {
  const him = inDanger(s)
  let all = gone.get(w)
  if (!all) gone.set(w, (all = { tick: s.tick, of: new Map() }))
  const { of } = all
  if (s.tick < all.tick) of.clear()
  all.tick = s.tick
  if (!him && !of.size) return null
  return (a, box) => {
    let it = of.get(a.id)
    if (him && box && !it?.away && a.yields && inBox(eye, him, box)) {
      if (it) it.away = true
      else of.set(a.id, (it = { k: 1, away: true, tick: s.tick }))
    }
    if (!it) return 1
    // Gone is gone, until he is out of it: nothing pops up again because the eye has moved.
    if (!him) it.away = false
    it.k = goesOn(it.k, it.away, Math.min(10, s.tick - it.tick))
    it.tick = s.tick
    if (it.k === 1 && !it.away) of.delete(a.id)
    return sizeOf(it.k)
  }
}
const inBox = (eye: V3, him: Danger, { low, high }: Box): boolean => inTheWay(eye, him, (low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2, Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2)
/** What was written since `from` becomes so much smaller, about the middle of its foot. */
export function shrinks(sink: Sink, from: number, k: number, { low, high }: Box): void {
  if (k < 0.02) sink.n = from
  else squash(sink, from, { ...WORLD, o: [(low[0] + high[0]) / 2, low[1], (low[2] + high[2]) / 2] }, [k, k, k])
}
