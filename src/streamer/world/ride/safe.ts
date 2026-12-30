import { inside } from '../land/where'
import { heightAt } from '../solid'
import { SKY, fallIn } from '../isle/sky'
import type { State, World } from '../types'
import { beginFall } from './fall'
import { say } from './moments'
import { newWheel } from './state'

// Nothing ever strands him. Who falls off the world or through it comes down out of the sky; who is stuck for four seconds is
// lifted out and dropped where he last stood well.

/** So far below the lowest ground there is nothing any more. */
const BELOW = 25
const STUCK = 270

export function keepSafe(w: World, s: State): void {
  const r = s.ride
  const [x, y, z] = r.at
  // Over the edge of the world, past its layers, and down out of the sky again, half way to the middle and with his face to it.
  // Whoever has him in his hands has lost him there.
  const out = Math.max(Math.abs(x), Math.abs(z)) > w.map.half - 1
  if (out ? y < -45 : y < -BELOW && y < lowest(w) - BELOW) {
    if (r.kind !== 'wheel' || !w.actors.some((a) => a.id === SKY)) return putBack(w, s)
    if (out) r.yaw = Math.atan2(z, -x)
    return fallIn(s, x / 2, z / 2)
  }
  if (s.held) return
  if (s.tick % 20 === 0 && !s.fall && !s.rail && r.air === 0) {
    const calm = r.kind === 'wheel' ? !r.wet && !r.lip && !r.trouble && Math.abs(r.lean) < 0.3 && r.up[1] > 0.93 && r.stuck < 40
      : Math.abs(r.roll) < 0.3 && !r.bug.drips
    const g = calm ? w.solid.under(x, y + 0.5, z) : null
    // The last but one, three metres back: where he stands now may be the very corner that will hold him.
    if (g && Math.abs(g.y - y) < 0.3) {
      const [here, { next }] = [{ at: r.at, yaw: r.yaw }, s.safe]
      if (!next) s.safe = { ...s.safe, next: here }
      else if (Math.hypot(next.at[0] - x, next.at[2] - z) > 3) s.safe = { ...next, next: here }
    }
  }
  // In the sea with the land over his head: he has slipped through a crack.
  const cellar = r.kind === 'wheel' && r.wet > 0 && !s.fall && heightAt(w.land, x, z) > y + 3
  if (cellar || (r.kind === 'wheel' && r.stuck > STUCK) || [x, y, z].some(Number.isNaN)) putBack(w, s)
}

const depths = new WeakMap<World, number>()
function lowest(w: World): number {
  let y = depths.get(w)
  if (y !== undefined) return y
  y = 0
  for (const h of w.land.y) if (h < y) y = h
  for (const b of w.blocks) y = Math.min(y, b.low[1])
  depths.set(w, y)
  return y
}

/** He comes down there, and the cheese after him. */
export function putBack(w: World, s: State): void {
  // Twice in a row, and that spot is no good either: to the gate of the place he is in; and where there is none, to where everything begins.
  // Unless a game answers for it.
  if (!s.safe.sure && s.lost !== undefined && s.tick - s.lost < 900) s.safe = w.spots[`${s.place}.gate`] ?? w.map.start
  s.lost = s.tick
  const { at, yaw } = s.safe
  say(s, 'lost', 2, at)
  s.fall = null
  s.rail = null
  s.held = null
  const high = 7
  if (s.ride.kind === 'wheel') {
    s.ride = { ...newWheel({ at: [at[0], at[1] + high, at[2]], yaw }), radius: s.ride.radius }
    beginFall(w, s, 'squash')
    const f = s.fall as State['fall']
    f!.him.v = [0, -4, 0]
    f!.thing.at = [at[0] + Math.cos(yaw) * 1.6, at[1] + high + 5, at[2] - Math.sin(yaw) * 1.6]
    f!.thing.v = [0, -4, 0]
  } else Object.assign(s.ride, { at: [at[0], at[1] + 3, at[2]], yaw, v: 0, side: 0, vy: 0, pitch: 0, roll: 0, spin: [0, 0, 0], air: 1 })
}

/** The place whose land he is on; its name is said when he comes into it. */
export function stepPlace(w: World, s: State): void {
  // Out of the sky he has come to it when he lies on it; and on the arrow he only flies over it.
  if (s.tick % 6 || s.held === 'sky' || s.held === 'finale') return
  const [x, y, z] = s.ride.at
  const was = w.map.places.find((p) => p.id === s.place)
  if (was && inside(was, x, z, y, 4)) return
  const now = w.map.places.find((p) => p.rx > 0 && inside(p, x, z, y))
  if ((now?.id ?? null) === s.place) return
  s.place = now?.id ?? null
  if (now) say(s, 'place', 3, s.ride.at, 1, now.id)
}
