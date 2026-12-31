import { atIn, hex, mul, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { at } from '../../roll/props/kit'
import { coloursOf, figure, show, type Figure, type Mien, type Plan, type Skin } from '../cast/craft/figure'
import { STUFF, type Hat, type HatMove } from '../types'

// How a hat is made: as everybody in the workshop is (cast/craft/README.md), of its own stuff (draw/stuffs.ts). It is drawn at roll/mouse scale; the island mouse is 1.3 m tall.
// Its foot stands at y = 0 and the next one on `height`, both on the axis, even with the moving parts out, so the rider can just walk up by 'tall'.
export const scale = 0.65

/** What a hat knows when it is drawn: where its foot and its top are now, the seconds, and what it notices of him. */
export interface Worn { hat: Frame; /** As it leans with the one above it. */ top: Frame; t: number; m: HatMove }
/** Where its other bones are, and its colours, if they are not as they were made. */
export interface Pose<B extends string, P extends string> { bones?: Partial<Record<B, Frame>>; mien?: Mien; paint?: Partial<Record<P, RGB>> }
type Sewn<B extends string, P extends string> = Omit<Plan<B, P>, 'id' | 'bones' | 'reach' | 'cell' | 'bends'> & {
  /** What moves by itself, and where that is as it is made. */
  bones?: Readonly<Record<B, V3>>
  reach?: number
  cell?: number
  /** It is made facing +x, and turned to the left by so much when it is worn: whoever rides sees most hats from behind and from his right. */
  yaw?: number
  /** Between those heights it bends; left out it is stiff. */
  bends?: readonly [from: number, to: number]
}

/** `soft`: how much it gives, 0 an anvil, 1 a woolly hat. `more` draws what is a figure of its own. */
export function hat<const B extends string = never, const P extends string = string>(id: string, height: number, weight: number, soft: number, sewn: Sewn<B, P>,
  pose?: (w: Worn) => Pose<B, P>, more?: (s: Sink, w: Worn) => void): Hat {
  const { yaw = 0, ...plan } = sewn, own = sewn.bones ?? ({} as Record<B, V3>), others = Object.keys(own) as B[]
  const it = figure({ cell: 0.05, reach: 1.3, easy: 1.7, ...plan, id: `hat ${id}`, bones: { hat: WORLD.o, top: WORLD.o, ...own } } as unknown as Plan<B | 'hat' | 'top', P>) as unknown as Figure
  return {
    id, weight, soft, tall: height * scale,
    draw(s, t = 0, move = {}) {
      const m = typeof move === 'number' ? { speed: move } : move
      const f: Frame = at({ o: WORLD.o, x: [scale, 0, 0], y: [0, scale, 0], z: [0, 0, scale] }, WORLD.o, yaw)
      const top = sewn.bends ? leant(f, height, m.bend, yaw) : f
      const w: Worn = { hat: f, top, t, m }, { bones, mien, paint } = pose?.(w) ?? {}
      const paints = (paint || m.blaze) && it.colours.map((c, i) => { const one = paint?.[c as P]; return m.blaze ? mul(one ?? coloursOf(it)[i]!, m.blaze) : one })
      show(s, it, { hat: f, top, ...Object.fromEntries(others.map((b) => [b, at(f, own[b])])), ...bones }, paints ? { ...mien, paints } : mien)
      more?.(s, w)
    },
  }
}
/** The same frame, leaning ahead and to the right by so many radians about the point where the next hat stands: that stays where it is. */
function leant(f: Frame, height: number, [x, z]: readonly [number, number] = [0, 0], yaw: number): Frame {
  if (!x && !z) return f
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)], g = at(f, [0, height, 0], 0, x * s + z * c, z * s - x * c)
  return { ...g, o: at(g, [0, -height, 0]).o }
}

