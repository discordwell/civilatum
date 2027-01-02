import { hills, rise } from '../../../land/noise'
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
export const FORK = 19
/** Its middle so many metres over its foot. */
export function axis(h: number): V3 {
  const u = Math.max(h, 0) / FORK, k = u ** 1.25
  return [FOOT[0] + 2.1 * k + 0.75 * Math.sin(u * 4.4), FOOT[1] + h, FOOT[2] + 6 * k + 0.5 * Math.sin(u * 5)]
}
/** How thick it is there, without its roots, its ribs and its road. */
export const girth = (h: number): number => 3 + 1.9 * Math.exp(-Math.max(h, 0) / 2.6) + 0.5 * clamp((h - 12) / 6)
/** A point beside the middle of the trunk: `round` in degrees from the east over the south, `r` metres out. */
export const beside = (h: number, round: number, r: number): V3 => {
  const o = axis(h)
  return [o[0] + Math.cos(round * DEG) * r, o[1], o[2] + Math.sin(round * DEG) * r]
}

/** A line of points, round; with how thick what follows it is at each of them. */
export interface Limb { id: string; at: readonly V3[]; r: readonly number[]; /** How much it wanders, 1 as the others do. */ calm?: number }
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
  // No branch goes straight: each wanders a little on its way, as buds have died and others have gone on.
  const all = fine.at(-1)!.d, seed = l.id.length * 7 + l.id.charCodeAt(0), own = l.calm ?? 1
  for (const f of fine) {
    const k = own * Math.min(1, f.d / 7, (all - f.d) / 5) * (0.35 + f.r * 0.3)
    f.at = [f.at[0] + hills(f.d / 5.3, seed, 1) * k, f.at[1] + hills(f.d / 6.1, seed, 2) * k * 0.8, f.at[2] + hills(f.d / 4.9, seed, 3) * k]
  }
  const long = all, n = Math.max(2, Math.round(long * 2)), out: Bit[] = []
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
/** Out of the fork, or out of another limb so many metres from its beginning. */
const limb = (id: string, at: readonly V3[], r: readonly number[], calm = 1): Limb => ({ id, at: [axis(FORK - 3.4), K, ...at], r: [r[0]! * 1.05, ...r], calm })
const off = (from: Limb, d: number, id: string, at: readonly V3[], r: readonly number[]): Limb => ({ id, at: [bitAt(from, d - 2).at, bitAt(from, d).at, ...at], r: [r[0]! * 0.9, ...r] })
/** The great limb: the swing hangs from it, and its end is so heavy that somebody has put a pole under it. */
export const GREAT = limb('great', [[-193, 71.5, -28.4], [-199.2, 80.4, -24.6], [-206.2, 86, -19.7], [-213, 87, -13.8], [-219.4, 85.6, -8.6], [-226, 80.8, -4.6], [-231.4, 73.5, -2.2]], [2, 1.75, 1.45, 1.22, 1.05, 0.8, 0.42, 0.12], 0.5)
/** Towards the valley. Its last metres are a twig that gives, and at the end of that hangs the bell. */
export const BELL = limb('bell', [[-183, 65.8, -26.6], [-176.6, 68.8, -20.8], [-170, 72.2, -15], [-164.4, 74.8, -9.8], [-159.6, 76.6, -5.2], [-154.6, 77, -0.6]], [1.9, 1.6, 1.25, 1.02, 0.8, 0.5, 0.22], 0.25)
/** So many metres before its end it begins to give. */
export const GIVES = 13
/** Low, to the east: the hut's washing line is tied to its end. */
export const LOW: Limb = { id: 'low', at: [axis(FORK - 3), [-186.2, 62.8, -31.9], [-179, 65.7, -31.2], [-168, 66.2, -28.2], [-156, 64.4, -24.4], [-147, 62.7, -21.8], [-140, 62, -20]], r: [1.7, 1.65, 1.35, 1.1, 0.85, 0.6, 0.36], calm: 0.4 }
export const LINE: V3 = [-140, 62, -20]
const NORTH = limb('north', [[-189.6, 73, -39], [-195, 84.6, -51], [-197, 93, -62], [-196, 92, -72]], [1.7, 1.4, 0.95, 0.55, 0.2])
const UP = limb('up', [[-186.4, 76, -31.4], [-184.6, 91, -30.6], [-187.6, 108, -28], [-186.4, 121, -27.4]], [2, 1.65, 1.1, 0.6, 0.16])
/** Those that only carry leaves. */
export const OTHERS: readonly Limb[] = [
  NORTH, UP,
  { id: 'west', at: [axis(11.4), axis(13), [-193.4, 64.5, -36.6], [-203, 77, -42], [-213.6, 83.6, -47.6], [-222, 77, -52], [-226, 65, -54.5]], r: [1.2, 1.35, 1.2, 0.95, 0.62, 0.34, 0.12] },
  off(NORTH, 11, 'north-east', [[-184, 82, -51], [-171.5, 89, -56], [-160, 88, -61], [-154, 81, -63.5]], [1.2, 1, 0.75, 0.42, 0.14]),
  off(GREAT, 10.5, 'south', [[-192, 87, -20], [-189, 97, -11.4], [-193.5, 100.6, 0.4]], [1.25, 1.05, 0.6, 0.16]),
  off(GREAT, 19, 'south-west', [[-207, 97.4, -26.4], [-214.4, 106, -24.8], [-222, 104, -24]], [1.05, 0.8, 0.42, 0.14]),
  off(UP, 12, 'east', [[-180, 87, -30], [-170, 95, -31.4], [-158, 97, -31], [-150, 91, -29.4]], [1.35, 1.15, 0.8, 0.45, 0.14]),
]
/** The bough over the end of that twig: from it hangs the bell, before the face of whoever has got there. */
export const OVER: Limb = { id: 'over', at: [bitAt(BELL, 33).at, bitAt(BELL, 35).at, [-165.4, 81, -12.4], [-161, 86.4, -8.2], [-155.8, 86, -2.4], [-153.4, 80.6, 0.5]], r: [0.6, 0.55, 0.42, 0.3, 0.2, 0.12], calm: 0.3 }
export const LIMBS: readonly Limb[] = [GREAT, BELL, LOW, OVER, ...OTHERS]

