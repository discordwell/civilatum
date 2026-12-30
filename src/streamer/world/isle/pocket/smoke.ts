import { add, ball, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Shot, type Sink } from '../../types'

/** A cloud of smoke or dust, `r` large and `thick` from 0 to 1: it has no edge, the sun lies on it, and before him it is thin (draw/surface.ts). */
export function smoke(s: Sink, o: V3, r: number, c: RGB, thick: number, flat = 1): void {
  if (r < 0.03 || thick < 0.03) return
  const from = s.n
  ball(s, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [r, r * flat, r], c, STUFF.smoke, 10)
  for (let i = from; i < s.n; i += 10) for (let k = 3; k < 6; k++) s.data[i + k]! *= thick
}

/** A streak of the same along a line, its face to whoever looks: thickest in its middle and nothing at its edges. `wide` and `thick` at a part of its way, 0 to 1. */
export function wisp(s: Sink, line: readonly V3[], wide: (u: number) => number, thick: (u: number) => number, c: RGB, shot: Shot): void {
  const last = line.length - 1
  if (last < 1) return
  s.room(last * 12)
  const rib = (i: number) => {
    const p = line[i]!, [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(last, i + 1)]!]
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [shot.at[0] - p[0], shot.at[1] - p[1], shot.at[2] - p[2]]
    const l = Math.hypot(e[0]!, e[1]!, e[2]!) || 1, n: V3 = [e[0]! / l, e[1]! / l, e[2]! / l]
    const x = [d[1]! * n[2] - d[2]! * n[1], d[2]! * n[0] - d[0]! * n[2], d[0]! * n[1] - d[1]! * n[0]], m = wide(i / last) / (Math.hypot(x[0]!, x[1]!, x[2]!) || 1)
    return { p, n, side: [x[0]! * m, x[1]! * m, x[2]! * m] as V3, thick: thick(i / last) }
  }
  type Rib = ReturnType<typeof rib>
  const corner = ({ p, n, side, thick: t }: Rib, k: number): void => {
    const o = add(p, side, k), m = Math.max(0.004, k ? 0.004 : t)
    s.corner(o[0], o[1], o[2], n[0] * m, n[1] * m, n[2] * m, c, STUFF.smoke)
  }
  let was = rib(0)
  for (let i = 1; i <= last; i++) {
    const now = rib(i)
    for (const [u, v] of [[-1, 0], [0, 1]] as const) for (const [r, k] of [[was, u], [now, u], [now, v], [was, u], [now, v], [was, v]] as const) corner(r, k)
    was = now
  }
}
