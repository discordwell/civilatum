import { add, cross, mix3, mul, smooth, turned } from '../../../deadwatch/ending/mesh'
import { between, pair, standing, toward, type Pose } from '../../../roll/pose'
import { FACES, turnsInto } from '../../hero/faces'
import { clamp } from '../../ride/tuning'
import type { Frame, Spot, V3 } from '../../types'

// Who sits there among the cheeses, and how he gets up (wake.ts says when): in a row in which a laughing mouse is printed on every one he sleeps sitting before his own, his head where its picture is. He looks at the one beside him, and at the other one,
// yawns as they laugh, head back and a paw at his mouth, and for as long as that lasts there is no telling which of them is the picture. Then he hops down and calls his cheese, as one calls a dog; it waddles after him with his helmet on it, drops, and the helmet comes down on his head.
// All of it is worked out from the tick, so a film shows the same again.

/** Ticks since the game began. One sees something; the bubble at his nose bursts, and he opens his eyes; looks at the one beside him, at the other one, at you; yawns; gets on his feet; hops; is down, and calls his cheese; it sets out after him; steps off the shelf; is down; his helmet is on his head; he has
 * pushed it up; crouches; is off the ground; is up on it; rolls off; and stands in the aisle. */
export const T = { dark: 12, light: 66, eyes: 128, left: 152, right: 177, you: 201, yawns: 212, up: 274, hops: 292, lands: 312, walks: 332, drops: 386, down: 408, lid: 444, sees: 461, turns: 471, leaps: 485, stands: 509, goes: 526, there: 614 } as const
/** Metres out from where it stands on the shelf to where it comes down, and to the edge between the two; and a step of it takes so many ticks. */
const OUT = { all: 3.3, edge: 1.75 } as const
export const STEP = 18
/** Half as thick as his cheese is, and so far it leans back against the rail as long as somebody leans on it: as those beside it (alp/places/yard/cheeses.ts). */
const HALF = 0.485, LEANS = 0.11
/** As large as he is on his cheese, he is on the ground too. */
export const TALL = 1.25
const SIZE = 0.65 * TALL
const ease = (t: number, from: number, to: number): number => smooth((t - from) / (to - from))
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u

/** His place on the shelf; and how high the floor before it is. */
export interface Bed extends Spot { floor: number }
/** So many metres out from it, so high over the shelf, and so far along it, to the left of whoever looks at it. */
export const from = ({ at, yaw }: Bed, [out, up, along]: V3): V3 => [at[0] + Math.cos(yaw) * out + Math.sin(yaw) * along, at[1] + up, at[2] - Math.sin(yaw) * out + Math.cos(yaw) * along]

/** Where his cheese stands, how far it leans back, how far it is turned to a side and rolled as it waddles, as somebody goes who wears one. */
export interface Stands { at: V3; leans: number; turns: number; rolls: number }
export function cheese(bed: Bed, t: number): Stands {
  const n = (T.drops - T.walks) / STEP, k = clamp((t - T.walks) / STEP, 0, n), i = Math.min(n - 1, Math.floor(k)), u = k - i, goes = t >= T.walks && t < T.drops
  const d = clamp((t - T.drops) / (T.down - T.drops)), out = t < T.drops ? (OUT.edge * (i + (goes ? smooth((u - 0.2) / 0.6) : 0))) / n : lerp(OUT.edge, OUT.all, d), since = t - T.down
  const hop = goes ? 0.12 * Math.sin(Math.PI * u) : since > 0 ? 0.16 * Math.abs(Math.sin(since * 0.2)) * Math.exp(-since / 9) : 0, fell = bed.floor - bed.at[1], way = i % 2 ? 1 : -1
  return {
    at: from(bed, [out, fell * d * d + 2 * d * (1 - d) * 0.6 + hop, 0]),
    // He had been all that held it: as he gets up it nods, and stands.
    leans: LEANS * (1 - ease(t, T.up - 6, T.up + 12)) - 0.05 * between(t, T.up + 6, T.walks + 2, 8),
    turns: goes ? way * 0.24 * Math.sin(Math.PI * u) : 0,
    rolls: goes ? way * 0.2 * Math.sin(Math.PI * u) : since > 0 ? 0.13 * Math.sin(since * 0.24) * Math.exp(-since / 13) : 0,
  }
}
/** Its frame: x the way it rolls, y up, z out to whoever looks at the shelf. It leans back on its far edge. */
export function hubOf(bed: Bed, { at, leans, turns }: Stands): Frame {
  const yaw = bed.yaw + turns, out: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], [c, n] = [Math.cos(leans), Math.sin(leans)], y = add(mul(out, -n), [0, 1, 0], c), z = add(mul(out, c), [0, 1, 0], n), edge = Math.sign(leans) * HALF
  return { o: add(add(add(at, out, -edge), y, 1), z, edge), x: cross(y, z), y, z }
}

