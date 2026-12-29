import { hex, rod } from '../../../deadwatch/ending/mesh'
import type { Site } from '../../types'
import { gate, TOP } from './gate'
import { loose, roll } from './ring'
import { RAMP } from './shape'
import { boards } from './way/high'

/** The ramp to the gate, the ring of tape on it, and the solid top of the button. */
export function ramp(site: Site): void {
  site.way({ id: 'gate', points: RAMP })
  site.spot('gate', -30.2, 1.2, (-80 * Math.PI) / 180, 43.4)
  site.actor(gate)
  site.draw(boards, { solid: true, floor: 'wood', seen: 500 })
  site.draw((s) => roll(s), { seen: 900 })
  site.draw((s) => roll(s, 22), { solid: 'only', floor: 'card' })
  site.draw(loose, { seen: 500 })
  site.draw((s) => rod(s, [TOP[0], TOP[1] - 1, TOP[2]], TOP, 2, hex(0x24ef63), 0, 16), { solid: 'only', floor: 'rubber' })
}
