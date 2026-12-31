import { atIn, box, hex, mul, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, line, puff, red, sides, white } from '../../../roll/props/kit'
import { mouths } from '../../isle/mouth'
import { gift } from '../../isle/pocket/home'
import { dives } from './last/dive'
import { STUFF, type Site } from '../../types'

// A diving board of driftwood over the east side of the hill, where one looks along the whole bay. The balloon lies before it: whoever has it rolls out over the edge, and the wind takes him along over the
// breakers (from the round top of the hill it had carried nobody anywhere, 2026-12-31).

/** Where it begins, the way it goes, how steep, how long, and half of how wide; and where the balloon lies: so far before it. */
const BOARD = { x: -76, z: -285.8, yaw: -0.09, rise: 0.19, long: 12.8, half: 1.25, balloon: 3 }
const WOOD: readonly RGB[] = [hex(0xe6c39c), hex(0xcf9f78), hex(0xd9b088)], DARK = hex(0x8a5f4e), STONE = hex(0xa79f9a)

export function dive(site: Site): void {
  const { x, z, yaw, rise, long, half } = BOARD, f = turned([x, site.land(x, z) - 0.06, z], yaw, 0, rise)
  const down = (u: number, v: number): V3 => { const p = atIn(f, [u, 0, v]); return [p[0], site.land(p[0], p[2]) - 0.4, p[2]] }
  site.draw((s) => {
    // Three boards that the sea has brought, none as long as the next, and two cleats that hold them.
    const w = half / 3
    for (const [i, [from, to]] of ([[0, long - 0.35], [-0.3, long], [0.15, long - 0.2]] as const).entries()) {
      const g: Frame = at(f, [(from + to) / 2, -0.09 + 0.012 * (i % 2), (i - 1) * 2 * w], 0.006 * (i - 1))
      block(s, g, [(to - from) / 2, 0.09, w - 0.03], WOOD[i]!, 0.04, STUFF.wood)
      // Its last metre is red and white, or was once.
      for (let k = 0; k < 3; k++) box(s, at(g, [(to - from) / 2 - 0.3 - k * 0.52, 0.093, 0.03 * Math.sin(i * 5 + k)]), [0.255, 0.004, w - 0.07], mul(k % 2 ? white : red, 0.94) as RGB, STUFF.matt)
    }
    for (const u of [0.9, 4.1, 8.1]) block(s, at(f, [u, -0.25, 0]), [0.13, 0.08, half + 0.06], DARK, 0.03, STUFF.wood)
    // A trestle: two legs to each side, and one across.
    for (const u of [4.1, 8.1]) {
      for (const k of sides) line(s, turned([0, 0, 0], 0), atIn(f, [u, -0.3, k * (half - 0.2)]), down(u + 0.5, k * (half + 0.55)), 0.15, DARK, 8, STUFF.wood)
      const [a, b] = sides.map((k) => { const [p, q] = [atIn(f, [u, -0.3, k * (half - 0.2)]), down(u + 0.5, k * (half + 0.55))]; return p.map((v, i) => v + (q[i]! - v) * 0.6) as unknown as V3 })
      line(s, turned([0, 0, 0], 0), a!, b!, 0.09, DARK, 6, STUFF.wood)
    }
    // What keeps it down on its other end.
    for (const [u, v, r] of [[0.5, half + 0.5, 0.62], [0.7, -half - 0.45, 0.55], [1.5, half + 0.38, 0.36]] as const) puff(s, turned([...at2(atIn(f, [u, 0, v]), site)], u * 5 + v), [r, r * 0.72, r * 0.85], STONE, 14, STUFF.stone)
  }, { seen: 420 })
  site.draw((s) => box(s, at(f, [long / 2 - 0.1, -0.12, 0]), [long / 2 + 0.1, 0.12, half], white), { solid: 'only', floor: 'wood' })
  site.way({ id: 'coast.dive', pull: half * 2, points: [atIn(f, [-BOARD.balloon - 1, 0.06, 0]), atIn(f, [0, 0.06, 0]), atIn(f, [long, 0, 0])] })
  // Up it from the hill and from the way that comes round it. The film of it is older (State.led).
  mouths(site, 'coast.dive.mouths', [{ at: atIn(f, [-0.8, 0, 0]), yaw, seen: atIn(f, [3, 0, 0]), deep: 26, run: 5, most: 7 }, { at: atIn(f, [6, 0, 0]), yaw, deep: 9, run: 5, most: 7 }], (s) => !s.led)
  const o = atIn(f, [-BOARD.balloon, 0, 0])
  gift(site, 'balloon', o[0], o[2])
  dives(site)
}
const at2 = ([x, , z]: V3, site: Site): V3 => [x, site.land(x, z) + 0.12, z]
