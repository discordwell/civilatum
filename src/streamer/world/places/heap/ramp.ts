import { box, hex, rod, turned } from '../../../deadwatch/ending/mesh'
import type { Site } from '../../types'
import { gate, RAMP, RING, TOP } from './gate'

const planks = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex)

/** The ramp to the gate, the ring of tape on it, and the solid top of the button. */
export function ramp(site: Site): void {
  site.way({ id: 'gate', points: RAMP, pull: 4 })
  site.spot('gate', -30.2, 1.2, (-80 * Math.PI) / 180, 43.4)
  site.actor(gate)
  site.draw((s) => {
    for (let k = 1; k < RAMP.length; k++) {
      const [a, b] = [RAMP[k - 1]!, RAMP[k]!]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const [yaw, nose] = [Math.atan2(a[2] - b[2], b[0] - a[0]), Math.asin((b[1] - a[1]) / long)]
      box(s, turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2], yaw, 0, nose), [long / 2 + 0.06, 0.12, 2 + Math.max(0, 1.4 - k * 0.2)], planks[k % 3]!)
      if (k % 6 === 0 && a[1] > 41.5) rod(s, [a[0], 39.5, a[2]], [a[0], a[1] - 0.2, a[2]], 0.3, hex(0x8f4a34), 0, 6)
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  // The roll of tape: a ring of flat pieces, its hole a little deeper than the planks.
  const n = 22
  site.draw((s) => {
    const mid = RING.at[1] + RING.hole - 0.2
    const f = turned([RING.at[0], mid, RING.at[2]], RING.yaw)
    const r = (RING.hole + RING.high) / 2
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI
      const [c, d] = [Math.cos(a), Math.sin(a)]
      const at = (k: number): readonly [number, number, number] => [f.o[0] + f.z[0] * c * k, f.o[1] + d * k, f.o[2] + f.z[2] * c * k]
      const out = [f.z[0] * c, d, f.z[2] * c] as const
      const round = [-f.z[0] * d, c, -f.z[2] * d] as const
      box(s, { o: at(r), x: f.x, y: out, z: round }, [RING.half, (RING.high - RING.hole) / 2, (RING.high * Math.PI) / n * 1.02], hex(0xf2b544))
    }
  }, { solid: true, floor: 'card', seen: 500 })
  site.draw((s) => rod(s, [TOP[0], TOP[1] - 1, TOP[2]], TOP, 2, hex(0x24ef63), 0, 16), { solid: 'only', floor: 'rubber' })
}
