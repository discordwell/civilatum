import { hex, mul, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Site } from '../../types'

// The grey plate: a slab of tiles 8 m wide with studs on them. All of it stands on y = TOP.

export const TOP = 4
export const TILE = 8
/** The plate on the island. */
export const PLATE = { x0: -64, x1: 64, z0: 191, z1: 279 } as const
export const DEEP = 1
const grey: RGB = hex(0xaebfd6)

/** One tile: its top with the studs, and an edge that is taken off, so that one sees where it ends. */
function tile(s: Sink, x: number, z: number, wide: number, deep: number, y: number, c: RGB): void {
  const e = 0.07
  const p = (a: number, b: number, h: number): V3 => [x + a, h, z + b]
  s.quad(p(e, e, y), p(e, deep - e, y), p(wide - e, deep - e, y), p(wide - e, e, y), [0, 1, 0], c, STUFF.studs)
  const [low, dark] = [y - e, mul(c, 0.8)]
  s.quad(p(0, 0, low), p(e, e, y), p(wide - e, e, y), p(wide, 0, low), [0, 0.7, -0.7], dark, STUFF.matt)
  s.quad(p(0, deep, low), p(wide, deep, low), p(wide - e, deep - e, y), p(e, deep - e, y), [0, 0.7, 0.7], dark, STUFF.matt)
  s.quad(p(0, 0, low), p(0, deep, low), p(e, deep - e, y), p(e, e, y), [-0.7, 0.7, 0], dark, STUFF.matt)
  s.quad(p(wide, 0, low), p(wide - e, e, y), p(wide - e, deep - e, y), p(wide, deep, low), [0.7, 0.7, 0], dark, STUFF.matt)
}

/** A piece of the plate: on the island, and all there is in the two early games. Solid, with nothing under it. */
export function slab(site: Site, { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }, y = TOP, tint: RGB = grey): void {
  site.draw((s) => {
    for (let x = x0; x < x1; x += TILE) for (let z = z0; z < z1; z += TILE) {
      const c = mul(tint, 1 - 0.035 * ((Math.round(x / TILE) * 7 + Math.round((z - z0) / TILE) * 3) % 3))
      tile(s, x, z, Math.min(TILE, x1 - x), Math.min(TILE, z1 - z), y, c)
    }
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
