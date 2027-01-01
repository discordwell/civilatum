import { clamp, ease, mix, wrap } from '../../roll/math'
import { pair, toward, type Pose } from '../../roll/pose'
import { T } from '../../roll/tuning'
import { age } from './leaps'
import { turnSeen } from './rolls'
import type { State, Wheel } from '../types'

// The gap comes round to his feet, on the alp: he crouches on its edge with both of them, springs, pulls them up, reaches for the edge that comes, and stands on it with his toes out over the red rim. Each of these is a picture of its
// own, and all of it together takes a quarter of a second. Higher than a tenth of the wheel he never is: with air under him he and his cheese have parted (an art director, 2027-01-01). On the island it is the hop of stride.ts.

/** Seconds he crouches, half of those he is in the air, and those in which his knees take it up again. */
const TAKES = { crouch: 0.09, air: 0.09, soaks: 0.11 } as const
/** Slower than so many m/s he balances across the gap and does not hop; so many more, and he does. However slowly he goes: nearer to its edge than so many radians before the middle of the gap he does not stay. */
const FROM = 1.2, OVER = 0.8, STAYS = 0.28
/** In metres: how high his feet go, and he. How far from the middle of the gap the first and the second foot stand on either side of it, in radians; and how far out to each side, in radii. */
const HIGH = { feet: 0.2, he: 0.15 } as const, EDGE = [T.wedge + 0.1, T.wedge + 0.27] as const, WIDE = { stands: 0.35, tucks: 0.2 } as const

export interface Skip {
  /** How much of all this there is, 0 to 1. */
  much: number
  way: number
  /** How far the middle of the gap is past the top, the way it goes; and half of that in which he is in the air. */
  along: number
  half: number
  /** How much of its height there is: deep in a bend he keeps close to his cheese, or he is beside it. */
  high: number
  /** How deep he crouches, how far he is through the air (0: not yet, 1: down again), and how deep his knees go as he lands: 0 to 1. */
  crouch: number
  through: number
  soaks: number
}
export function skipOf(s: State, r: Wheel): Skip | null {
  const v = Math.abs(r.v)
  if (r.air || r.whole || s.gifts?.in || v < FROM) return null
  const way = Math.sign(r.v), along = wrap(turnSeen(r) - Math.PI) * way, quick = v / r.radius
  const half = Math.min(1.3, Math.max(STAYS, TAKES.air * quick)), before = Math.min(0.9, TAKES.crouch * quick), after = Math.min(0.9, TAKES.soaks * quick)
  const comes = (along + half + before) / before, goes = (along - half) / after
  // Just down from a jump his own weight holds him, and nearly over he has other things to do.
  const sticks = 1 - ease((age(s, 'land') - 12) / 8)
  const much = ease(comes / 0.5) * (1 - ease((goes - 0.4) / 0.9)) * ease((v - FROM) / OVER) * (1 - sticks) * (1 - ease(r.danger * 5))
  if (much <= 0) return null
  return {
    much, way, along, half, high: 1 - 0.7 * ease((Math.abs(r.lean) - 0.12) / 0.25), through: clamp((along / half + 1) / 2),
    crouch: comes < 1 ? ease(comes / 0.6) * (1 - 0.55 * ease((comes - 0.75) / 0.25)) : 0.45 * (1 - ease((along + half) / (half * 0.35))),
    soaks: goes > 0 ? ease(goes / 0.3 + 0.35) * (1 - ease((goes - 0.35) / 0.65)) : 0,
  }
}

/** Where the one foot (0) or the other is: how far round the wheel from straight up the way it goes, how high over the rind in metres, how far out in radii, and how far its toes point up. */
export function footOver({ along, half, through, high }: Skip, i: 0 | 1): { round: number; high: number; out: number; toes: number } {
  // The one that leaves last stands nearer to the edge, and the other one is down first.
  const from = EDGE[i ? 0 : 1], to = EDGE[i]
  if (!through) return { round: along + from, high: 0, out: WIDE.stands, toes: 0 }
  if (through === 1) return { round: along - to, high: 0, out: WIDE.stands, toes: 0 }
  const u = clamp(i ? through * 1.15 - 0.15 : through * 1.15), up = Math.sin(Math.PI * u ** 0.85)
  return {
    round: mix(from - half, half - to, ease(u)), high: HIGH.feet * high * up * (i ? 1 : 0.9), out: mix(WIDE.stands, WIDE.tucks, up),
    // They hang as they leave, and come down heel first.
    toes: -0.75 * between(u, 0.12) + 0.5 * between(u, 0.72),
  }
}
const between = (u: number, mid: number): number => Math.max(0, 1 - Math.abs(u - mid) / 0.28)

/** What the rest of him does about it, when everything else has been settled. `mine`: metres in one of his own measure; `dips`: how far the place he stands on has sunk into the gap. */
export function springs(p: Pose, { much, crouch, through, soaks, high }: Skip, mine: number, dips: number): void {
  const air = 4 * through * (1 - through), reaches = ease((through - 0.45) / 0.3) * (through < 1 ? 1 : 1 - soaks)
  p.up += much * ((HIGH.he / mine) * high * air + dips - 0.1 * crouch - 0.1 * soaks)
  p.coil = mix(p.coil, clamp(Math.max(p.coil, 0.5 * crouch, 0.25 * air, 0.45 * soaks)), much)
  p.roll += much * (-0.08 * crouch + 0.08 * air - 0.04 * soaks)
  // His paws go back as he crouches, up as he springs, and out to both sides as he comes down.
  const some = 0.7 * much
  toward(p, some * crouch, { hands: pair(-0.3, -0.3, 0.72) })
  toward(p, some * air * (1 - reaches), { hands: pair(0.3, 0.3, 0.86) })
  toward(p, some * Math.max(reaches, soaks), { hands: pair(0.06, 0.1 + 0.16 * air, 1.06) })
}
