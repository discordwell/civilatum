import { add, cross, hex, mul, sub, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { STUFF, type RGB, type Shot, type State, type V3 } from '../../types'
import { BOXES, type Box } from './plan'

// Green wire. Nothing of it can be seen, but where the cheese has just touched it, and where a squeak runs over it.

export interface Touch { at: V3; tick: number; far: number }
/** Seconds a touch and a squeak stay to be seen, how far a rolling wheel lights, and how fast a squeak runs. */
const FADES = 2.5, SHOWS = 3, NEAR = 3.4, RUNS = 40, REACH = 44

interface Piece { a: V3; b: V3; m: V3; edge: boolean }
/** Every metre of every line: the edges of a box, and on its top a line at each metre. */
const PIECES: readonly Piece[] = BOXES.flatMap(({ at, half: [w, h, d] }) => {
  const out: Piece[] = []
  const line = (a: V3, b: V3, edge: boolean): void => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])))
    for (let i = 0; i < n; i++) {
      const p = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
      out.push({ a: p(i / n), b: p((i + 1) / n), m: p((i + 0.5) / n), edge })
    }
  }
  const c = (x: number, y: number, z: number): V3 => [at[0] + x * w, at[1] + y * h, at[2] + z * d]
  for (const y of [-1, 1]) for (const k of [-1, 1]) {
    line(c(-1, y, k), c(1, y, k), true)
    line(c(k, y, -1), c(k, y, 1), true)
  }
  for (const x of [-1, 1]) for (const z of [-1, 1]) line(c(x, -1, z), c(x, 1, z), true)
  const flat = h < 1
  if (flat) {
    for (let x = Math.ceil(at[0] - w + 0.01); x < at[0] + w - 0.01; x++) line([x, at[1] + h, at[2] - d], [x, at[1] + h, at[2] + d], false)
    for (let z = Math.ceil(at[2] - d + 0.01); z < at[2] + d - 0.01; z++) line([at[0] - w, at[1] + h, z], [at[0] + w, at[1] + h, z], false)
  } else for (const k of [-1, 1]) {
    // What stands there has a cross on each side, as such boxes do.
    line(c(-1, -1, k), c(1, 1, k), false)
    line(c(k, -1, -1), c(k, 1, 1), false)
  }
  return out
})
const green: RGB = hex(0x39ff88)

/** `gone`: the box that is not there any more. */
export function wires(s: Sink, st: State, touches: readonly Touch[], squeak: { at: V3; tick: number } | null, shot: Shot, gone: (b: Box) => boolean): void {
  const lost = BOXES.filter(gone)
  const live = touches.filter((t) => st.tick - t.tick < FADES * 60)
  const wave = squeak ? (st.tick - squeak.tick) / 60 : 99
  const on = wave < REACH / RUNS + SHOWS
  /** How brightly a point shines, 0 to 1. */
  const shine = (m: V3): number => {
    let k = 0
    for (const t of live) {
      const d = Math.abs(m[0] - t.at[0]) + Math.abs(m[2] - t.at[2])
      if (d > t.far * 1.42) continue
      const far = Math.hypot(m[0] - t.at[0], m[1] - t.at[1], m[2] - t.at[2])
      if (far < t.far) k = Math.max(k, Math.min(1, (1 - far / t.far) * 1.7) * (1 - (st.tick - t.tick) / 60 / FADES))
    }
    if (!on) return k
    const far = Math.hypot(m[0] - squeak!.at[0], m[1] - squeak!.at[1], m[2] - squeak!.at[2])
    const since = wave - far / RUNS
    if (far < REACH && since > 0) k = Math.max(k, since < 0.14 ? 1.5 : Math.min(1, (SHOWS - since) / 1.2) * 0.62)
    return k
  }
  for (const p of PIECES) {
    const k = shine(p.m)
    if (k < 0.03) continue
    if (lost.some((b) => Math.abs(p.m[0] - b.at[0]) <= b.half[0] && Math.abs(p.m[2] - b.at[2]) <= b.half[2] && Math.abs(p.m[1] - b.at[1]) <= b.half[1] + 0.01)) continue
    const far = Math.hypot(p.m[0] - shot.at[0], p.m[1] - shot.at[1], p.m[2] - shot.at[2])
    const way = sub(p.b, p.a)
    const wide = mul(unit(cross(way, sub(shot.at, p.m))), (p.edge ? 0.035 : 0.018) + far * (p.edge ? 0.0011 : 0.0006))
    const c: RGB = [Math.min(1, green[0] * k + Math.max(0, k - 1)), Math.min(1, green[1] * k), Math.min(1, green[2] * k + Math.max(0, k - 1))]
    s.quad(add(p.a, wide, -1), add(p.b, wide, -1), add(p.b, wide), add(p.a, wide), unit(sub(shot.at, p.m)), c, STUFF.glow)
  }
  // The names somebody gave them, over each box, only while a squeak shows it; or a lamp.
  if (!on && st.top?.id !== 'lamp') return
  for (const b of BOXES) {
    if (!b.name || lost.includes(b)) continue
    const top: V3 = [b.at[0], b.at[1] + b.half[1] + 0.9, b.at[2]]
    const k = shine([top[0], b.at[1], top[2]])
    if (k < 0.1) continue
    const z = unit([shot.at[0] - top[0], 0, shot.at[2] - top[2]])
    const x = unit(cross([0, 1, 0], z))
    write(s, { o: top, x, y: [0, 1, 0], z }, b.name, { high: 0.62, colour: mul(green, Math.min(1, k * 1.4)), stuff: STUFF.glow, fat: 0.5 })
  }
}
