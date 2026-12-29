import type { MapDef, Paint, Place } from '../types'

// Who has the ground at a point: the builder and the painter ask here, so that both give the same answer.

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
  return (who >= 0 && map.places[who].paint?.(x, z, y, steep)) || map.paint(x, z, y, steep)
}
