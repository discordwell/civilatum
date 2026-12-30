import { cross, dice, dirIn, hex, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { T } from '../../roll/tuning'
import { wrap } from '../ride/tuning'
import { wheelFrame } from '../ride/turns'
import { STUFF, type State, type Style, type Wheel, type World } from '../types'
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
  const k = f.y[1] < 0 ? -0.4 : 0.4
  // The light goes through it, as through the grass it was: never black, whichever way it turns.
  const n = unit([f.y[0] * k, f.y[1] * k + 0.8, f.y[2] * k])
  for (const q of [a, b, c, a, c, d]) m.corner(q[0], q[1], q[2], n[0], n[1], n[2], tint, STUFF.matt)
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

const YELLOW = hex(0xffbe2a)
/** Radians of the tread from one thread to the next; and how far round it pulls one before that gives, at least. */
const EVERY = 0.11, GIVES_AT = 0.75
/** Warm, it hangs on to the ground: threads from the tread down to the smear, long and thin, until they give. Each belongs to its own place on the tread. */
function threads(m: Sink, s: State, r: Wheel, warm: number): void {
  const f = wheelFrame(s, r), way = Math.sign(r.v) || 1
  const right = unit([f.z[0], 0, f.z[2]]), low = Math.sin(r.lean) * 0.3
  const first = Math.floor((r.turn * way) / EVERY)
  m.room(13 * 54)
  for (let i = first; i > first - 13; i--) {
    const back = r.turn * way - i * EVERY, most = (GIVES_AT + 0.65 * dice(i * 3 + 1)) * (0.5 + 0.5 * warm)
    if (back < 0.03 || back > most || (!r.whole && Math.abs(wrap(i * EVERY)) < T.wedge)) continue
    const u = back / most, lat = (dice(i * 3 + 2) - 0.5) * 0.8, R = r.radius
    const [c, n] = [Math.cos(back) * R, Math.sin(back) * R * way]
    const from: V3 = [0, 1, 2].map((k) => f.o[k]! - f.y[k]! * c - f.x[k]! * n + f.z[k]! * lat) as unknown as V3
    const out = back * R * way
    const to: V3 = [r.at[0] - f.x[0] * out + right[0] * (low + lat * 0.8), r.at[1] - f.x[1] * out + 0.02, r.at[2] - f.x[2] * out + right[2] * (low + lat * 0.8)]
    const thick = 0.075 * (0.5 + dice(i * 3)) * (0.4 + 0.6 * warm)
    // Thick where it hangs on, thin in the middle, and it sags.
    const at = [0, 0.3, 0.65, 1].map((t): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 0.16 * u * t * (1 - t) * 4 * Math.min(1, back), from[2] + (to[2] - from[2]) * t])
    const wide = [thick * (1 - 0.6 * u), thick * (0.7 - 0.58 * u), thick * (0.7 - 0.58 * u), thick * (1.3 - 0.4 * u)]
    for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) {
      const on = (a: number, b: number): readonly [V3, V3] => {
        const angle = (b * Math.PI * 2) / 3, [x, y] = [Math.cos(angle), Math.sin(angle)]
        const d: V3 = [right[0] * x + f.x[0] * y, 0.25 * y, right[2] * x + f.x[2] * y]
        return [[at[a]![0] + d[0] * wide[a]!, at[a]![1] + d[1] * wide[a]!, at[a]![2] + d[2] * wide[a]!], d]
      }
      const [A, B, C, D] = [on(k, j), on(k, j + 1), on(k + 1, j + 1), on(k + 1, j)]
      for (const [q, d] of [A, B, C, A, C, D]) m.corner(q[0], q[1], q[2], d[0], d[1], d[2], YELLOW, STUFF.gloss)
    }
  }
}

/** Moves on all that flies and lies about because of him, and writes the solid part of it. */
export function fx(m: Sink, s: State, w: World, style?: Style): void {
  if (s.ride.kind !== 'wheel') return
  const all = stepFx(w, s, gives)
  // On the plan there are no colours yet, and at home on the first computer no crumbs.
  if (style === '1985' || s.style === '1985') return
  const grey = style === 'grey' || s.style === 'grey'
  if (all.warm > 0.12 && !s.fall && !s.held && !s.rail && !s.ride.air && !s.bugs.includes('cubeWheel')) threads(m, s, s.ride, all.warm)
  m.room(all.pieces.length * 24)
  for (const p of all.pieces) {
    const left = p.life - (s.tick - p.born)
    const size = p.size * Math.min(1, left / 16)
    const k = (p.tint[0] + p.tint[1] + p.tint[2]) / 3
    const tint: RGB = grey ? [k * 0.4 + 0.5, k * 0.4 + 0.5, k * 0.4 + 0.52] : p.tint
    if (p.kind === 'blade') blade(m, p, size, tint)
    else if (p.kind === 'spark') streak(m, p, size * 0.7, tint, STUFF.glow, 0.5)
    else if (p.kind === 'melt') p.lies ? lump(m, p, size * 0.8, tint) : streak(m, p, size, tint, STUFF.gloss, 0.07)
    else if (p.kind === 'drop') streak(m, p, size, tint, STUFF.flat, 0.16)
    else lump(m, p, size, tint)
  }
}
