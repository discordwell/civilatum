import { add, clamp, sub } from '../../deadwatch/ending/mesh'
import type { Shot, State, V3 } from '../types'

// What flies about, feathers, hay, is small and light and belongs into the picture, but not before anybody's eyes: over the hen's eye lay a feather as she looked down on him, and a blade of hay over his (two art directors, 2027-01-02). draw/alp/splash.ts does the same for water and dust.

/** In metres: nearer to the lens than that there is none of it, nor so near to the line from the lens to a face; and over so much more it is there again. */
const FREE = { lens: 3, face: 0.9, over: 0.7 } as const
/** How much of something light there is at a point of this picture, 0 to 1: as large it is drawn. His face is meant, sitting after a fall too, and that of whoever else the picture is about (Eye.also). */
export function before(shot: Shot, s: State): (p: V3) => number {
  const eye = shot.at, faces = [s.fall ? add(s.fall.him.at, [0, 0.3, 0]) : add(s.ride.at, [0, 2.9, 0]), ...(shot.also ? [shot.also] : [])].map((p) => { const to = sub(p, eye); return { to, long: to[0] ** 2 + to[1] ** 2 + to[2] ** 2 || 1 } })
  return (p) => {
    const d = sub(p, eye)
    let least = clamp((Math.hypot(...d) - FREE.lens) / FREE.over)
    for (const { to, long } of faces) { const u = clamp((d[0] * to[0] + d[1] * to[1] + d[2] * to[2]) / long); least = Math.min(least, clamp((Math.hypot(d[0] - to[0] * u, d[1] - to[1] * u, d[2] - to[2] * u) - FREE.face) / FREE.over)) }
    return least
  }
}
