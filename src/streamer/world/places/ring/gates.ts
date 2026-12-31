import { turned } from '../../../deadwatch/ending/mesh'
import { COATS } from '../../isle/coats'
import { gate } from '../../isle/folder'
import { narrow } from '../../ride/narrow'
import type { Site } from '../../types'
import { bar, onTheBar, watched } from './bar'

/** The six folders, 11 m outside the ring: where, and the way out of the place, towards the Heap. */
export const GATES = [
  ['plate', 'CAR GAME (1)', 0, 181], ['trail', 'trail_west_OLD', -161, 82], ['exit', 'last exit DO NOT DELETE', -142, -112],
  ['coast', 'flamingos (made by ai)', 0, -181], ['flips', 'fliplot final FINAL 2', 142, -112], ['rally', 'cone rally', 161, 82],
] as const

/** One that looks past the middle: from the old west's one sees down its street and over the river to the oxen. */
const TURNED: Readonly<Record<string, number>> = { trail: 0.2 }

export function gates(site: Site): void {
  for (const [id, name, x, z] of GATES) {
    const yaw = TURNED[id] ?? Math.atan2(z, -x)
    gate(site, name, x, z, yaw, COATS[id])
    narrow({ x, z, yaw, wide: 8, long: 2, low: 4.5 })
    site.lure({ id: `gate-${id}`, at: [x, site.land(x, z), z], way: yaw + Math.PI, far: 40, hits: 3, gate: true })
    site.spot(`gate-${id}`, x - Math.cos(yaw) * 12, z + Math.sin(yaw) * 12, yaw)
  }
  narrow({ x: 0, z: 176, yaw: Math.PI / 2, wide: 9, long: 6, low: 3.7 })
  const hung = turned([0, site.land(0, 176), 176], Math.PI / 2)
  site.actor(bar(hung))
  onTheBar(site, hung)
  site.lens(watched(hung))
}