/** Where he is as long as he is not on it: his soles, or where he sits; x the way he faces. */
export function foot(bed: Bed, t: number): Frame {
  const sits: V3 = [1.02, 0, 0], edge: V3 = [1.16, 0, 0.1], down: V3 = [4.5, bed.floor - bed.at[1], 1.75], top: V3 = [OUT.all, down[1] + 2, 0]
  const u = clamp((t - T.hops) / (T.lands - T.hops)), v = clamp((t - T.leaps) / (T.stands - T.leaps))
  const at: V3 = t < T.hops ? mix3(sits, edge, ease(t, T.up, T.hops - 4)) : t < T.leaps ? add(mix3(edge, down, u), [0, 1, 0], 4 * u * (1 - u) * 0.75) : add(mix3(down, top, v), [0, 1, 0], 4 * v * (1 - v) * 0.95)
  // He startles at the thump behind him.
  const start = t >= T.down && t < T.down + 12 ? 0.16 * Math.sin((Math.PI * (t - T.down)) / 12) : 0
  // To his cheese, as he calls it; and then to us: now watch.
  const sees = 0.1 * between(t, T.lands - 4, T.walks + 20, 8) - 0.35 * ease(t, T.walks + 14, T.walks + 28) * (1 - ease(t, T.turns - 4, T.turns + 6))
  // He looks over his shoulder first, turns round to it, and comes down the way it will roll.
  const yaw = bed.yaw + lerp(sees, lerp(2.2, Math.PI / 2, ease(v, 0.1, 0.9)), ease(t, T.turns - 4, T.turns + 8))
  return turned(add(from(bed, at), [0, 1, 0], start), yaw)
}

/** His helmet, as long as it is not on his head: on his cheese, like on a bedpost, and then in the air. `head`: as it sits on him. */
export function lid(bed: Bed, t: number, head: Frame): Frame {
  if (t >= T.lid) return head
  const k = Math.hypot(...head.x), c = cheese(bed, Math.min(t, T.down)), hub = hubOf(bed, c), tips = Math.sin(c.rolls), y = add(mul(hub.y, Math.cos(c.rolls)), hub.x, tips), up = Math.max(0, t - T.down)
  const on: Frame = { o: add(hub.o, y, 0.83), x: mul(hub.z, k), y: mul(y, k), z: mul(cross(hub.z, y), k) }
  if (t <= T.down) return on
  // It had gone up with the thump, turns over once, and there he is.
  const u = up / (T.lid - T.down), a = 2 * Math.PI * smooth(u), o = add(mix3(on.o, head.o, u), [0, 1, 0], 4 * u * (1 - u) * 1.05), f = turned([0, 0, 0], lerp(bed.yaw, Math.atan2(-head.x[2], head.x[0]), u)), [ca, sa] = [Math.cos(a), Math.sin(a)]
  return { o, x: mul(add(mul(f.x, ca), f.y, -sa), k), y: mul(add(mul(f.y, ca), f.x, sa), k), z: mul(f.z, k) }
}

