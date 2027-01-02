import { atIn, cross, dot, len, sub, unit, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import type { Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3, Wheel } from '../types'
import { headOn, size } from './frame'
import { age } from './leaps'
import { kneesOf } from './rig'
import { grown } from './splat'
import { slowly } from './springs'

// How his feet are on his cheese on the alp, where that is whole and round (MapDef.round): he walks on it as on any round thing, one foot down while the other goes on. On the island it has a gap, over which he hops (stride.ts).

/** How he stands on the alp: the middle of his soles so far out to each side, in his own measure, all of them on the tread (farther out one lay on the shoulder of the wax, and from above it stood on the label; an art director, 2027-01-02), and his belly so much higher over them than on the island; where he
 * stands still one foot so many radians behind the other, or from the side his two legs are one: there one saw two feet stick out from under a ball, and not which of them carries it (an art director, 2027-01-01). */
export const STANDS = { apart: 0.24, higher: 0.11, behind: 0.34 } as const
/** His gait. Slow, a turn of the wheel has sixteen steps, and from so many metres a second on (`from`) eight: one stands where it was put down and goes with the wax, the other one swings for `swings` seconds, or as much as `least` of the step, and is `high` then, in his own measure, soon after it has left: planted or clearly up, and never almost. */
const WALKS = { short: 16, long: 8, from: 1.7, swings: 0.24, least: 0.85, high: 0.27, stands: 0.5 } as const
/** More than six steps a second nobody can follow, and he ran in one and the same pose for eight tenths of a second (an art director, 2027-01-02): from so many m/s on (`from`) he lets the wax go by under both his soles for two of the eight steps, low, a fifth of a second or so, and then runs the rest; where that would be over too soon, for four of them (`longer`). It begins when the tab has slapped the ground. */
const SLIDES = { from: 3.8, longer: 8.6, within: 0.12 } as const

/** Where he is in his gait: how far over in this step, which foot it is that stands, how far in a slide he is, 0 to 1, or -1; and how far round his wheel is. */
export interface Gait { u: number; stands: 0 | 1; slides: number; fast: number; round: number }
interface Foot { angle: number; high: number }
const rest = (a: number, by: number): number => ((a % by) + by) % by

/** Both his feet on a wheel that has turned so far: radians from its top, + ahead, and how high, 0 to 1. Through the first `slid` steps of a turn he slides: an even number, or he would begin to run on the wrong foot. */
function feetOn(turn: number, steps: number, swings: number, slid: 0 | 2 | 4): { feet: [Foot, Foot]; gait: Omit<Gait, 'fast' | 'round'> } {
  const step = (2 * Math.PI) / steps, at = turn / step, j = Math.floor(at), u = at - j, stands = rest(j, 2) as 0 | 1, now = rest(j, steps), feet: [Foot, Foot] = [{ angle: 0, high: 0 }, { angle: 0, high: 0 }]
  if (now < slid) {
    // The wax goes, and they stay: where the last step has left them.
    feet[0].angle = -0.5 * step
    feet[1].angle = 0.5 * step
    return { feet, gait: { u, stands, slides: (now + u) / slid } }
  }
  const v = clamp((u - (1 - swings) / 2) / swings)
  feet[stands].angle = (u - 0.5) * step
  feet[1 - stands]!.angle = mix(u + 0.5, u - 1.5, ease(v)) * step
  feet[1 - stands]!.high = Math.sqrt(Math.max(0, Math.sin(Math.PI * v)))
  return { feet, gait: { u, stands, slides: -1 } }
}

/** So fast he rolls, and that is what he does with his feet; and all of him goes with them. `v`: metres a second over what carries him. */
export function paces(p: Pose, s: State, r: Wheel, t: number, backwards: boolean): Gait {
  const v = Math.abs(r.v), pace = clamp(v / 1.8), push = clamp((9 - v) / 5), radius = r.radius / (size * grown(s)), steps = v < WALKS.from ? WALKS.short : WALKS.long
  const takes = ((2 * Math.PI) / steps) * (r.radius / Math.max(v, 0.01)), swings = clamp(WALKS.swings / takes, steps === WALKS.long ? WALKS.least : 0.05, 1)
  const fast = ease((v - SLIDES.from) / SLIDES.within), slid = v < SLIDES.from ? 0 : v < SLIDES.longer ? 2 : 4
  const { feet, gait } = feetOn(r.turn, steps, swings, slid)
  // Just down from a jump his own weight holds him, and all but over the one foot that is not thrown out stays down.
  const sticks = r.air ? 0 : 1 - ease((age(s, 'land') - 12) / 8), goes = clamp(v / WALKS.stands), lifts = goes * (1 - sticks) * (1 - ease(r.danger * 7)), way = backwards ? -1 : 1
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1, { angle: to, high: up } = feet[i], angle = to * goes * way + STANDS.behind * 0.5 * side * (1 - goes), high = up * lifts, lift = 0.067 + high * WALKS.high
    p.feet[i] = [radius * Math.sin(angle) + lift * Math.sin(angle), radius * (Math.cos(angle) - 1) + lift * Math.cos(angle), side * STANDS.apart]
    p.toes[i] = -angle - high * 0.53
    const swing = clamp(angle, -0.4, 0.4)
    p.hands[i] = [0.16 - swing * 1.1, -0.1 - swing * 0.5, side * 0.7]
    ;(p.bears ??= [0, 0])[i] = clamp(1 - high * 4)
  }
  p.up += 0.04 * Math.sin(t * 4) + STANDS.higher + 0.09 * (1 - pace) + (gait.slides < 0 ? 0.15 * pace * Math.sin(Math.PI * gait.u) : 0)
  p.roll = -pace * (0.21 + push * 0.11)
  p.fore = 0.1 * pace
  p.nod = 0.1 - p.roll
  // They flap in his run, once for every two steps; the faster, the flatter the wind has them.
  p.ears = pace * (0.28 * Math.sin((gait.stands + gait.u) * Math.PI + 0.8) * clamp((13 - v) / 5) - 0.05)
  p.curl = 0.77 - 0.21 * pace
  p.wag = 0.4 + 0.26 * pace
  return { ...gait, fast, round: r.turn / (2 * Math.PI) }
}
/** What the rest of him does with that: low over both feet while the wax goes by, in his knees and nowhere else (pressed together, his face came down over his near arm, and that went down over the label), his tail thrown up, and up again into the next steps; and with every step from one foot to the other, arms against legs.
 * `much`: 0 where something else has him. */
