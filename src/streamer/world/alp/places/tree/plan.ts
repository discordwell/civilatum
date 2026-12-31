import { add, clamp, cross, dot, mix3, mul, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'

// The old apple tree: where everything of it is. Metres of the map; the numbers that several files need are only here.
//
// Whoever stands on the round at VIEW looks to the south-east, into the sun as it comes up. The trunk stands to the left of it, the swing before it, and between the two hangs the bell in the light. So the great limb that carries the
// swing goes out at a right angle to that look, and the swing flies the way one looks: over the bank, over the valley, into the sun.

export const TREE = { x: -190, z: -26, rx: 62, rz: 62 } as const
export const VIEW = { x: -238, z: -50 } as const
const DEG = Math.PI / 180

/** The foot of the trunk, and where it forks. It leans towards the valley. */
export const FOOT: V3 = [-190, 45.4, -37]
export const FORK = 21
/** Its middle so many metres over its foot. */
export function axis(h: number): V3 {
  const u = Math.max(h, 0) / FORK, k = u ** 1.35
  return [FOOT[0] + 1.3 * k + 0.35 * Math.sin(u * 4), FOOT[1] + h, FOOT[2] + 3.4 * k]
}
/** How thick it is there, without its roots, its ribs and its road. */
export const girth = (h: number): number => 3 + 1.7 * Math.exp(-Math.max(h, 0) / 2.4) + 0.35 * clamp((h - 15) / 6)
/** A point beside the middle of the trunk: `round` in degrees from the east over the south, `r` metres out. */
export const beside = (h: number, round: number, r: number): V3 => {
  const o = axis(h)
  return [o[0] + Math.cos(round * DEG) * r, o[1], o[2] + Math.sin(round * DEG) * r]
}

/** A line of points, round; with how thick what follows it is at each of them. */
export interface Limb { id: string; at: readonly V3[]; r: readonly number[] }
export interface Bit { at: V3; go: V3; r: number; /** Metres from its beginning. */ d: number }
const lines = new WeakMap<Limb, Bit[]>()
/** The line every half metre. */
export function along(l: Limb): readonly Bit[] {
  const had = lines.get(l)
  if (had) return had
  const { at: p, r } = l, get = (i: number): V3 => p[clamp(i, 0, p.length - 1)]!, fine: { at: V3; r: number; d: number }[] = []
  let d = 0
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 16; k++) {
    const u = k / 16, [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const at = [0, 1, 2].map((m) => b[m]! + 0.5 * u * (c[m]! - a[m]! + u * (2 * a[m]! - 5 * b[m]! + 4 * c[m]! - e[m]! + u * (3 * (b[m]! - c[m]!) + e[m]! - a[m]!)))) as unknown as V3
    const last = fine.at(-1)
    if (last) d += Math.hypot(...sub(at, last.at))
    fine.push({ at, r: r[i]! + (r[i + 1]! - r[i]!) * u, d })
  }
  fine.push({ at: p.at(-1)!, r: r.at(-1)!, d: d + Math.hypot(...sub(p.at(-1)!, fine.at(-1)!.at)) })
  const long = fine.at(-1)!.d, n = Math.max(2, Math.round(long * 2)), out: Bit[] = []
  for (let i = 0, j = 0; i <= n; i++) {
    const to = (i / n) * long
    while (j < fine.length - 2 && fine[j + 1]!.d < to) j++
    const [a, b] = [fine[j]!, fine[j + 1]!], u = clamp((to - a.d) / (b.d - a.d || 1))
    out.push({ at: mix3(a.at, b.at, u), go: unit(sub(b.at, a.at)), r: a.r + (b.r - a.r) * u, d: to })
  }
  lines.set(l, out)
  return out
}
export const longOf = (l: Limb): number => along(l).at(-1)!.d
export function bitAt(l: Limb, d: number): Bit {
  const all = along(l), f = clamp(d / all.at(-1)!.d) * (all.length - 1), i = Math.min(all.length - 2, Math.floor(f)), u = f - i, [a, b] = [all[i]!, all[i + 1]!]
  return { at: mix3(a.at, b.at, u), go: unit(mix3(a.go, b.go, u)), r: a.r + (b.r - a.r) * u, d }
}
/** The top of a branch: where one rolls on it. */
export const topAt = (l: Limb, d: number): V3 => { const { at, go, r } = bitAt(l, d); return add(at, unit(add([0, 1, 0], go, -go[1])), r) }

const K = axis(FORK)
const limb = (id: string, at: readonly V3[], r: readonly number[]): Limb => ({ id, at: [axis(FORK - 3.4), ...at], r: [r[0]! * 1.05, ...r] })
/** The great limb: the swing hangs from it, and its end is so heavy that somebody has put a pole under it. */
export const GREAT = limb('great', [K, [-193.4, 73.4, -30.3], [-199.2, 81, -25.4], [-206.2, 86, -19.7], [-213, 87, -13.8], [-219.4, 85.6, -8.6], [-226, 80.8, -4.6], [-231.4, 73.5, -2.2]], [2, 1.75, 1.45, 1.22, 1.05, 0.8, 0.42, 0.12])
/** Towards the valley. Its last metres are a twig that gives, and at the end of that hangs the bell. */
export const BELL = limb('bell', [K, [-184.4, 69, -29.2], [-177.4, 72.2, -22.6], [-170.4, 75, -15.8], [-164.6, 76.9, -10.2], [-159.6, 77.8, -5.4], [-154.6, 77.6, -0.8]], [1.8, 1.5, 1.2, 1, 0.8, 0.5, 0.22])
/** So many metres before its end it begins to give. */
export const GIVES = 13
/** Low, to the east: the hut's washing line is tied to its end. */
export const LOW = limb('low', [[-187.4, 64.8, -34], [-179, 66.6, -31.8], [-168, 66.4, -28.4], [-156, 64.4, -24.4], [-147, 62.9, -21.8], [-140, 62, -20]], [1.7, 1.35, 1.1, 0.85, 0.6, 0.36])
export const LINE: V3 = [-140, 62, -20]
/** Those that only carry leaves. */
export const OTHERS: readonly Limb[] = [
  limb('north', [K, [-191, 77, -42.5], [-195, 88, -53], [-197, 95, -63], [-196, 93, -72]], [1.7, 1.35, 0.95, 0.55, 0.2]),
  limb('west', [K, [-197.5, 76, -39], [-209, 86, -44.5], [-218, 86, -49.5], [-224.5, 76, -53], [-226.5, 65, -54.5]], [1.6, 1.25, 0.9, 0.6, 0.32, 0.12]),
  limb('north-east', [K, [-181, 77, -42], [-171.5, 87, -51], [-162, 90, -58.5], [-155, 84, -63]], [1.6, 1.25, 0.85, 0.5, 0.16]),
  limb('up', [K, [-188.4, 81, -34.4], [-186, 96, -31], [-187.6, 110, -28.6], [-186.4, 121, -27.4]], [2, 1.5, 1.05, 0.6, 0.16]),
  limb('south', [K, [-190, 78, -26], [-188.6, 91, -17.4], [-190, 100, -8.4], [-193.5, 100, 0.4]], [1.5, 1.15, 0.85, 0.5, 0.16]),
  limb('south-west', [K, [-194.8, 83, -30.4], [-203.6, 98, -26.4], [-212.4, 106, -22.8], [-220, 105, -20]], [1.4, 1.1, 0.75, 0.42, 0.14]),
  limb('east', [K, [-182.8, 80, -33], [-172.8, 91, -31.4], [-161.4, 96, -31], [-151.6, 91, -29.4]], [1.6, 1.2, 0.8, 0.45, 0.14]),
]
export const LIMBS: readonly Limb[] = [GREAT, BELL, LOW, ...OTHERS]

// ---- the swing

/** The way it flies, on the level, and to its right, which is the way its board lies. */
export const FLIES: V3 = unit([0.7, 0, 0.714])
export const ACROSS: V3 = cross(FLIES, [0, 1, 0])
export const ROPE = 40
/** Half of its board: along, up, across. */
export const BOARD: V3 = [1.75, 0.24, 4.3]
/** The point it turns about: the middle between its two ropes, under the great limb. */
export const PIVOT: V3 = [-206.4, 84.9, -19.5]
export const BOARD_Y = PIVOT[1] - ROPE
/** Where it hangs at an angle, forward above 0: the middle of its board, on top. */
export const swingAt = (a: number): V3 => add(add(PIVOT, FLIES, Math.sin(a) * ROPE), [0, 1, 0], -Math.cos(a) * ROPE)
/** Nothing grows where it flies: metres from a point to that, below 0 in it. */
export function offSwing(p: V3): number {
  const d = sub(p, PIVOT), u = dot(d, FLIES), v = Math.abs(dot(d, ACROSS)), far = Math.hypot(u, d[1])
  // At its back, high up, twigs hang into it: there he gets leaves in his face.
  const high = Math.atan2(Math.abs(u), -d[1]), most = u > 0 ? 82 * DEG : 47 * DEG
  return Math.max(v - 5.4, far - ROPE - 5.5, (high - most) * Math.max(far, 4))
}

// ---- the road round the trunk

/** A scar of lightning that has healed: it winds up the trunk as its grain does, a groove of bare wood between two lips of bark. From where to where it goes round, in degrees, how high it lies over the foot there, and how far out its middle is. */
export const ROAD = { from: 222, to: 222 + 842, low: 0.5, high: 19.6, out: 4.55, half: 1.35 } as const
/** Its middle at so much of its length, 0 to 1, and which way it goes there. */
export function roadAt(u: number): V3 {
  const round = ROAD.from + (ROAD.to - ROAD.from) * u, h = ROAD.low + (ROAD.high - ROAD.low) * u
  return beside(h, round, ROAD.out + 1.5 * clamp(1 - u / 0.07) ** 2)
}

/** The hollow at the foot of the trunk, and the hole over it where the owl sleeps: which way they look, how high, and half as wide and as high as they are. */
export const HOLLOW = { round: 184, h: 2.5, wide: 1.55, high: 3.2 } as const
export const HOLE = { round: 178, h: 11.9, wide: 1.5, high: 1.9 } as const

// ---- what people have left

/** The forked pole: its foot, and where the limb lies in it. */
export const POLE = { foot: [-219.6, 0, -6.6], top: [-216.6, 85.2, -10.9] } as const satisfies Record<string, V3>
/** The ladder: the middle of its foot on the ground, of its last rung, half as wide as it is there. Its last rung lies over two limbs. */
export const LADDER = { foot: [-172.6, 0, -19.4], top: [-181.2, 69, -29.4], half: [3.3, 2.7] } as const
export const BASKET: V3 = [-201, 0, 6]
/** The bee hives, on two beams, their boards to the sun. */
export const HIVES = { x: -161, z: 13, yaw: -Math.PI / 4 } as const
export const lerp3 = mix3
export { add, clamp, cross, dot, mul, sub, unit, type V3 }