export const tau = Math.PI * 2, sides = [1, -1] as const
/** Paints several of them have. */
export const PAPER = 0xfff5d7, INK = 0x302035, GOLD = 0xffbd17, RED = 0xef273a
/** Paint that shines by itself: how much brighter than white. */
export const lit = (c: number, k: number): V3 => mul(hex(c), k)

/** Once round, flat, at that height. */
export const ring = (r: number, y: number, deep = r) => (t: number): V3 => [r * Math.cos(t * tau), y, deep * Math.sin(t * tau)]
export const straight = (a: V3, b: V3) => (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
/** Smoothly through all of those points. */
export const through = (...p: readonly V3[]) => (t: number): V3 => {
  const n = p.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i
  const [a, b, c, d] = [p[Math.max(0, i - 1)]!, p[i]!, p[i + 1]!, p[Math.min(n, i + 2)]!]
  return [0, 1, 2].map((k) => 0.5 * (2 * b[k]! + (c[k]! - a[k]!) * u + (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]!) * u * u + (3 * b[k]! - a[k]! - 3 * c[k]! + d[k]!) * u * u * u)) as unknown as V3
}
/** Outlines for a `sheet`. */
export const oblong = (x: number, y: number, r = 0): [number, number][] => (r ? [[x - r, -y], [x, -y + r], [x, y - r], [x - r, y], [r - x, y], [-x, y - r], [-x, r - y], [r - x, -y]] : [[x, -y], [x, y], [-x, y], [-x, -y]])
export const disc = (r: number, n = 18, tall = r): [number, number][] => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * tau), tall * Math.sin((i / n) * tau)])
export const star = (r: number, points = 5, deep = 0.5): [number, number][] => Array.from({ length: points * 2 }, (_, i) => {
  const a = (i / (points * 2)) * tau + tau / 4, k = i % 2 ? r * deep : r
  return [k * Math.cos(a), k * Math.sin(a)]
})
/** A row of a lathe with a sharp edge there: twice, a hair apart. */
export const edge = (y: number, r: number): [number, number][] => [[y - 0.004, r], [y, r - 0.004]]
/** Little things in a row or round something: the same skin, as often as there are places for it. */
export const each = <T, const S extends Skin<string, string>>(all: readonly T[], make: (one: T, i: number) => S): S[] => all.map(make)
export const round = (n: number, from = 0): number[] => Array.from({ length: n }, (_, i) => from + (i / n) * tau)
/** On a circle: so far along the angle `a`, which goes from ahead to his right. */
export const spot = (a: number, r: number, y: number): V3 => [r * Math.cos(a), y, r * Math.sin(a)]
/** A sparkle with four points, on the z of its frame: it is drawn as it is, whatever the light. */
export function sparkle(s: Sink, f: Frame, r: number): void {
  const p = (i: number): V3 => { const a = (i * tau) / 8, d = i % 2 ? r * 0.2 : r; return atIn(f, [Math.sin(a) * d, Math.cos(a) * d, 0]) }
  s.room(24)
  for (let i = 0; i < 8; i++) for (const q of [f.o, p(i), p(i + 1)]) s.corner(q[0], q[1], q[2], f.z[0], f.z[1], f.z[2], [1, 1, 0.94], STUFF.flat)
}
/** Eight thin rays of light over whatever shines, on the z of its frame: every other one is short. */
export function flare(s: Sink, f: Frame, r: number, c: RGB): void {
  s.room(24)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8, l = i % 2 ? r * 0.5 : r, p = (b: number, k: number): V3 => atIn(f, [Math.sin(b) * k, Math.cos(b) * k, 0])
    for (const q of [p(a - 1.4, 0.045), p(a, l), p(a + 1.4, 0.045)]) s.corner(q[0], q[1], q[2], f.z[0], f.z[1], f.z[2], c, STUFF.glow)
  }
}
export const bump = (x: number, wide: number): number => Math.exp(-((x / wide) ** 2))
export { at, WORLD }
export type { Frame, Sink, V3 }
