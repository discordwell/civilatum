import type { Seen } from '../isle/arrive'
import type { Shot, State, V3, World } from '../types'

// Where there is room on the picture for something with words on it.

export interface Box { x: number; y: number; w: number; h: number }
/** Below this height a picture is a tile, and nothing is written over it. */
export const TILE = 300

export const lap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/** The streamer's face lies over the lower right corner of a picture as big as the game's window. */
export const faceOf = ({ w, h }: Shot): Box => ({ x: w * 0.7875, y: h * 0.533, w: w * 0.2125, h: h * 0.467 })

/** The card with the name of the place he has just come to (isle/arrive.tsx), as long as it is there. */
export function cardOf(seen: Seen, w: World, { w: wide, h }: Shot): Box | null {
  const file = seen.card && w.map.places.find((p) => p.id === seen.card!.place)?.file
  if (!file) return null
  const type = Math.max(15, Math.min(27, wide * 0.025)), long = (file.length * 0.49 + 1.7) * type + 46
  return { x: (wide - long) / 2, y: h * 0.07 - 4, w: long, h: type * 1.4 + 30 }
}
/** He and what he rides, as a box on the picture; null when he is not in it. */
export function himOn(s: State, shot: Shot): Box | null {
  const at = s.fall?.him.at ?? s.ride.at
  const low = shot.see(at), high = shot.see([at[0], at[1] + (s.fall ? 1 : 3.4), at[2]])
  if (!low || !high) return null
  const tall = Math.max(24, low.y - high.y), wide = tall * (s.ride.kind === 'car' ? 1.3 : 0.7)
  return { x: low.x - wide / 2, y: high.y - tall * 0.06, w: wide, h: tall * 1.1 }
}
/** Does the way from one point to another go through it? */
export function across({ x, y, w, h }: Box, a: { x: number; y: number }, b: { x: number; y: number }): boolean {
  let [from, to] = [0, 1]
  for (const [p, d, low, high] of [[a.x, b.x - a.x, x, x + w], [a.y, b.y - a.y, y, y + h]] as const) {
    if (!d && (p < low || p > high)) return false
    if (!d) continue
    const [s, t] = [(low - p) / d, (high - p) / d]
    from = Math.max(from, Math.min(s, t))
    to = Math.min(to, Math.max(s, t))
  }
  return from < to
}
/** The way ahead of him on the picture: what he has to see. */
export function aheadOf(s: State, shot: Shot): Box | null {
  const { yaw, at, v } = s.ride
  const far = 9 + Math.abs(v) * 0.8
  const p = shot.see([at[0] + Math.cos(yaw) * far, at[1] + 1, at[2] - Math.sin(yaw) * far] as V3)
  return p && { x: p.x - shot.w * 0.09, y: p.y - shot.h * 0.12, w: shot.w * 0.18, h: shot.h * 0.2 }
}
