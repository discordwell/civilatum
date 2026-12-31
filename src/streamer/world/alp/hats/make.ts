import type { Frame, Hat, Profile } from '../../types'
import { at, bump, scale, spot, tau, through, type V3 } from '../../hats/millinery'
import { clamp, dice, lerp, smooth, unit } from '../../../deadwatch/ending/mesh'

// How a hat of the alp is made: as the island's are (`hat` in hats/millinery.ts, cast/craft/README.md), of stuffs of its own (draw/alp/finery.ts), and it says how it sits on others and lets others sit on it.
// Its foot stands at y = 0 and the next one on its `height`, both on the axis. One unit is 0.65 m, 3.9 cm of the real world. He looks along +x.
export { at, bump, clamp, dice, lerp, smooth, spot, tau, through, unit }
export type { V3 }

export interface Fits {
  /** From its rim up, half its width inside, at last up to where it is closed: it comes down over whatever fits in there. */
  hollow?: Profile
  /** From its top down, half its width outside: what goes up into a hollow one above it. */
  crown?: Profile
  /** What it knows of him besides what every hat knows (HatMove): what has become of it, how wet he is. */
  knows?: Hat['knows']
}
const metres = (p?: Profile): Profile | undefined => p?.map(([y, r]) => [y * scale, r * scale] as const)
export const fits = (it: Hat, { hollow, crown, knows }: Fits): Hat => ({ ...it, hollow: metres(hollow), crown: metres(crown), knows })
/** A ball's top, `r` round and so deep. */
export const domed = (r: number, deep: number): Profile => Array.from({ length: 9 }, (_, i) => { const d = (deep * i) / 8; return [d, Math.sqrt(Math.max(0, 2 * r * d - d * d))] as const })

/** Smooth hills and hollows in space, -1 to 1, about one to a unit; the same always. */
export function hilly(x: number, y: number, z: number, seed = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)], [u, v, w] = [smooth(x - i), smooth(y - j), smooth(z - k)]
  const c = (a: number, b: number, d: number): number => dice((i + a) * 17.3 + (j + b) * 59.1 + (k + d) * 101.7 + seed * 7.7)
  const side = (d: number): number => lerp(lerp(c(0, 0, d), c(1, 0, d), u), lerp(c(0, 1, d), c(1, 1, d), u), v)
  return lerp(side(0), side(1), w) * 2 - 1
}
/** The way out at an angle, which goes from ahead to his right. */
export const outward = (a: number, up = 0): V3 => unit([Math.cos(a), up, Math.sin(a)])
/** Turned about a hinge at `o`: what stands there leans outwards by so many radians, the way of the angle `a`. */
export const hinged = (f: Frame, o: V3, a: number, by: number): Frame => at(at(at(f, o, -a), [0, 0, 0], 0, 0, -by), [0, 0, 0], a)

/**
 * A leaf, a petal, a sepal: a strip along `path`, `wide` to each side at its widest (`broad` says how much of that it has from its foot to its tip), lying across the way of the angle `a`.
 * In the shader W.x goes across it and W.y along.
 */
export const blade = (path: readonly V3[], a: number, wide: number, broad: (t: number) => number = leafy, thick = 0.008, steps = 9, sides = 6, twist = 0) => {
  const way = through(...path)
  return {
    path: way, r: (t: number): number => Math.max(0.001, thick * Math.min(1, broad(t) * 3 + 0.05)), steps, sides,
    flat: (t: number): V3 => { const w = wide * Math.max(0.02, broad(t)), b = a + Math.PI / 2, up = twist * t; return [Math.cos(b) * w * Math.cos(up), Math.sin(up) * w, Math.sin(b) * w * Math.cos(up)] },
  }
}
/** Widest a third of the way up, with a point. */
export const leafy = (t: number): number => Math.sin(Math.PI * clamp(t) ** 0.62) ** 0.85
/** Broad to its end, and that is round. */
export const spoon = (t: number): number => (0.3 + 0.7 * smooth(t * 1.5)) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2))
/** Narrow, the same all along, and then a point. */
export const strap = (t: number): number => (0.75 + 0.25 * Math.sin(Math.PI * t)) * (1 - clamp((t - 0.55) / 0.45) ** 1.6)
