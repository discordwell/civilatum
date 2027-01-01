import type { State, V3, Weather } from '../../../types'
import { clamp } from '../../../land/noise'
import { AJAR, DOOR, DOOR_ID, ROOM, WIDE } from './plan'

/** Towards the sun as it stands for whoever is in the cellar: low, and nearly straight before the door. */
export const LOW: V3 = [0.19, 0.212, 1]
/** The light in the cellar: what comes in at the door, and next to nothing else. Over the last metres to the door it is already that of the morning outside, brighter than it is: his eyes are used to the dark. What hangs in the air shines only in the gap (`gapOf`): all round
 * the sun, as out of doors, it was a cloud before the shut leaf. */
export const DARK: Partial<Weather> = { sun: LOW, glow: [2.1, 1.78, 1.32], shade: [0.3, 0.33, 0.42], dust: 0.2 }
/** How much of that gets in, as a part of what comes through the open door: its leaf stands `a` radians away from shut (door.ts). */
export const letsIn = (a: number): number => (a > Math.PI / 2 ? 1 : Math.min(1, 1.06 - 0.96 * Math.cos(a)))
/**
 * The gap the light falls in through, as it stands in the inner face of the wall: from the edge of the leaf to the jamb, in metres of the map, how high, how soft its sides are, and how much of it one sees. Null: nobody is in there. The
 * painter draws what shines in the air (draw/alp/gap.ts); what it falls on is lit by the sun, as everywhere.
 */
export function gapOf(s: State): { from: number; to: number; high: number; soft: number; much: number } | null {
  const [x, y, z] = s.ride.at
  // From the yard it is a hole in the dark.
  if (x < ROOM.x0 || x > ROOM.x1 || y > ROOM.crown || z > DOOR.in + 6) return null
  const a = (s.cast[DOOR_ID] as { a: number } | undefined)?.a ?? AJAR, side = LOW[0] / LOW[2], deep = DOOR.out - DOOR.in
  // The edge of the leaf, and both go on to the west until they are in the room.
  const leaf = DOOR.from + 0.12 + WIDE * Math.cos(a) - (deep + 0.05 + WIDE * Math.sin(a)) * side, from = Math.max(DOOR.from, leaf), to = DOOR.to - 0.2 - deep * side
  if (to - from < 0.1) return null
  return { from, to, high: (DOOR.side + DOOR.top) / 2 - (deep * LOW[1]) / LOW[2], soft: Math.max(0.1, (to - from) * 0.12), much: clamp((DOOR.in + 6 - z) / 8) }
}
