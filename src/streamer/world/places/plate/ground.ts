import { hex, mul, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Site } from '../../types'

// The grey plate: one slab. Its joints and studs are drawn together (shade.ts). All of it stands on y = TOP.

export const TOP = 4
/** The plate on the island. */
export const PLATE = { x0: -64, x1: 64, z0: 191, z1: 279 } as const
export const DEEP = 1
const grey: RGB = hex(0xaebfd6)

/** A piece of the plate: on the island, and all there is in the two early games. Solid, with nothing under it. */
export function slab(site: Site, { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }, y = TOP, tint: RGB = grey): void {
  site.draw((s) => {
    s.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], tint, STUFF.studs)
  }, { seen: 900 })
  const side = (s: Sink): void => {
    const [low, dark] = [y - DEEP, mul(tint, 0.86)]
    const wall = (ax: number, az: number, bx: number, bz: number, n: V3): void =>
      s.quad([ax, low, az], [bx, low, bz], [bx, y, bz], [ax, y, az], n, dark, STUFF.matt)
    wall(x0, z1, x1, z1, [0, 0, 1])
    wall(x1, z0, x0, z0, [0, 0, -1])
    wall(x1, z1, x1, z0, [1, 0, 0])
    wall(x0, z0, x0, z1, [-1, 0, 0])
    s.quad([x0, low, z0], [x1, low, z0], [x1, low, z1], [x0, low, z1], [0, -1, 0], mul(tint, 0.6), STUFF.matt)
  }
  site.draw(side, { seen: 900 })
  site.draw((s) => {
    side(s)
    s.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [0, 1, 0], tint, 0)
  }, { solid: 'only', floor: 'plate' })
}
