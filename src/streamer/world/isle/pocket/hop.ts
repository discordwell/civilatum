import { loosen } from '../../ride/loose'
import type { State, V3, World } from '../../types'

// What lies about loose, and is made to move by something other than a push.

/** What is loose within `far` metres of a point and lies still: where, how far off, and its number in the map. */
function around(w: World, s: State, at: V3, far: number, does: (i: number, p: V3, d: number) => void): void {
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  w.loose.forEach((k, i) => {
    const l = moved.get(i), p = l?.at ?? k.at
    if (Math.abs(p[0] - at[0]) > far || Math.abs(p[2] - at[2]) > far) return
    const d = Math.hypot(p[0] - at[0], p[2] - at[2])
    if (d < far && !l?.held && Math.abs(p[1] - at[1]) < 4 && (!l || l.quiet >= 16)) does(i, p, d)
  })
}

/** The ground shakes: everything loose round there jumps, `up` metres a second. */
export function hop(w: World, s: State, at: V3, far: number, up: number): void {
  around(w, s, at, far, (i, p, d) => {
    const q = s.loose.find((l) => l.i === i)?.q ?? w.loose[i]!.q
    if (d > 1.2) loosen(w, s, i, { at: p, q, v: [0, up * (1 - d / (far * 1.3)), 0], w: [((i % 3) - 1) * 1.2, 0, ((i % 2) - 0.5) * 2] })
  })
}
/** Blown away: whatever lies before him, no further aside than half as far as it is ahead. */
export function blow(w: World, s: State, at: V3, way: V3, far: number, hard: number): void {
  around(w, s, [at[0] + (way[0] * far) / 2, at[1], at[2] + (way[2] * far) / 2], far * 0.7, (i, p) => {
    const [x, z] = [p[0] - at[0], p[2] - at[2]]
    const ahead = x * way[0] + z * way[2], aside = x * way[2] - z * way[0]
    if (ahead < 0.5 || ahead > far || Math.abs(aside) > 1.6 + ahead * 0.5) return
    const k = hard * (1 - (0.6 * ahead) / far)
    const q = s.loose.find((l) => l.i === i)?.q ?? w.loose[i]!.q
    loosen(w, s, i, { at: p, q, v: [way[0] * k + (x / (ahead + 1)) * k * 0.2, k * 0.55, way[2] * k + (z / (ahead + 1)) * k * 0.2], w: [way[2] * 6, (i % 5) - 2, -way[0] * 6] })
  })
}