const GOES = { low: 0.32, arms: 0.12, tail: 0.5, side: 0.085, beats: 0.2, /** And once in a turn of the wheel, broadly, for six steps a second are too quick for his arms: one up and the other down, and his hips to that side. */ swings: 0.34, sways: 0.1 } as const
export function carried(p: Pose, { u, stands, slides, fast, round }: Gait, v: number, much: number): void {
  const pace = clamp(Math.abs(v) / 1.8) * much, low = slides < 0 ? 0 : ease(slides / 0.3) * ease((1 - slides) / 0.4) * fast * much, beat = slides < 0 ? Math.sin(Math.PI * u) * (stands ? 1 : -1) * pace : 0
  p.up -= GOES.low * low
  // (The wind has his arms behind him then: swung down there as well one saw a hand without its arm.)
  const swing = pace * (1 - ease((Math.abs(v) - 7.5) / 3)) * Math.sin(2 * Math.PI * (round - 0.25))
  p.side += GOES.side * beat + GOES.sways * swing
  p.cock -= 0.5 * GOES.sways * swing
  p.lift += GOES.tail * low
  p.ears += 0.35 * low
  p.splay = Math.max(p.splay, low)
  p.hands = p.hands.map(([x, y, z], i): V3 => [x, y + GOES.arms * low + (GOES.beats * beat + GOES.swings * swing) * (i ? -1 : 1), z * (1 + 0.1 * low)]) as Pose['hands']
}

/** His hips go a part of the way his chest goes, and so does each foot, on its own spot: with both feet straight on and his chest to us he stood there screwed together, one thigh before the other. */
const TURNS = { goes: 0.75, most: 0.85 } as const
export function turnsOut(p: Pose): void {
  // (Astride in the water, a leg down on either side, he would have them in the cheese.)
  if (Math.min(p.feet[0][1], p.feet[1][1]) < -0.15) return
  const a = clamp(TURNS.goes * p.yaw, -TURNS.most, TURNS.most) * (1 - clamp(Math.abs(p.hips) * 3)), [c, n] = [Math.cos(a), Math.sin(a)]
  p.hips += a
  p.feet = p.feet.map(([x, y, z]): V3 => [x * c - z * n, y, z * c + x * n]) as Pose['feet']
}

/** So much of his belly one sees between his chin and a knee that is before it, in his own measure; and by how much he stands up for it, at the most, and how far he lifts his head. */
const FREE = { chin: 0.42, most: 0.36, up: 0.85, nod: 0.55, goes: 0.025 } as const
/** Seen from before, his knee came up under his chin while he looked down, and a leg grew out of his mouth (two art directors, 2027-01-02). Then he makes himself taller, as far as it takes, and no more when it has gone by. */
export function freesChin(out: Sink, s: State, p: Pose, foot: Frame, at: V3): void {
  const body = bodyOf(foot, p), size = len(body.x), chin = atIn(headOn(foot, p), [0.3, -0.56, 0]), to = unit(sub(at, chin)), right = unit(cross(WORLD.y, to)), up = cross(to, right)
  const lacks = kneesOf(p, foot, body).map((knee) => {
    const way = sub(chin, knee), [aside, over, behind] = [right, up, to].map((v) => dot(way, v) / size) as [number, number, number]
    return clamp((0.62 - Math.abs(aside)) / 0.2) * clamp((1.4 - behind) / 0.4) * clamp(FREE.chin - over, 0, FREE.most)
  })
  const much = slowly(out, s, 'chin', Math.max(...lacks), FREE.goes)
  p.up += FREE.up * much
  p.nod += FREE.nod * much
}
