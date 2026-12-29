import type { MapDef, Paint, Place } from '../types'
import { mix, rise } from './noise'

// Who has the ground at a point: the builder and the painter ask here, so that both give the same answer.

/** So many metres from its edge the grass of a place has its own colour. */
const RUNS = 36

/** `more`: metres round it that count too. */
export const inside = (p: Place, x: number, z: number, y?: number, more = 0): boolean =>
  Math.abs(x - p.x) <= p.rx + more && Math.abs(z - p.z) <= p.rz + more && (!p.y || y === undefined || (y >= p.y[0] && y <= p.y[1]))

/** The number of the place, or -1. Where the map does not say whose it is, the first rectangle has it. */
export function placeAt(map: MapDef, x: number, z: number): number {
  const id = map.whose?.(x, z)
  for (const [i, p] of map.places.entries()) if (id ? p.id === id : !p.y && p.rx > 0 && inside(p, x, z)) return i
  return -1
}

/** What the ground is there, but for the roads: the place's own word, or the map's. */
export function groundAt(map: MapDef, x: number, z: number, y: number, steep: number, who = placeAt(map, x, z)): Paint {
  const p = who >= 0 ? map.places[who] : null
  const own = p?.paint?.(x, z, y, steep)
  if (!p || !own) return map.paint(x, z, y, steep)
  // Its meadows run into those round it, so that no rectangle is to be seen in the grass.
  const inner = Math.min(p.rx - Math.abs(x - p.x), p.rz - Math.abs(z - p.z))
  if (own.floor !== 'grass' || !own.tint || inner > RUNS || p.rx <= 0) return own
  const { floor, tint } = map.paint(x, z, y, steep)
  const k = rise(8, RUNS, inner)
  return floor === 'grass' && tint ? { floor, tint: [mix(tint[0], own.tint[0], k), mix(tint[1], own.tint[1], k), mix(tint[2], own.tint[2], k)] } : own
}
