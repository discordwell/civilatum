// Where a word may stand on the picture of Big Cheese: what it must not lie on, and the place where it hides the least.
import { ASKS, OVER, overFace } from './aside'
import { FEET, SIZE } from './camera'
import { clamp } from './math'

export interface Box {
  x: number
  y: number
  w: number
  h: number
}
/** Where it is all drawn, and your face over it as it stands now, grown under a light or not. */
export interface Room {
  w: number
  h: number
  face: Box | null
}
const lap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/** Something that is to be seen, and how much it matters. */
export type Seen = readonly [box: Box, matters: number]

/** The height, B, your face, and what a viewer asks over it. */
export function always({ h, face }: Room): Seen[] {
  const seen: Seen[] = [
    [{ x: 0, y: 0, w: h * 0.36, h: h * 0.17 }, 8],
    [{ x: 0, y: h - 74, w: 176, h: 74 }, 12],
  ]
  if (face) seen.push([face, 8], [{ ...face, y: face.y - ASKS * face.h, h: ASKS * face.h }, 4])
  return seen
}

/** Where he sits when the eye has him again, his feet, and how high the picture is in metres: over your face, if need be. */
export function seat({ w, h, face }: Room): { x: number; y: number; size: number } {
  if (face && overFace({ face: { x: face.x / w, y: face.y / h, w: face.w / w, h: face.h / h } }))
    return { x: ((1 + OVER.x) / 2) * w, y: face.y - ASKS * face.h, size: OVER.size }
  return { x: ((1 + FEET.x) / 2) * w, y: ((1 - FEET.y) / 2) * h, size: SIZE.ride }
}

/**
 * The first of these places for the middle of a word where the least is hidden, all of it in the picture. `goes`: how far
 * it moves until it is gone. `now`: which of them it has, for it only changes if that is worth it.
 */
export function best(
  places: [x: number, y: number][],
  [w, h]: [number, number],
  room: Room,
  seen: Seen[],
  { goes = { x: 0, y: 0 }, now = -1 } = {},
) {
  let least = Infinity
  let found = { x: 0, y: 0, i: 0 }
  places.forEach(([px, py], i) => {
    const x = clamp(px, w / 2 + 6, Math.max(w / 2 + 6, room.w - w / 2 - 6))
    const y = clamp(py, h / 2 + 6, room.h - h / 2 - 6)
    const [left, top] = [x - w / 2 + Math.min(0, goes.x), y - h / 2 + Math.min(0, goes.y)]
    const box = { x: left, y: top, w: w + Math.abs(goes.x), h: h + Math.abs(goes.y) }
    const hides = seen.reduce((sum, [b, matters]) => sum + (matters * lap(box, b)) / Math.min(w * h, b.w * b.h || 1), 0)
    const cost = hides + (i === now ? -0.4 : i * 0.03)
    if (cost < least) [least, found] = [cost, { x, y, i }]
  })
  return found
}
