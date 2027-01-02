// What a plant is made of, for alp/flora/plants.ts: sheets that bend. A petal, a leaf, a stalk and the dome in the middle of a daisy are each a small net over two numbers, u across and v along.

type P3 = readonly [x: number, y: number, z: number]
type RGB = readonly [r: number, g: number, b: number]

/** What a part is made of: the shader takes it from here (draw/alp/bloom.ts). A ray is the petal of a daisy, silk that of a poppy, gloss that of a buttercup. The wood has others, in a shader of its own (places/wood/sprigs.ts). */
export const PART = { stalk: 0, petal: 1, leaf: 2, heart: 3, hair: 4, seed: 5, trumpet: 6, ray: 7, silk: 8, gloss: 9, bell: 11 } as const
export type Part = keyof typeof PART
/**
 * A corner: where it is from the axis of its stalk (y along that), and how far up the stalk that is (0 to 1; 2: it belongs to the head on top, which looks where the plant wants it to look), which way it faces, what it is made of and, behind the point of that, over how much of a branch it hangs (`HANGS`),
 * its colour, how much light goes through it, and u from -1 to 1 and v from 0 to 1.
 */
export const CORNER = 14
/** The highest branch there may be, in metres: twice as high, and its number would be taken for the next part. */
export const HANGS = 4

export interface How {
  part: Part
  /** Pieces across and along. */
  net: readonly [across: number, along: number]
  colour: RGB | ((u: number, v: number) => RGB)
  /** How far up the stalk, or a function of v. */
  at?: number | ((v: number) => number)
  thin?: number
  /** What sits at the end of a branch: how high over the stalk that branch lifts it. Near the lens a stalk is shorter, and so is what branches off it. */
  hangs?: number | ((v: number) => number)
  /** Which way it faces, where that is not to be seen from its shape: a stalk is drawn out along itself only later. */
  faces?: (u: number, v: number) => P3
  /** Which u and v the painter is told, where they are not the sheet's own: a lip is the end of a bell. */
  as?: (u: number, v: number) => readonly [u: number, v: number]
}

export class Plant {
  readonly data: number[] = []
  get triangles(): number { return this.data.length / CORNER / 3 }
  /** `f(u, v)`: where it is; u from -1 to 1. */
  sheet(f: (u: number, v: number) => P3, { part, net: [m, n], colour, at = 2, thin = 0.5, faces, hangs = 0, as }: How): void {
    const e = 0.02
    const normal = (u: number, v: number): P3 => {
      const [a, b] = [f(u + e, v), f(u - e, v)], [c, d] = [f(u, Math.min(1, v + e)), f(u, Math.max(0, v - e))]
      const p = [a[0] - b[0], a[1] - b[1], a[2] - b[2]] as const, q = [c[0] - d[0], c[1] - d[1], c[2] - d[2]] as const
      const x = p[1] * q[2] - p[2] * q[1], y = p[2] * q[0] - p[0] * q[2], z = p[0] * q[1] - p[1] * q[0], l = Math.hypot(x, y, z)
      return l > 1e-9 ? [x / l, y / l, z / l] : [0, 1, 0]
    }
    // At a tip, where all of u is one point, it looks the way it does a little before.
    const corner = (i: number, j: number): number[] => {
      const [u, v] = [(i / m) * 2 - 1, j / n], p = f(u, v), t = typeof at === 'number' ? at : at(v)
      return [...p, t, ...(faces ? faces(u, v) : normal(u, Math.min(0.97, Math.max(0.03, v)))), PART[part] + Math.max(0, typeof hangs === 'number' ? hangs : hangs(v)) / (HANGS * 2), ...(typeof colour === 'function' ? colour(u, v) : colour), thin, ...(as ? as(u, v) : [u, v])]
    }
    const same = (a: number[], b: number[]): boolean => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) < 1e-6 && a[3] === b[3]
    const all = Array.from({ length: (m + 1) * (n + 1) }, (_, k) => corner(k % (m + 1), Math.floor(k / (m + 1))))
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
      const at = j * (m + 1) + i, [a, b, c, d] = [all[at]!, all[at + 1]!, all[at + m + 2]!, all[at + m + 1]!]
      if (!same(a, b)) this.data.push(...a, ...b, ...c)
      if (!same(c, d)) this.data.push(...a, ...c, ...d)
    }
  }
}

export const mix = (a: number, b: number, u: number): number => a + (b - a) * u
export const blend = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
export const step = (a: number, b: number, x: number): number => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
/** Dice of a plant's own. */
export const dice = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Something that grows out from an axis at `turn`: `along` says for v how far out it is and how high, `wide` half how broad, `fold` how much its middle lies lower than its edges. */
export interface Out {
  turn: number
  along: (v: number) => readonly [out: number, up: number]
  wide: (v: number) => number
  fold?: number
  /** From where it grows, from the axis. */
  from?: P3
  /** It is wavy: how much, and how often. */
  waves?: readonly [much: number, many: number]
  twist?: number
}
export const outward = ({ turn, along, wide, fold = 0, from = [0, 0, 0], waves = [0, 0], twist = 0 }: Out) => (u: number, v: number): P3 => {
  const [r, y] = along(v), w = wide(v), [c, s] = [Math.cos(turn), Math.sin(turn)]
  const tilt = twist * v, side = u * w * Math.cos(tilt), lift = Math.abs(u) * w * fold + u * w * Math.sin(tilt) + waves[0] * Math.sin(v * waves[1] + u * 2) * Math.abs(u) * w
  return [from[0] + c * r - s * side, from[1] + y + lift, from[2] + s * r + c * side]
}
