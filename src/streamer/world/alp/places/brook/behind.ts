import type { Site, V3 } from '../../../types'
import { bell } from '../../bells'
import { POOL } from '../../stream'
import { ledge, LEDGE, onLedge } from './rocks'
import { WHEEL } from './works'

// The ledge behind the falling water, with its bell; and how one looks at him there, and in the wheel.

/** The bell hangs where the hollow is deepest, and one sees it glint through the water. */
export function behind(site: Site): void {
  const [x, y, z] = onLedge(269)
  bell(site, { id: 'fall', at: [x + 0.4, y + 6.1, z - 1.1], note: 6 })
  site.way({ id: 'brook.ledge', points: Array.from({ length: 20 }, (_, i) => onLedge(LEDGE.from + ((LEDGE.to - LEDGE.from) * i) / 19)), pull: 2.6 })
  // Behind the water the eye goes in with him, to the rock, and looks out: the water stands before the sun.
  site.lens({
    id: 'brook.behind', at: [POOL.x, LEDGE.y + 3, POOL.z - POOL.r - 3], half: [12, 7, 5], blend: 0.9,
    eye(s) {
      if (s.fall || s.held) return null
      const [hx, hy, hz] = s.ride.at, a = (Math.atan2(hz - POOL.z, hx - POOL.x) * 180) / Math.PI + 360, go = Math.cos(s.ride.yaw) >= 0 ? 1 : -1
      if (hy < LEDGE.y - 1.4 || a < 236 || a > 304 || Math.hypot(hx - POOL.x, hz - POOL.z) < POOL.r) return null
      const from: V3 = [hx - go * 5.6, Math.max(ledge(a) + 1.1, hy + 1.3), Math.min(hz - 2.2, POOL.z - POOL.r - 4.6)]
      return { at: from, aim: [hx + go * 2.4, hy + 2.3, hz + 4.4], up: [0, 1, 0], wide: 1.15 }
    },
  })
  // The wheel, from up the brook, against the light.
  site.lens({
    id: 'brook.wheel', at: WHEEL.at, half: [16, 18, 16], blend: 0.8,
    eye(s) {
      if (s.held !== 'brook.wheel') return null
      const [x0, y0, z0] = WHEEL.at, { axis, down } = WHEEL, him = s.ride.at, high = Math.max(0, (him[1] - y0 + 11) / 22), from: V3 = [x0 + axis[0] * 17 - down[0] * (9 - 5 * high), y0 - 6.5 + 12 * high, z0 + axis[2] * 17 - down[2] * (9 - 5 * high)]
      return { at: from, aim: [him[0] * 0.65 + x0 * 0.35, him[1] * 0.65 + (y0 + 1) * 0.35 + 1.4, him[2] * 0.65 + z0 * 0.35], up: [0, 1, 0], wide: 1.0 }
    },
  })
}
