import type { Input, State, Way, World } from '../types'

/** Rolls along a way: looks a few metres on and leans towards it. `k` is how far along it he has come, and he hands it on. */
export function follow(s: State, way: Way, k: number): { input: Input; k: number } {
  const p = way.points
  const { at, yaw, v } = s.ride
  const ahead = 5 + Math.max(0, v) * 0.35
  let on = k
  for (let n = 0; n < p.length && Math.hypot(p[on][0] - at[0], p[on][2] - at[2]) < ahead; n++) {
    if (on === p.length - 1 && !way.loop) break
    on = (on + 1) % p.length
  }
  const turn = Math.atan2(at[2] - p[on][2], p[on][0] - at[0]) - yaw
  const off = Math.atan2(Math.sin(turn), Math.cos(turn))
  return { input: { drive: Math.abs(off) > 0.9 && v > 5 ? 0 : 1, lean: off > 0.1 ? -1 : off < -0.1 ? 1 : 0 }, k: on }
}

/** The point of a way next to him. */
export const nearestOn = (s: State, way: Way): number => {
  const { at } = s.ride
  let [best, k] = [Infinity, 0]
  for (const [i, p] of way.points.entries()) {
    const d = Math.hypot(p[0] - at[0], p[1] - at[1], p[2] - at[2])
    if (d < best) [best, k] = [d, i]
  }
  return k
}

/** Without being told he follows the way next to him, and at its end the next one he has not come from. */
export function pilot(): (w: World, s: State) => Input {
  let [id, k, last] = ['', 0, '']
  return (w, s) => {
    const way = w.ways[id]
    const done = way && !way.loop && k >= way.points.length - 1 && Math.hypot(way.points[k][0] - s.ride.at[0], way.points[k][2] - s.ride.at[2]) < 7
    if (!way || done) {
      let best = Infinity
      const was = id
      for (const x of Object.values(w.ways)) {
        const i = nearestOn(s, x)
        const p = x.points[i]
        // Rather one that has most of itself still before it.
        const d = Math.hypot(p[0] - s.ride.at[0], p[1] - s.ride.at[1], p[2] - s.ride.at[2]) + (x.loop ? 0 : (i / x.points.length) * 30) + (x.id === was || x.id === last ? 60 : 0)
        if (d < best) [best, id, k] = [d, x.id, i]
      }
      last = was
    }
    const r = follow(s, w.ways[id], k)
    k = r.k
    return r.input
  }
}
