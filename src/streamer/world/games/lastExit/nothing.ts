// Nothing left: ash, dead trees, five telephone poles the lightning is after, a canyon, and beyond it 108 metres of new road.
import { atIn, hex, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, ink, line, white } from '../../../roll/props/kit'
import { barrier, rock, rockSolid } from '../../places/exit/roadside'
import { WORLD } from '../../../deadwatch/ending/mesh'
import { board, write } from '../../signs'
import type { Place, Prop } from '../../types'
import { lip } from './road'
import { at as wayAt, beside, FROM, GAP, LONG } from './way'

const here = (way: number, off: number, up = 0, turn = 0): Frame => turned(beside(way, off, up), wayAt(way).yaw + turn)

const bark = hex(0x4a3346)
const DEAD: Prop[] = [0, 1].map((k) => ({
  id: `lastExit.dead${k}`, seen: 300,
  draw(s: Sink) {
    const f = turned([0, 0, 0], 0)
    line(s, f, [0, -0.3, 0], [0.2, 2.6, 0], 0.26, bark, 7)
    line(s, f, [0.2, 2.5, 0], [0.1, 5.2, 0.4], 0.17, bark, 6)
    for (const [y, x, z, h] of [[2.2, 1.6, 0.4, 1.5], [3, -1.4, -0.3, 1.3], [3.8, 0.9, -1, 1.2], [4.4, -0.8, 0.9, 1]] as const) {
      const m = k ? -1 : 1
      line(s, f, [0.15, y, 0.1], [x * m, y + h * 0.6, z], 0.1, bark, 5)
      line(s, f, [x * m, y + h * 0.6, z], [x * m * 1.15, y + h * 1.25, z * 1.4], 0.06, bark, 5)
    }
  },
  solid: (s: Sink) => line(s, turned([0, 0, 0], 0), [0, -0.3, 0], [0.2, 3, 0], 0.3, bark, 5),
}))
const ROCKS: Prop[] = [0, 1].map((m) => ({ id: `lastExit.ash${m}`, seen: 400, draw: (s) => rock(s, WORLD, m + 3), solid: (s) => rockSolid(s, WORLD) }))

export const nothing: Place = {
  id: 'nothing', file: 'last exit', x: 300, z: 0, rx: 0, rz: 0,
  *build(site) {
    const { dice } = site
    site.draw(lip, { solid: true, seen: 900 })
    for (let w = FROM.nothing + 6; w < GAP.from - 24; w += 13) for (const side of [-1, 1]) {
      const [x, , z] = beside(w + dice() * 8, side * (13 + dice() * 30))
      if (site.road(x, z) < 4 && site.road(x, z) > -90 && dice() < 0.3) continue
      if (dice() < 0.55) site.put(DEAD[dice() < 0.5 ? 0 : 1]!, x, z, { yaw: dice() * 6, size: 0.8 + dice() * 0.5 })
      else site.put(ROCKS[dice() < 0.5 ? 0 : 1]!, x, z, { yaw: dice() * 6, size: 0.4 + dice() * 0.9, tint: [0.72, 0.62, 0.86] })
    }
    yield
    // The far rim, and the end of the map.
    const [bx, , bz] = beside(LONG + 9, 0)
    site.draw((s) => barrier(s, turned([bx, wayAt(LONG).y, bz], wayAt(LONG).yaw)), { solid: true, seen: 400 })
    const f = here(LONG + 4, 9.2, 0, Math.PI)
    const more = board('MORE ROAD SOON', 'yellow', { post: 1.8 })
    site.put(more, f.o[0], f.o[2], { yaw: wayAt(LONG).yaw + Math.PI })
    void atIn
    void at
    void block
    void ink
    void white
    void write
  },
}
