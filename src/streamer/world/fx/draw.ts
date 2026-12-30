import { cross, dirIn, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF, type State, type Style, type World } from '../types'
import { gives } from './gives'
import { stepFx, type Piece } from './memory'

// The solid pieces, as small as they are: a few triangles each, through the sink like everything else that moves. The soft ones are painted
// by draw/puffs.ts.

/** A crumb: four faces, no two the same. */
const LUMP: readonly V3[] = [[0.9, -0.35, 0.1], [-0.55, -0.45, 0.75], [-0.5, -0.4, -0.8], [0.05, 0.85, 0.05]]
const FACES = [[0, 2, 1], [0, 1, 3], [1, 2, 3], [2, 0, 3]] as const
function lump(m: Sink, p: Piece, size: number, tint: RGB): void {
  const f = turned(p.at, p.turn, p.turn * 0.7, p.turn * 1.3)
  const at = LUMP.map((q) => { const d = dirIn(f, q); return [p.at[0] + d[0] * size, p.at[1] + d[1] * size, p.at[2] + d[2] * size] as V3 })
  for (const [a, b, c] of FACES) {
    const [A, B, C] = [at[a]!, at[b]!, at[c]!]
    const flat = unit(cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]))
    // Out of it, whichever way round its corners go.
    const out = flat[0] * (A[0] - p.at[0]) + flat[1] * (A[1] - p.at[1]) + flat[2] * (A[2] - p.at[2]) < 0 ? -1 : 1
    const n = [flat[0] * out, flat[1] * out, flat[2] * out]
    for (const q of [A, B, C]) m.corner(q[0], q[1], q[2], n[0]!, n[1]!, n[2]!, tint, STUFF.matt)
  }
}
/** A leaf of grass, bent. */
function blade(m: Sink, p: Piece, size: number, tint: RGB): void {
  const f: Frame = p.lies ? turned(p.at, p.turn) : turned(p.at, p.turn, p.turn * 0.9, p.turn * 0.6)
  const at = (q: V3): V3 => { const d = dirIn(f, q); return [p.at[0] + d[0] * size, p.at[1] + d[1] * size, p.at[2] + d[2] * size] }
  const [a, b, c, d] = [at([-1, 0, -0.1]), at([-1, 0, 0.1]), at([0, 0.22, 0.13]), at([1.1, 0, 0])]
  const k = f.y[1] < 0 ? -1 : 1
  for (const q of [a, b, c, a, c, d]) m.corner(q[0], q[1], q[2], f.y[0] * k, f.y[1] * k, f.y[2] * k, tint, STUFF.matt)
}
/** Drawn out along the way it flies: a spark, a drop. */
function streak(m: Sink, p: Piece, size: number, tint: RGB, stuff: number, long: number): void {
  const x = unit(p.v), z = unit(cross(x, [0.02, 1, 0.01])), y = cross(z, x), l = size * (1 + Math.hypot(...p.v) * long)
  const at = (i: number, j: number, k: number): V3 => [0, 1, 2].map((a) => p.at[a]! + x[a]! * i * l + y[a]! * j * size + z[a]! * k * size) as unknown as V3
  const [head, tail, ring] = [at(0.6, 0, 0), at(-1, 0, 0), [at(0.1, 0.5, 0), at(0.1, 0, 0.5), at(0.1, -0.5, 0), at(0.1, 0, -0.5)]]
  for (let i = 0; i < 4; i++) {
    const [a, b] = [ring[i]!, ring[(i + 1) % 4]!]
    const n = unit([a[0] + b[0] - 2 * p.at[0], a[1] + b[1] - 2 * p.at[1], a[2] + b[2] - 2 * p.at[2]])
    for (const q of [head, b, a, tail, a, b]) m.corner(q[0], q[1], q[2], n[0], n[1], n[2], tint, stuff)
  }
}

/** Moves on all that flies and lies about because of him, and writes the solid part of it. */
export function fx(m: Sink, s: State, w: World, style?: Style): void {
  if (s.ride.kind !== 'wheel') return
  const all = stepFx(w, s, gives)
  // On the plan there are no colours yet, and at home on the first computer no crumbs.
  if (style === '1985' || s.style === '1985') return
  const grey = style === 'grey' || s.style === 'grey'
  m.room(all.pieces.length * 24)
  for (const p of all.pieces) {
    const left = p.life - (s.tick - p.born)
    const size = p.size * Math.min(1, left / 16)
    const k = (p.tint[0] + p.tint[1] + p.tint[2]) / 3
    const tint: RGB = grey ? [k * 0.4 + 0.5, k * 0.4 + 0.5, k * 0.4 + 0.52] : p.tint
    if (p.kind === 'blade') blade(m, p, size, tint)
    else if (p.kind === 'spark') streak(m, p, size * 0.7, tint, STUFF.glow, 0.5)
    else if (p.kind === 'drop') streak(m, p, size, tint, STUFF.flat, 0.16)
    else lump(m, p, size, tint)
  }
}