const pulse = (t: number, at: number, long: number): number => (t > at && t < at + long ? Math.sin((Math.PI * (t - at)) / long) : 0)
/** `tick`: the clock of the world, for his breath goes on while the page makes him wait (cheese/alp/game.ts, NAP). */
export function pose(t: number, tick: number): Pose {
  const p = standing(), breath = Math.sin(tick * 0.055), sleeps = 1 - ease(t, T.eyes, T.eyes + 24)
  // Sitting: his back on his cheese, his soles to us, both paws on his belly.
  const lap: Pose['hands'] = [[0.5, -0.16 + 0.03 * breath, -0.13], [0.52, -0.2 + 0.03 * breath, 0.15]]
  Object.assign(p, { ...FACES.calm, up: 0.57 + 0.012 * breath, yaw: 0, hips: 0, turn: 0, nod: 0.2, roll: 0.1, coil: 0.16 + 0.05 * breath, feet: pair(0.78, 0.2, 0.44), toes: [1.2 + 0.1 * Math.sin(tick * 0.05), 1.2], hands: lap, arms: 0.95, curl: 0.9, lift: -0.2, wag: 0.1, gaze: [6, 0.9, 0], you: 0, mine: 1 } satisfies Partial<Pose>)
  // He sleeps as they laugh on their labels (draw/alp/label.ts): his head to that side, and his mouth open.
  toward(p, sleeps, { shut: 1, low: 0.35, arch: 0.1, mouth: 0.28 + 0.06 * breath, smile: -0.5, yaw: -0.12, turn: -0.3, nod: 0.3, cock: 0.16, ears: -0.15, droop: 0.25 })
  // Half open; again; and then they are open.
  const opens = ease(t, T.eyes, T.eyes + 10) * 0.45 + ease(t, T.eyes + 20, T.eyes + 27) * 0.55
  if (t >= T.eyes) p.shut = clamp(1 - opens + pulse(t, T.eyes + 11, 9))
  // That one is laughing. So is that one. You see?
  const left = between(t, T.left, T.right + 2, 7), right = between(t, T.right, T.you + 2, 7), eyes = (at: number): number => ease(t, at - 7, at - 2)
  toward(p, eyes(T.left) * (1 - ease(t, T.right - 7, T.right - 2)), { gaze: [1.2, 1, -6] })
  toward(p, eyes(T.right) * (1 - ease(t, T.you - 7, T.you - 2)), { gaze: [1.2, 1, 6] })
  toward(p, left, { ...FACES.wonders, mouth: 0, turn: 0.72, yaw: 0.14, nod: 0.06, cock: 0.06, ears: 0.35 })
  toward(p, right, { ...FACES.unsure, turn: -0.72, yaw: -0.14, nod: 0.06, cock: -0.06, ears: 0.35 })
  toward(p, between(t, T.you, T.yawns + 4, 6), { ...FACES.unsure, turn: 0, nod: 0.1, cock: 0.14, ears: 0.1, you: 1, mine: 0 })
  // He yawns, and there are only laughing mice.
  const yawns = between(t, T.yawns, T.up - 4, 17), stretches = between(t, T.yawns + 30, T.up, 12)
  toward(p, yawns, { ...FACES.joy, shut: 1, mouth: 1, smile: 0.4, yaw: -0.2, turn: -0.36, nod: 0.42, cock: 0.08, you: 0, ears: 0.1, hands: [[0.84, 0.66, -0.5], lap[1]] })
  toward(p, stretches, { hands: [[0.05, 1.02, -1.02], [0.05, 1.08, 1]], arms: 1.2, splay: 1, toes: [0.7, 0.7], feet: pair(0.86, 0.22, 0.5), roll: 0.2 })
  if (t > T.yawns + 12) p.shut = Math.max(p.shut, 1 - ease(t, T.up - 5, T.up + 4))
  // On his feet, to the edge, and down.
  const stands = ease(t, T.up, T.up + 12), crouches = between(t, T.hops - 9, T.hops + 1, 5), flies = between(t, T.hops, T.lands, 4), lands = t >= T.lands ? Math.exp(-(t - T.lands) / 6) : 0
  toward(p, stands, { ...FACES.calm, ...standing(), yaw: 0.16, turn: 0.1, nod: 0.1, hands: pair(0.3, -0.1, 0.7), ears: 0.1, gaze: [3, -1, 0], you: 0, mine: 1 })
  toward(p, crouches, { ...FACES.aims, coil: 0.8, up: 0.42, roll: -0.35, hands: pair(-0.45, 0.1, 0.8), ears: -0.3, gaze: [3, -2, 0] })
  toward(p, flies, { ...FACES.hop, up: 0.7, roll: 0.05, hands: pair(0.1, 0.95, 1.1), feet: [[0.3, 0.3, -0.36], [-0.12, 0.34, 0.36]], toes: [0.5, -0.3], ears: 0.8, lift: 0.5, gaze: [3, -2, 0] })
  toward(p, lands, { coil: 0.75, up: 0.38, roll: -0.2, shut: 0.7, hands: pair(0.2, -0.15, 0.95), ears: -0.6 })
  if (t < T.lands) return p
  // Over his shoulder: come on, then. And it comes; he knows that, and looks at us. With each knock behind him his ears go up.
  const calls = between(t, T.lands + 5, T.walks + 18, 7), knocks = Math.max(...[1, 2, 3].map((i) => between(t, T.walks + i * STEP - 1, T.walks + i * STEP + 11, 4))), waits = ease(t, T.walks + 14, T.walks + 26)
  toward(p, waits, { ...FACES.proud, cock: 0.1, nod: 0.06, hands: pair(0.16, -0.22, 0.7), you: 1, mine: 0, ears: 0.1 })
  toward(p, calls, { ...FACES.glad, yaw: 0.3, turn: 0.78, nod: 0.04, gaze: [-1, 1.8, -5], ears: 0.5, hands: [[0.3, 0.75 + 0.28 * Math.sin((t - T.lands) * 0.5), -1.15], [0.2, -0.28, 0.62]], splay: 0.6, mouth: 0.15 + 0.75 * between(t, T.lands + 13, T.lands + 27, 3) })
  toward(p, knocks, { ears: 0.9, arch: 0.7 })
  const startles = ease(t, T.down - 1, T.down + 3)
  toward(p, startles, { ...FACES.alarm, wide: 1, mouth: 0.4, nod: 0.1, cock: 0, turn: 0, roll: 0.08, up: 0.6, hands: pair(0.2, 0.7, 1.1), splay: 1, ears: 1, lift: 0.9, curl: 0.1, you: 0.6, gaze: [6, 1, 0] })
  // Something yellow comes down from above.
  toward(p, ease(t, T.down + 8, T.down + 15), { gaze: [1.4, 9, 0], you: 0, nod: 0.5, hands: pair(0.3, 0.2, 1.05), mouth: 0.25 })
  if (t >= T.lid) {
    const k = t - T.lid, knock = Math.exp(-k / 3.4) * Math.cos(k * 0.62), pushes = ease(k, 6, T.sees - T.lid), rim = mix3([0.85, 0.57, 0.6], [0.62, 0.74, 0.76], pushes), glad = ease(t, T.sees - 3, T.sees + 4)
    toward(p, 1, { ...turnsInto(FACES.unsure, FACES.glad, glad), nod: 0.06 - 0.2 * knock, slip: lerp(-0.5, 0, pushes), up: 0.54 - 0.13 * knock, roll: 0, coil: 0.3 * Math.max(0, knock), ears: lerp(-0.6, 0.3, pushes), lift: 0.2, curl: 0.8, splay: 0.4, you: 1, mine: 0 })
    toward(p, ease(k, 2, 8) * (1 - ease(t, T.turns - 2, T.turns + 4)), { hands: pair(...rim), arms: 1.25 })
  }
  // And up.
  const ready = between(t, T.turns + 4, T.leaps + 1, 6), leaps = ease(t, T.leaps, T.leaps + 4), comes = ease(t, T.stands - 7, T.stands)
  toward(p, ready, { ...FACES.works, coil: 0.9, up: 0.4, roll: -0.4, nod: 0.3, hands: pair(-0.5, -0.05, 0.75), ears: -0.5, you: 0, gaze: [3, 3, 0], mine: 1 })
  toward(p, leaps, { ...FACES.hop, coil: 0, up: 0.76, roll: -0.1, nod: 0.1, hands: pair(0.3, 1, 1), feet: [[0.34, 0.4, -0.3], [-0.3, 0.2, 0.3]], toes: [0.4, -0.5], ears: -0.4, lift: -0.3, gaze: [2, 0, 0] })
  toward(p, comes, { ...FACES.glad, up: 0.54, hands: pair(0.1, 0.4, 1), feet: pair(0.05, 0.08, 0.34), toes: [0, 0], ears: 0.4, lift: 0.4 })
  return p
}

