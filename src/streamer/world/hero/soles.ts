import { atIn, cross, dot, len, sub, unit, WORLD } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import type { Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'
import { headOn } from './frame'
import { kneesOf } from './rig'
import { slowly } from './springs'

// How his feet are on his cheese on the alp, where that is whole and round (MapDef.round): he walks on it as on any round thing (stride.ts), one foot down while the other goes on. On the island it has a gap, over which he hops.

/** How high a foot is on its way, in his own measure. */
export const RUNS = 0.16
/** How he stands on the alp: his soles so far out to each side, in his own measure, and his belly so much higher over them than on the island; where he stands still one foot so many radians behind the other, or from the side his two legs are one: there one saw two feet stick out from under a ball, and not which of them carries it (an art director, 2027-01-01). */
export const STANDS = { apart: 0.34, higher: 0.11, behind: 0.34 } as const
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
