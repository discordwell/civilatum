import { hex, rod } from '../../../deadwatch/ending/mesh'
import type { Site } from '../../types'
import { gate, TOP } from './gate'
import { loose, roll } from './ring'
import { RAMP } from './shape'
import { coloured } from './way/coloured'
import { boards, posts } from './way/high'

/** The ramp to the gate, the ring of tape on it, and the solid top of the button. */
export function ramp(site: Site): void {
  site.way({ id: 'gate', points: RAMP })
  site.spot('gate', -30.2, 1.2, (-80 * Math.PI) / 180, 43.4)
  const mine = coloured(site)
  mine.actor(gate)
  site.draw(boards, { solid: 'only', floor: 'wood' })
  mine.draw(posts, { solid: true, floor: 'wood', seen: 500 })
  mine.draw((s) => roll(s), { seen: 900 })
  site.draw((s) => roll(s, 22), { solid: 'only', floor: 'card' })
  mine.draw(loose, { seen: 500 })
  site.draw((s) => rod(s, [TOP[0], TOP[1] - 1, TOP[2]], TOP, 2, hex(0x24ef63), 0, 16), { solid: 'only', floor: 'rubber' })
}
