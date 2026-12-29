import { COURSES, gapAt, width } from './course'
import type { Course, CourseId } from './types'

// flamingos: where an AI that was asked to test the climb has put them. Data, the same for every run.

export interface Bird {
  x: number
  /** Metres outwards, and over the way. */
  z: number
  y: number
  /** How big: 1 is as high as the mouse on his cheese. */
  size: number
  /** It stands in his way and flies off; the others only shake. */
  loose: boolean
}

function perched(c: Course): Bird[] {
  const birds: Bird[] = []
  const add = (x: number, z: number, y = 0, size = 0.8, loose = false) => birds.push({ x, z, y, size, loose })
  const thing = (x: number, room: number) =>
    c.things.some((t) => (t.kind === 'car' || t.kind === 'wagon' || t.kind === 'bar' || t.kind === 'cube') && x > t.x - room && x < t.x + t.long + room)
  // Along both edges, like a fence that somebody gave up on.
  let i = 0
  for (let x = 4; x < c.goal - 2; x += 2.3 + (i % 3) * 0.7, i++) {
    if (gapAt(c, x) || thing(x, 0.4)) continue
    // Where the way is narrow those towards us are small: they would stand in front of him.
    const side = i % 2 ? 1 : -1
    add(x, side * (width(c, x) - 0.12), 0, side > 0 && width(c, x) < 1.7 ? 0.48 : 0.66 + (i % 4) * 0.13)
  }
  // Some stand right in the way, never before an edge.
  for (let x = 10.5; x < c.goal - 6; x += 12.4) {
    if (c.gaps.some((g) => x > g.from - 7 && x < g.to + 1.5) || thing(x, 4)) continue
    add(x, [0.35, -0.4, 0.1][birds.length % 3], 0, 0.7, true)
  }
  // And on whatever is there.
  for (const t of c.things) {
    const mid = t.x + t.long / 2
    if (t.kind === 'car') for (const k of [-0.9, 0.35]) add(mid + k, t.z + k * 0.5, 1.95, 0.55)
    if (t.kind === 'canvas') for (const k of [-2.5, 3]) add(mid + k, k * 0.2, 0.3, 0.7)
    if (t.kind === 'wagon') for (const k of [-1.6, 0, 1.4]) add(mid - 1.6 + k, -1.4, 5.7, 0.6)
    if (t.kind === 'ducks') for (const k of [-0.8, 0.8]) add(mid + k, t.z - 0.7, 0.5, 0.8)
    if (t.kind === 'flag') for (const k of [-1.3, 1.3]) add(mid + k, t.z * 0.9, 0, 0.8)
    if (t.kind === 'cube') for (const k of [-0.5, 0.5]) add(mid + k, k, 2, 0.6)
    // Around the button like a wedding.
    if (t.kind === 'button') for (let k = 0; k < 14; k++)
      add(mid + Math.cos(k * 0.449) * 2.1, Math.sin(k * 0.449) * 2.1, -0.1, 0.6 + (k % 3) * 0.12)
  }
  return birds
}

const FLOCKS = Object.fromEntries(Object.values(COURSES).map((c) => [c.id, perched(c)])) as unknown as Record<CourseId, readonly Bird[]>
export const flockOf = ({ course }: { course: CourseId }) => FLOCKS[course]