// ---- the swing

/** The way it flies, on the level, and to its right, which is the way its board lies. */
export const FLIES: V3 = unit([0.7, 0, 0.714])
export const ACROSS: V3 = cross(FLIES, [0, 1, 0])
export const ROPE = 39
/** Half of its board: along, up, across. */
export const BOARD: V3 = [1.75, 0.24, 4.6]
/** The point it turns about: the middle between its two ropes, under the great limb. */
export const PIVOT: V3 = [-206.4, 84.9, -19.5]
export const BOARD_Y = PIVOT[1] - ROPE
/** Where it hangs at an angle, forward above 0: the middle of its board, on top. */
export const swingAt = (a: number): V3 => add(add(PIVOT, FLIES, Math.sin(a) * ROPE), [0, 1, 0], -Math.cos(a) * ROPE)
/** The bank from which one gets onto it, trodden up to its edge by all who have; under the board their feet have dug a hollow. Metres that puts on the land. */
export function bank(x: number, z: number): number {
  const d = [x - PIVOT[0], z - PIVOT[2]] as const, u = d[0] * FLIES[0] + d[1] * FLIES[2], v = Math.abs(d[0] * ACROSS[0] + d[1] * ACROSS[2])
  return 1.95 * rise(-19, -4, u) * (1 - rise(-3.4, -1.4, u)) * (1 - rise(4.5, 10, v)) - 1.25 * Math.exp(-(((u - 1.5) / 5.5) ** 2) - (v / 5.5) ** 2)
}
/** Nothing grows where it flies: metres from a point to that, below 0 in it. */
export function offSwing(p: V3): number {
  const d = sub(p, PIVOT), u = dot(d, FLIES), v = Math.abs(dot(d, ACROSS)), far = Math.hypot(u, d[1])
  // At its back, high up, twigs hang into it: there he gets leaves in his face.
  const high = Math.atan2(Math.abs(u), -d[1]), most = u > 0 ? 82 * DEG : 47 * DEG
  return Math.max(v - 5.4, far - ROPE - 5.5, (high - most) * Math.max(far, 4))
}

// ---- the road round the trunk

/** A honeysuckle has gone round it since before anybody can remember, as thick as a leg by now and grown into its bark: its back is the way up. From where to where it goes round, in degrees, and how high its middle lies over the foot there. */
export const VINE = { from: 226, to: 226 + 838, low: -0.1, high: 18.3, thick: [0.86, 0.62] } as const
/** Its middle at so much of its length, 0 to 1; and how thick it is there. */
export function vineAt(u: number): { at: V3; r: number } {
  const round = VINE.from + (VINE.to - VINE.from) * u, h = VINE.low + (VINE.high - VINE.low) * u, r = VINE.thick[0] + (VINE.thick[1] - VINE.thick[0]) * u
  return { at: beside(h, round, girth(h) + r * 0.62 + 0.12 * Math.sin(u * 31)), r }
}
/** Its back. */
export const roadAt = (u: number): V3 => { const { at, r } = vineAt(u); return [at[0], at[1] + r, at[2]] }

/** The hollow at the foot of the trunk, and the hole over it where the owl sleeps: which way they look, how high, and half as wide and as high as they are. */
export const HOLLOW = { round: 176, h: 2.3, wide: 1.5, high: 3.1 } as const
export const HOLE = { round: 192, h: 11.2, wide: 1.5, high: 2.1 } as const
/** And a small one beside the hollow, where a branch has been, as high as his ears: through it one sees who is at home in there, and at night their lantern. */
export const PEEP = { round: 234, h: 5.05, wide: 1.02, high: 0.98 } as const
/** The room in the hollow: half as high and half as wide as it is, and how high its middle lies. It leans as the trunk does. (Upright in there it had come out through the wall, beside the door: a black hole with a torn edge, a hand's breadth from his face. Two art directors, 2027-01-02.) */
export const ROOM = { h: 2.3, high: 5, wide: 2.3 } as const

// ---- what people have left

/** The forked pole: its foot, and where the limb lies in it. */
export const POLE = { foot: [-219.6, 0, -6.6], top: [-216.6, 85.2, -10.9] } as const satisfies Record<string, V3>
/** A branch that a storm has broken off lies across the fork, long bare by now: from the low limb to the one with the bell one gets over on that. */
export const ACROSS_: readonly [from: V3, to: V3] = [topAt(LOW, 9), topAt(BELL, 12.4)]
/** The ladder leans on the great limb from behind, so that whoever comes along the path sees its rungs against the light: where on that limb, how far out its foot stands, half as wide as it is above and below, and how far it goes on over the limb, into the leaves. */
export const LADDER = { on: 16.5, out: -17, half: [2.4, 3.1], over: 5 } as const
/** Where whoever lets go of the swing at its highest comes down. */
export const BASKET: V3 = [-186.2, 0, 1.4]
/** The bee hives, on two beams, their boards to the sun. */
export const HIVES = { x: -161, z: 13, yaw: -70 * DEG } as const
export { add, clamp, cross, dot, mul, sub, unit, type V3 }
