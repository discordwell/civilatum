import { box, hex, turned } from '../../../deadwatch/ending/mesh'
import type { Site, V3 } from '../../types'

// The old monitor in the north side of the mountain, and what one rolls over on its top.

/** Its case, and the glass that looks north over the mouse pad. */
export const CASE = { x: 17, y0: 6.5, y1: 32, z0: -70, z1: -50 }
/** The air slots across its top: how wide they are, and where each begins. */
const SLOT = 1.4
export const SLOTS = [0, 1, 2, 3, 4].map((i) => -66.6 + i * 3.6)
/** The pencil from its top to the wide way. */
export const PENCIL: readonly [V3, V3] = [[-9.4, 31.9, -51.6], [-7.6, 36.1, -38.2]]

const grey = hex(0xd8cbb8), dark = hex(0x231f3d)

export function screen(site: Site): void {
  const { x, y0, y1, z0, z1 } = CASE
  site.draw((s) => {
    const slab = (za: number, zb: number, c = grey): void => box(s, turned([0, y1 - 0.5, (za + zb) / 2], 0), [x, 0.5, (zb - za) / 2], c)
    let from = z0
    for (const z of SLOTS) {
      slab(from, z)
      from = z + SLOT
    }
    slab(from, z1)
    for (const side of [-1, 1]) box(s, turned([side * (x - 0.6), (y0 + y1) / 2 - 0.5, (z0 + z1) / 2], 0), [0.6, (y1 - y0) / 2 - 0.5, (z1 - z0) / 2], grey)
    box(s, turned([0, (y0 + y1) / 2 - 0.5, z0 + 0.8], 0), [x - 1.2, (y1 - y0) / 2 - 0.5, 0.6], dark)
    box(s, turned([0, y1 - 3.2, (z0 + z1) / 2], 0), [x - 1.2, 0.3, (z1 - z0) / 2], dark)
    const [a, b] = PENCIL
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    box(s, turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.5, (a[2] + b[2]) / 2], Math.atan2(a[2] - b[2], b[0] - a[0]), 0, Math.asin((b[1] - a[1]) / long)), [long / 2, 0.5, 1], hex(0xffbd17))
  }, { solid: true, floor: 'metal', seen: 900 })
}
