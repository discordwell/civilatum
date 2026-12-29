import { box, hex, rod, turned } from '../../../deadwatch/ending/mesh'
import type { Site } from '../../types'
import { gate, TOP } from './gate'
import { loose, roll } from './ring'
import { RAMP } from './shape'
import { boards } from './way/high'
import { WAY } from './way/on'

const planks = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex)

/** The ramp to the gate, the ring of tape on it, and the solid top of the button. */
export function ramp(site: Site): void {
  site.way({ id: 'gate', points: RAMP, ...(WAY ? null : { pull: 4 }) })
  site.spot('gate', -30.2, 1.2, (-80 * Math.PI) / 180, 43.4)
  site.actor(gate)
  if (WAY) site.draw(boards, { solid: true, floor: 'wood', seen: 500 })
  else site.draw((s) => {
    for (let k = 1; k < RAMP.length; k++) {
      const [a, b] = [RAMP[k - 1]!, RAMP[k]!]
      const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      const [yaw, nose] = [Math.atan2(a[2] - b[2], b[0] - a[0]), Math.asin((b[1] - a[1]) / long)]
      box(s, turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2], yaw, 0, nose), [long / 2 + 0.06, 0.12, 2 + Math.max(0, 1.4 - k * 0.2)], planks[k % 3]!)
      // Further in it rests on the rim, and one can pass under it.
      if (k % 6 === 0 && a[1] > 41.5 && Math.hypot(a[0], a[2]) > 27.5) rod(s, [a[0], 39.5, a[2]], [a[0], a[1] - 0.2, a[2]], 0.3, hex(0x8f4a34), 0, 6)
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  site.draw((s) => roll(s), { seen: 900 })
  site.draw((s) => roll(s, 22), { solid: 'only', floor: 'card' })
  site.draw(loose, { seen: 500 })
  site.draw((s) => rod(s, [TOP[0], TOP[1] - 1, TOP[2]], TOP, 2, hex(0x24ef63), 0, 16), { solid: 'only', floor: 'rubber' })
}