/** The bubble at his nose, as long as he sleeps: how large it is, in measures of his head, and since how many ticks it has burst (-1: not yet). It comes and goes with his breath, and grows once more than it should have. */
export function bubble(t: number, tick: number): { r: number; burst: number } | null {
  const ends = T.eyes - 5, burst = t - ends
  if (burst > 7) return null
  return { r: lerp(0.2 + 0.09 * Math.sin(tick * 0.055), 0.42, ease(t, ends - 26, ends)), burst: Math.max(-1, Math.floor(burst)) }
}

/** Where one looks at it from, and at what: metres out, over the shelf and along it, as `from` has them; and how wide. */
interface Look { at: V3; aim: V3; wide: number; /** From when on it is all there is, and for how long it has been on its way. */ by: number; in: number }
const LOOKS: readonly Look[] = [
  // Along the row, one laughing mouse after the other, to the one that does not.
  { at: [5.5, 1.35, 10.2], aim: [0, 1.05, 9.2], wide: 0.68, by: 0, in: 1 }, { at: [5.6, 0.8, 0.45], aim: [0.2, 1.1, -0.05], wide: 0.68, by: T.eyes + 8, in: T.eyes + 12 }, { at: [5.5, 0.78, 0.25], aim: [0.3, 1.1, -0.02], wide: 0.66, by: T.yawns + 20, in: 120 },
  { at: [9.4, 0.5, 1.9], aim: [3, -0.15, 0.95], wide: 0.66, by: T.lands + 8, in: 44 }, { at: [9.6, 0.75, 2.2], aim: [3.4, 0.4, 0.6], wide: 0.82, by: T.leaps + 3, in: 30 }, { at: [9.2, 1.1, 2.3], aim: [3.5, 0.75, 0.3], wide: 0.78, by: T.stands + 10, in: 26 },
]
/** As far as he is with it. Upright there is no room beside him: from farther off one sees at least half of who sits there. */
export function looks(bed: Bed, t: number, shape: number): { at: V3; aim: V3; wide: number } {
  let { at, aim, wide } = LOOKS[0]!
  for (const l of LOOKS.slice(1)) { const u = ease(t, l.by - l.in, l.by); [at, aim, wide] = [mix3(at, l.at, u), mix3(aim, l.aim, u), lerp(wide, l.wide, u)] }
  const far = shape > 1.2 ? 1 : 1.5
  return { at: from(bed, add(aim, [at[0] - aim[0], at[1] - aim[1], at[2] - aim[2]], far)), aim: from(bed, aim), wide: wide * (shape > 1.2 ? 1 : 1.2) }
}
