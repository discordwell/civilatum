import { cross, dot, unit, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease } from '../../roll/math'
import type { Frame, V3 } from '../types'
import { relative } from './frame'

// From three quarters, which is how one sees him most, his nose lies before the eye that is farther off, and that eye looks past us: two black balls beside each other (an art director, 2026-12-31).
// So he is drawn as everybody draws a mouse from there: the farther eye turned to us, and his muzzle less turned than his head. From the front there is nothing of all this.

/** Middle and size of the farther eye, as it is drawn from there, and of his nose, seen from his head (draw/portrait.ts, draw/mien.ts `bead_`). */
export const EYE = { at: [0.484, 0.02, 0.305] as V3, r: 0.17 }, NOSE = { at: [0.858, -0.114, 0] as V3, r: 0.112 }
/** Fur there has to be between the two in the picture: a third of an eye. So far his nose goes for that at the most, to the side and down. */
const FUR = 0.12, MOST = { side: 0.2, down: 0.17 }
const RAD = Math.PI / 180
/** Degrees beside his nose from which on it begins, and at which it is all there; and those at which that eye goes behind his head, and nothing is left to be done. */
const FROM = [9, 26], TILL = [58, 78]

/** `far`: which eye is farther off, + the right one, and how much of the cheat there is; `side` and `down`: so far his muzzle goes. */
export interface Cheat { far: number; side: number; down: number }
export const HONEST: Cheat = { far: 0, side: 0, down: 0 }

/** The two axes of a picture taken from there: outwards, to the side of the farther eye, and up. */
export function picture(way: V3): { out: V3; up: V3 } {
  const right = unit(cross(WORLD.y, way)), up = cross(way, right)
  return { out: way[2] > 0 ? right : [-right[0], -right[1], -right[2]], up }
}

export function cheat(head: Frame, viewer: V3 | undefined): Cheat {
  if (!viewer) return HONEST
  const way = unit(relative(head, viewer)), aside = Math.atan2(Math.abs(way[2]), way[0]) / RAD
  const much = ease((aside - FROM[0]!) / (FROM[1]! - FROM[0]!)) * (1 - ease((aside - TILL[0]!) / (TILL[1]! - TILL[0]!)))
  // Straight from above or from below there is no side.
  if (much <= 0 || Math.abs(way[1]) > 0.94) return HONEST
  const far = way[2] > 0 ? -1 : 1, { out, up } = picture(way), eye: V3 = [EYE.at[0], EYE.at[1], EYE.at[2] * far]
  const off: V3 = [NOSE.at[0] - eye[0], NOSE.at[1] - eye[1], NOSE.at[2] - eye[2]]
  const x = dot(off, out), y = dot(off, up), room = EYE.r + NOSE.r + FUR
  if (Math.hypot(x, y) >= room && y < 0) return { far: far * much, side: 0, down: 0 }
  // First towards us, for there his face has room; and what is still missing then, down.
  const flat = Math.max(0.3, Math.abs(out[2])), side = clamp((room * 0.82 + x) / flat, 0, MOST.side), across = x - side * flat
  const down = clamp((y + Math.sqrt(Math.max(0, room * room - across * across))) / Math.max(0.5, up[1]), 0, MOST.down)
  return { far: far * much, side: -far * side * much, down: down * much }
}
