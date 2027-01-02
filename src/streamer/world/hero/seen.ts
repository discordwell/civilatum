import { add, atIn, cross, dot, len, mix3, mul, sub, unit, type Frame } from '../../deadwatch/ending/mesh'
import type { V3 } from '../types'

// How much of his face one sees from a point, out of the frames hero() hands to the painter (bones.ts, `framesOf`): for the checks (face.check.ts, games/alp/all.check.ts).

// ---- what is in the way: round things in frames, and arms as strings of balls

/** Where the way from a to b first enters a ball of these radii round `c` in a frame, 0 to 1; 2 if it does not. `over`: only its part above that. */
function meets(f: Frame, c: V3, r: V3, a: V3, b: V3, over = -Infinity): number {
  const into = (p: V3): V3 => {
    const v = sub(p, f.o)
    return [dot(v, f.x) / dot(f.x, f.x), dot(v, f.y) / dot(f.y, f.y), dot(v, f.z) / dot(f.z, f.z)]
  }
  const [p, q] = [into(a), into(b)]
  const from = p.map((v, i) => (v - c[i]!) / r[i]!) as unknown as V3, way = q.map((v, i) => (v - p[i]!) / r[i]!) as unknown as V3
  const [k, h, l] = [dot(way, way), dot(from, way), dot(from, from) - 1]
  const root = h * h - k * l
  if (root <= 0) return 2
  for (const t of [(-h - Math.sqrt(root)) / k, (-h + Math.sqrt(root)) / k]) if (t > 0 && t < 1 && p[1] + (q[1] - p[1]) * t > over) return t
  return 2
}
const EYE = 0.18
/** How far in front the skin of his muzzle is there (draw/fit.ts `muzzle`). */
const muzzle = (y: number, z: number): number => 0.626 * Math.sqrt(Math.max(0, 1 - ((y + 0.045) / 0.536) ** 2 - (z / 0.686) ** 2)) + 0.224 * Math.exp(-(((y + 0.2) / 0.212) ** 2) - (z / 0.263) ** 2)
  + 0.081 * Math.exp(-(((y + 0.32) / 0.162) ** 2) - (z / 0.356) ** 2)

export interface Face { eyes: [number, number]; nose: number; mouth: number; arm: string; tail: boolean; /** 1: he looks straight at whoever looks, 0: from the side, below that one looks at the back of his head. */ to: number }
/** How much of each part of his face one sees from there, 0 to 1; and which of them an arm hides that nothing else does. */
export function faceOf(f: Frame[], at: V3): Face {
  const head = f[0]!, size = len(head.x)
  const [skull, snout, helmet, ears, chest] = [
    (p: V3) => meets(head, [0, -0.045, 0], [0.6, 0.52, 0.64], at, p), (p: V3) => meets(head, [0.6, -0.24, 0], [0.24, 0.17, 0.22], at, p),
    (p: V3) => meets(f[1]!, [0, 0, 0], [0.76, 0.6, 0.74], at, p, -0.02), (p: V3) => Math.min(...[2, 3].map((i) => meets(f[i]!, [0.05, 0, 0], [0.06, 0.44, 0.41], at, p))),
    (p: V3) => Math.min(meets(f[4]!, [0, 0.02, 0], [0.46, 0.5, 0.45], at, p), meets(f[4]!, [0, 0.31, 0], [0.45, 0.35, 0.42], at, p)),
  ]
  const balls: { o: V3; r: number }[] = []
  for (const b of [9, 12]) for (let i = 0; i <= 12; i++) {
    const u = i / 6, j = Math.min(1, Math.floor(u)), t = u - j
    balls.push({ o: mix3(f[b + j]!.o, f[b + j + 1]!.o, t), r: (0.13 - 0.022 * u) * size })
  }
  for (const b of [5, 6]) balls.push({ o: f[b]!.o, r: 0.15 * size }, { o: atIn(f[b]!, [0.14, 0, 0]), r: 0.11 * size })
  const tail = Array.from({ length: 19 }, (_, i) => ({ o: f[21 + i]!.o, r: (0.108 - 0.0045 * i) * size }))
  const before = (balls: { o: V3; r: number }[]) => (p: V3): boolean => {
    const way = sub(p, at), l = len(way), d = mul(way, 1 / l)
    return balls.some(({ o, r }) => {
      const v = sub(o, at), along = dot(v, d)
      return along < l - 0.05 * size && len(sub(v, mul(d, along))) < r
    })
  }
  const [arm, cord] = [before(balls), before(tail)]
  let tails = false
  const hidden: string[] = []
  // From behind his head there is no face to hide: more than 127 degrees round, only a sliver of a cheek is left of it.
  const to = dot(unit(head.x), unit(sub(at, head.o))), turned = to > -0.6
  const part = (name: string, points: V3[], own: ((p: V3) => number)[]): number => {
    const free = points.filter((p) => own.every((t) => t(p) > 1))
    const seen = free.filter((p) => !arm(p))
    if (turned && seen.length < free.length) hidden.push(name)
    if (turned && free.some(cord)) tails = true
    return seen.length / points.length
  }
  const facing = (c: V3): [V3, V3, V3] => {
    const n = unit(sub(at, c)), x = unit(cross([0, 1, 0], n))
    return [n, x, cross(n, x)]
  }
  const eyes = [-1, 1].map((side) => {
    const c = atIn(head, [0.49, 0.004, side * 0.36]), [n, x, y] = facing(c), r = EYE * size * 1.04
    const dots = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.42, 0.42], [-0.42, 0.42], [0.42, -0.42], [-0.42, -0.42]] as const
    return part('eye', dots.map(([a, b]) => add(add(add(c, n, r * Math.sqrt(1 - a * a - b * b)), x, a * r), y, b * r)), [skull, snout, helmet, ears, chest])
  }) as [number, number]
  const nose = part('nose', [[0.96, -0.1, 0], [0.9, -0.06, 0.09], [0.9, -0.06, -0.09]].map((p) => atIn(head, p as unknown as V3)), [skull, helmet, ears, chest])
  const mouth = part('mouth', [-0.12, 0, 0.12].map((z) => atIn(head, [muzzle(-0.3, z) + 0.06, -0.3, z])), [skull, snout, helmet, ears, chest])
  return { eyes, nose, mouth, arm: [...new Set(hidden)].join(' '), tail: tails, to }
}
/** One sees his face: most of an eye, his nose or his mouth, and he has turned them to this side. */
export const shows = ({ eyes, nose, mouth, to }: Face): boolean => to > 0.05 && Math.max(...eyes) > 0.6 && nose + mouth > 0.3
/** One sees that there are two: more than half of each, 56 degrees off at most. And one sees both of them plainly: two people who were asked, without knowing for what, called the farther one a sliver as long
 * as he was more than some 39 degrees off (2026-12-31). */
export const both = ({ eyes, to }: Face): boolean => Math.min(...eyes) > 0.5 && to > 0.56
export const plainly = ({ eyes, to }: Face): boolean => Math.min(...eyes) > 0.75 && to > 0.77
