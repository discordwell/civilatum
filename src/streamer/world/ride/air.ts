import type { State, V3, World } from '../types'

/** The wind at a point, in metres a second. */
export function windAt(w: World, s: State, p: V3): V3 {
  let [x, y, z] = [0, 0, 0]
  for (const a of w.airs) {
    if (Math.abs(p[0] - a.at[0]) > a.half[0] || Math.abs(p[1] - a.at[1]) > a.half[1] || Math.abs(p[2] - a.at[2]) > a.half[2]) continue
    const b = a.blow(s.tick / 60, s.seed, p)
    x += b[0]
    y += b[1]
    z += b[2]
  }
  return [x, y, z]
}
