import { add, cross, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { fill } from '../../places/plate/shape'
import { STUFF } from '../../types'
import { arrowIn, SHAPE, TALL } from './arrow'

// The arrow lying on the air, its white side up, as large as somebody needs it to stand on: isle/finale rides on it.

/** `at` is the middle of its back. It points along `yaw`, its tip up by `pitch`, its right side down by `roll`. */
export interface Deck { at: V3; yaw: number; pitch: number; roll: number; size: number; press: number }

/** Its outline is not the same on both sides: so far round, as cosine and sine, is the line from its tip to its tail. */
const C = 0.9198, S = 0.3923
/** At a size of 1, in metres: from the middle of its back to its tip, half of what is there to both sides, and how thick it is. */
export const DECK = { tip: TALL * 0.495, half: TALL * 0.2, thick: 0.5 } as const

/** x the way it points, y out of its back, z to its right. */
export const deckFrame = ({ at, yaw, pitch, roll }: Deck): Frame => turned(at, yaw, roll, pitch)
export const tipOf = (d: Deck): V3 => add(d.at, deckFrame(d).x, DECK.tip * d.size)
/** Where one stands on it, so far before its middle and to its right. */
export function onDeck(d: Deck, ahead: number, right: number): V3 {
  const f = deckFrame(d)
  return add(add(f.o, f.x, ahead), f.z, right)
}
/** The same as arrow.ts wants it: its tip in the origin, x out of its face. */
function outlined(d: Deck): Frame {
  const f = deckFrame(d), y = add(mul(f.x, C), f.z, S)
  return { o: add(add(f.o, f.x, DECK.tip * d.size), f.y, (-DECK.thick / 2) * d.size), x: f.y, y, z: cross(f.y, y) }
}
export const drawDeck = (s: Sink, d: Deck): void => arrowIn(s, outlined(d), d)

/** Its shadow, straight under it; `high` is the ground there. */
export function deckShadow(s: Sink, d: Deck, high: (x: number, z: number) => number, tint: RGB): void {
  const f = outlined({ ...d, pitch: 0, roll: 0 }), tris = fill(SHAPE)
  s.room(tris.length)
  for (const [across, up] of tris) {
    const [x, , z] = add(add(f.o, f.y, up * d.size), f.z, -across * d.size)
    s.corner(x, high(x, z) + 0.08, z, 0, 1, 0, tint, STUFF.cutting)
  }
}
