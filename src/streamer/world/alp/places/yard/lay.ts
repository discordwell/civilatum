import type { V3 } from '../../../../deadwatch/ending/mesh'
import { hash } from '../../../land/noise'
import type { Floor, Prop, Site } from '../../../types'
import { plain, timber, type Timber } from './form'

// What a carpenter needs to put a piece where it belongs: made once along its own x, for that way its grain runs, and laid from one point to another.

const made = new Map<string, Prop>()
/** The way from a to b, as a prop lies: how long, and turned how. */
export function way(a: V3, b: V3): { long: number; yaw: number; roll: number } {
  const [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], long = Math.hypot(x, y, z)
  return { long, yaw: Math.atan2(-z, x), roll: Math.asin(y / long) }
}
export interface Laid extends Omit<Timber, 'n'> { n?: number; floor?: Floor; /** One rolls on it and bumps into it; left out, one does. */ solid?: boolean; seen?: number; /** How far it is turned about its own length, in radians. */ about?: number }
/** How many of one prop lie there already, in the world that is being built. */
const lain = new WeakMap<Site, Map<string, number>>()
/** A timber from a to b. Those that are as long, as thick and of the same dice are one prop; the next of them lies the other way round, the one after that upside down: forty boards of one rack had been forty times the same one (2027-01-01). */
export function piece(site: Site, a: V3, b: V3, t: Laid): void {
  const { long } = way(a, b), { n = 1, floor = 'wood', solid = true, seen, about = 0, ...rest } = t, L = Math.round(long * 10) / 10
  const id = `alp.timber ${L} ${n} ${solid} ${floor} ${JSON.stringify(rest)}`
  let p = made.get(id)
  if (!p) made.set(id, p = {
    id, floor, seen, draw: (s) => timber(s, [0, 0, 0], [L, 0, 0], { ...rest, n }), far: (s) => timber(s, [0, 0, 0], [L, 0, 0], { ...rest, n, along: 2, round: 6, square: 9 }),
    solid: solid ? (s) => plain(s, [0, 0, 0], [L, 0, 0], rest.high, rest.wide) : undefined,
  })
  const all = lain.get(site) ?? new Map<string, number>(), nth = all.get(id) ?? 0, free = !rest.up && !rest.thin && !about, over = free && !!(nth & 2), from = free && nth & 1 ? b : a, { yaw, roll } = way(from, from === a ? b : a), k = 0.9 + 0.2 * hash(nth, 3, n)
  lain.set(site, all.set(id, nth + 1))
  // (Turned over, what goes up would go down: a post had hung from where it stands.)
  site.put(p, from[0], from[2], { y: from[1], abs: true, yaw, tilt: [over ? Math.PI : about, over ? -roll : roll], tint: [k, k, k] })
}
/** Something that is there once and is made in its own axes, x along it. */
export function thing(site: Site, id: string, at: V3, yaw: number, prop: Omit<Prop, 'id'>, tilt: readonly [number, number] = [0, 0]): void {
  site.put({ id: `alp.${id}`, ...prop }, at[0], at[2], { y: at[1], abs: true, yaw, tilt })
}

export type Point = readonly [x: number, z: number]
/**
 * Paving: every stone another, as they came out of the brook and the quarry, fitted as well as that goes. Of points strewn about each has the ground that is nearest to it, less half a joint.
 * `apart`: metres from one to the next; `where(x, z)`: 1 there are some, 0 none; between, only here and there.
 */
export function paving(box_: readonly [x0: number, z0: number, x1: number, z1: number], apart: number, joint: number, seed: number, where: (x: number, z: number) => number = () => 1): { at: Point; round: Point[] }[] {
  const [x0, z0, x1, z1] = box_, pts: (Point & { keep?: boolean })[] = [], cols = Math.ceil((x1 - x0) / apart), rows = Math.ceil((z1 - z0) / apart)
  for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) {
    // Some are missing, and those round them are the larger for it.
    if (hash(i, j, seed) < 0.16) continue
    pts.push([x0 + (i + 0.5 + (hash(i, j, seed + 1) - 0.5) * 0.86 + (j % 2) * 0.35) * apart, z0 + (j + 0.5 + (hash(i, j, seed + 2) - 0.5) * 0.86) * apart])
  }
  const out: { at: Point; round: Point[] }[] = []
  for (const [k, at] of pts.entries()) {
    if (at[0] < x0 || at[0] > x1 || at[1] < z0 || at[1] > z1 || where(at[0], at[1]) <= hash(k, 7, seed + 3)) continue
    let cell: Point[] = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([x, z]) => [x! * apart * 0.14, z! * apart * 0.14])
    for (const q of pts) {
      const [dx, dz] = [q[0] - at[0], q[1] - at[1]], d = Math.hypot(dx, dz)
      if (!d || d > apart * 3) continue
      const [nx, nz, far] = [dx / d, dz / d, d / 2 - joint / 2 * (0.7 + 0.7 * hash(Math.round(q[0] * 9 + at[0] * 9), Math.round(q[1] * 9 + at[1] * 9), seed))]
      const side = (p: Point): number => p[0] * nx + p[1] * nz - far, next: Point[] = []
      for (let i = 0; i < cell.length; i++) {
        const [a, b] = [cell[i]!, cell[(i + 1) % cell.length]!], [u, v] = [side(a), side(b)]
        if (u <= 0) next.push(a)
        if (u * v < 0) next.push([a[0] + ((b[0] - a[0]) * u) / (u - v), a[1] + ((b[1] - a[1]) * u) / (u - v)])
      }
      cell = next
    }
    if (cell.length < 3) continue
    // Its corners have been trodden round, and no side is straight.
    const round: Point[] = []
    for (let i = 0; i < cell.length; i++) {
      const [a, b] = [cell[i]!, cell[(i + 1) % cell.length]!], long = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (long < 0.35) { round.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); continue }
      const some = Math.max(2, Math.min(5, Math.round(long / 1.3)))
      for (let m = 0; m < some; m++) {
        const u = Math.min(0.22, 0.45 / long) + (1 - 2 * Math.min(0.22, 0.45 / long)) * (m / (some - 1)), w = (hash(k * 7 + i, m, seed + 4) - 0.5) * 0.22 * (m && m < some - 1 ? 1 : 0.3)
        round.push([a[0] + (b[0] - a[0]) * u - ((b[1] - a[1]) / long) * w, a[1] + (b[1] - a[1]) * u + ((b[0] - a[0]) / long) * w])
      }
    }
    if (Math.max(...round.map(([x, z]) => Math.hypot(x, z))) > 1.1) out.push({ at, round })
  }
  return out
}
