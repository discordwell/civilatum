import { turned, within, type Frame } from '../../../deadwatch/ending/mesh'
import type { Carry, Gift, GiftKind, Shot, Sink, State, Strewn, V3, Wheel, World } from '../../types'

// What each of the six is, for whoever carries, throws and draws it (rules.ts, draw.ts). One file each.
//
// Its frame is the gap's: the axle in the origin, y out of the gap, z along the axle, x round the rim. At the top it stands upright and x is the way he goes; at
// the bottom it hangs, and x is the way he comes from. The two cut faces are where |x| = 0.677 y, the rim is 1 away, the sides are at z = 0.485 and -0.485.

/** How it is drawn. `down`: how far the gap still has to turn to be at the bottom, in radians, below 0 when it has been there. `high`: how high the axle is over the ground there. */
export interface Mood {
  t: number
  s: State
  g: Gift
  /** Null where it is not in the gap: lying about, or in the air. */
  stuck: { down: number; high: number; air: boolean; v: number } | null
  /** 1 while he is near, and it hopes. */
  glad: number
  shot?: Shot
}

export interface Kind {
  id: GiftKind
  /** What stands out of the gap: points [x, y] of its outline. The cheese goes up over them once a turn. */
  rim: readonly (readonly [number, number])[]
  /** How far out its lowest point is as it stands upright in the open, and where its middle is. */
  foot: number
  mid: number
  /** What is said once a turn in place of the thunk. */
  says: string
  /** Every tick while it sticks there; and once a turn, when it is at the bottom. */
  rides(g: Gift, s: State, w: World, r: Wheel, c: Carry): void
  round?(g: Gift, s: State, w: World, r: Wheel): void
  /** It sticks; and it has come out. */
  comes?(g: Gift, s: State, w: World, r: Wheel): void
  goes?(g: Gift, s: State, w: World, r: Wheel): void
  /** How it flies and lies once it is out, if not like a stone: true. And for how many ticks. */
  away?(o: Strewn, s: State, w: World): boolean
  lasts?: number
  draw(sink: Sink, f: Frame, m: Mood): void
  /** As it lies in the open, `f` the ground under it, x to whoever comes: left out, it stands upright and hops. */
  lies?(sink: Sink, f: Frame, m: Mood): void
}

export const bottom = (r: Wheel): number => -Math.atan2(Math.sin(r.turn), Math.cos(r.turn))
/** The gap's frame in the frame of a cheese that has already turned. */
export const gapIn = (cheese: Frame): Frame => within(cheese, turned([0, 0, 0], 0, 0, Math.PI))

/** How high the axle is while the gap is `down` radians from the bottom: over the rim, and over whatever stands out. */
export function axle(kind: Kind | null, down: number): number {
  let high = Math.cos(Math.max(0, GAP - Math.abs(down)))
  if (kind) for (const [x, y] of kind.rim) high = Math.max(high, Math.cos(down) * y + Math.sin(down) * x)
  return high
}
/** Half of the gap, in radians (roll/tuning.ts T.wedge). */
export const GAP = 0.595

/** Along the way he goes, and to his right. */
export const ways = (r: Wheel): { ahead: V3; right: V3 } => {
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
  return { ahead, right: [-ahead[2], 0, ahead[0]] }
}
