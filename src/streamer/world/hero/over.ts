import { clamp, ease, mix, wrap } from '../../roll/math'
import { pair, toward, type Pose } from '../../roll/pose'
import { T } from '../../roll/tuning'
import { turnSeen } from './rolls'
import type { V3, Wheel } from '../types'

// The gap comes round to his feet, on the alp: he steps over it. One foot stands on its edge, toes over the red rim, while the other reaches across, and for a moment he has both down with nothing in between; his head stays where it is, and it is
// his knees that go. He never leaves his cheese for it: with air under both feet he and it had parted (two art directors, 2027-01-01), and a clip is known by one such picture. On the island it is the hop of stride.ts.

/** Where the two footprints beside the gap are, in radians from its middle: the one he leaves has its heel at the edge, on the other he comes down with his toes over it. How far out to the side, in radii: there nobody has bitten into it
 * (draw/bites.ts). For how much of the step over it both feet are down, on either side of its middle; and how high a foot is on its way, in his own measure: running, and over the gap. */
export const STEPS = { heel: T.wedge + 0.055, toes: T.wedge + 0.1, out: 0.35, both: 0.09, runs: 0.16, over: 0.15 } as const
/** How he stands on the alp: his soles so far out to each side, in his own measure, and his belly so much higher over them than on the island; where he stands still one foot so many radians behind the other, or from the side his two legs are one: there one saw two feet stick out from under a ball, and not which of them carries it (an art director, 2027-01-01). */
export const STANDS = { apart: 0.34, higher: 0.11, behind: 0.34 } as const
/** A foot that is far behind him stands on its ball, heel up, or his own leg would hide his toes: from so many radians behind him on, in how many more, how steep, and where his ball is, before the middle of his sole. */
const BALL = { from: 0.28, in: 0.35, steep: 0.8, at: 0.1 } as const
/** How much so: `behind`, in radians. */
export const onBall = (behind: number): number => ease((behind - BALL.from) / BALL.in)
/** The middle of a sole that is tipped so far over its ball, and how steep it is then; `slope` is how the ground lies under it, its front up. */
export function tipped([x, y, z]: V3, slope: number, much: number): { at: V3; slope: number } {
  const to = slope - BALL.steep * much
  return { at: [x + BALL.at * (Math.cos(slope) - Math.cos(to)), y + BALL.at * (Math.sin(slope) - Math.sin(to)), z], slope: to }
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
/** Radians before and after the middle of the gap in which he is at it (the two long steps of `stride`). */
const REACH = Math.PI / 3

/** He hardly rolls, and the gap is just before him or behind him: he waits for it on the corner, one foot at the edge and the other a little behind it (`beside`), and not with one leg over nothing for as long as it takes (a stranger, 2027-01-01). Right over the middle he
 * does the splits, a foot on either edge. `a`: radians the middle of the gap is past the top. */
export function waits(a: number, v: number): { beside: number; splits: number } {
  const off = Math.abs(a), rests = 1 - ease((Math.abs(v) - 0.25) / 0.9), over = 1 - ease((off - 0.17) / 0.12)
  return { beside: rests * (1 - over) * ease((REACH - off) / 0.3), splits: rests * over }
}

/** How far he is with it: -1 it comes, 0 he stands over the middle of it, 1 it has gone by; null, it is somewhere else. */
export function overGap(r: Wheel): number | null {
  const along = wrap(turnSeen(r) - Math.PI) * (Math.sign(r.v) || 1) / REACH
  return r.air || r.whole || Math.abs(along) >= 1 ? null : along
}

/** How much he needs both feet for it, whatever else he would do with them: while there is no cheese under his middle, all. */
export const needs = (at: number): number => ease((T.wedge + 0.3 - Math.abs(at) * REACH) / 0.25)

/** What the rest of him does about it, when everything else has been settled. `mine`: metres in one of his own measure; `dips`: how far the place he stands on has sunk into the gap, in that measure. */
export function reaches(p: Pose, at: number, r: Wheel, mine: number, dips: number): void {
  const a = at * REACH * (Math.sign(r.v) || 1), { beside } = waits(a, r.v), corner = a < 0 ? a + STEPS.heel : a - STEPS.toes
  const wide = ease((at + 0.95) / 0.7) * (1 - ease((at - 0.2) / 0.7)) * (1 - beside)
  // He has come down on the other foot, and gives: five hundredths of a metre, for a sixth of a second however fast it goes.
  const since = ((at - STEPS.both) * REACH * r.radius) / Math.max(1.5, Math.abs(r.v)), gives = since > 0 ? Math.sin(Math.PI * clamp(since / 0.16)) * ease(Math.abs(r.v) / 2) : 0
  p.up += dips
  // Over his feet he is, where those wait.
  p.fore += (beside * 0.9 * r.radius * Math.sin(corner)) / mine
  p.up -= (beside * r.radius * (1 - Math.cos(corner))) / mine
  // (There he stretches his legs, or his belly lies before them for whoever looks up at him.)
  p.up += 0.28 * beside
  // The hips go down and he gets longer by as much: so the head stays level.
  p.up -= 0.17 * wide + (0.05 / mine) * gives
  p.coil = mix(p.coil, Math.min(p.coil, 0) - 0.3, wide) + 0.08 * gives
  p.roll -= 0.1 * wide
  // The tail goes up as his hips go down, and his paws are out to both sides, a little higher on the side of the foot that is in the air.
  p.lift += 0.55 * wide
  const first = ease((at + 0.9) / 0.3) * (1 - ease((at + 0.1) / 0.3)), then = ease((at - 0.05) / 0.3) * (1 - ease((at - 0.6) / 0.3))
  toward(p, 0.75 * wide, { hands: [[0.02, 0.06 + 0.22 * first - 0.1 * then, -0.98], [0.02, 0.06 + 0.22 * then - 0.1 * first, 0.98]] })
}

/** The foot that goes on ahead with the edge is the last one to let go, and before it does a paw is down there beside it (`at`: so far beyond the edge; `side`: in radii from the middle, on the red rim, or his own leg hides it): 60 ms at a trot, in radians of the turn from when to when. So nobody
 * has to guess what holds him while that foot is on its way back (an art director, 2027-01-01). Standing he needs none, and at a gallop nobody would see it. */
const PAW = { at: 0.3, side: 0.47, from: -0.36, to: 0.16, soft: 0.16, slow: 1.6, fast: 8 } as const
/** Where that paw lies, over the place he stands on and in his own measure, and how much it does. `eye`: whoever looks, round from where he goes: it is the paw on that side; from before him and from behind it would lie right before his leg, and the two were one. */
export function props(r: Wheel, mine: number, dips: number, eye: number): { paw: 0 | 1; at: V3; much: number } | null {
  if (r.air || r.whole || r.danger || r.v < PAW.slow || r.v > PAW.fast) return null
  const near = eye < 0 ? 1 : 0, a = wrap(turnSeen(r) - Math.PI), much = ease((a - PAW.from) / PAW.soft + 1) * (1 - ease((a - PAW.to) / PAW.soft)) * ease((Math.abs(Math.sin(eye)) - 0.45) / 0.25), to = a + T.wedge + PAW.at, radius = r.radius / mine
  return much > 0 ? { paw: near, at: [radius * Math.sin(to), radius * (Math.cos(to) - 1) + dips + 0.07, (near * 2 - 1) * PAW.side * radius], much } : null
}
