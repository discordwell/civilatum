import { hex, type Sink } from '../../deadwatch/ending/mesh'
import { along, LONG } from '../places/ring/road'
import type { Site, V3 } from '../types'

const cream = hex(0xfff3cf)
/** Once round for a cheese is 6.28 m: whoever rolls along the middle hears the thunk keep time with the strokes. */
const TURN = 2 * Math.PI
/** Where the road is made of something else: the road that sings, the bridge, the car wash. */
const BARE = [[36, 94], [199, 232], [446, 464]] as const

/** The middle line of the ring road. */
export function strokes(site: Site): void {
  const n = Math.round(LONG / TURN)
  site.draw((sink: Sink) => {
    for (let k = 0; k < n; k++) {
      const s = (k * LONG) / n
      if (BARE.some(([a, b]) => s > a - 3 && s < b)) continue
      const edge = [0, 1, 2, 3].map((i) => [-0.13, 0.13].map((side): V3 => {
        const p = along(s + i, side)
        return [p.x, site.land(p.x, p.z) + 0.035, p.z]
      }))
      for (let i = 0; i < 3; i++) sink.quad(edge[i][0], edge[i][1], edge[i + 1][1], edge[i + 1][0], [0, 1, 0], cream, 0)
    }
  }, { seen: 260 })
}
