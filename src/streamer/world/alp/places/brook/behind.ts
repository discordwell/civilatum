import type { Site, V3 } from '../../../types'
import { bell } from '../../bells'
import { POOL } from '../../stream'
import { ledge, LEDGE, onLedge } from './rocks'
import { dice } from '../../../../deadwatch/ending/mesh'
import { aged, beam, moss } from './timber'
import { rise } from '../../../land/noise'
import { CHANNEL, WHEEL } from './works'

// The ledge behind the falling water, with its bell; and how one looks at him there, and in the wheel.

/** The bell hangs where the hollow is deepest, and one sees it glint through the water. */
export function behind(site: Site): void {
  const [x, y, z] = onLedge(269)
  // Two posts that somebody has set up at the back of it, and wedged with stones.
  const back = z - 1.5, size = 2.1
  site.draw((s) => { for (const k of [-1, 1]) { beam(s, { a: [x + k * 1.95, y - 0.6, back + 0.1 * k], b: [x + k * 1.72, y + 6.7, back], w: 0.26, h: 0.26, c: aged(k + 90, 0, 0.8), seed: k + 90, up: [0, 0, 1], cracks: 2 }); for (let i = 0; i < 4; i++) moss(s, [x + k * 1.95 + (dice(i + k) - 0.5) * 0.9, y + 0.02, back + (dice(i * 3 + k) - 0.5) * 0.9], [0, 1, 0], 0.35 + 0.3 * dice(i + 4), i + k) } }, { solid: true, floor: 'wood' })
  bell(site, { id: 'fall', at: [x, y + 5.9, back], note: 6, size, yaw: 0 })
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
  // In the first trunks it looks over his shoulder into the hollow, along the water that takes him with it, and comes round to his side as the ground falls away under the trestles.
  site.lens({
    id: 'brook.channel', at: [171, 77, -192], half: [14, 10, 44], blend: 0.9,
    eye(s) {
      const [x, y, z] = s.ride.at
      if (s.rail?.id !== 'brook.channel' || z > -158 || z < -226) return null
      const i = Math.max(1, CHANNEL.findIndex((p) => p[2] > z + 5)), [a, b] = [CHANNEL[i - 1]!, CHANNEL[i]!], l = Math.hypot(b[0] - a[0], b[2] - a[2]), go = [(b[0] - a[0]) / l, (b[2] - a[2]) / l] as const
      const u = rise(-214, -176, z), back = 6.4 - 0.6 * u, side = 1.6 + 3.4 * u
      return { at: [x - go[0] * back + go[1] * side, y + 4.9 - 1.9 * u, z - go[1] * back - go[0] * side], aim: [x + go[0] * 5.5, y + 1.1 + 0.5 * u, z + go[1] * 5.5], up: [0, 1, 0], wide: 1.12 }
    },
  })
  // In the wheel it goes up with him, outside of the boards and down the brook from him: he in the sun, the drops, the dark wall, and the peaks that come up behind the roof.
  site.lens({
    id: 'brook.wheel', at: WHEEL.at, half: [18, 20, 18], blend: 0.8,
    eye(s) {
      if (s.held !== 'brook.wheel') return null
      const { axis, down, at: [, y0] } = WHEEL, [x, y, z] = s.ride.at, high = Math.max(0, Math.min(1, (y - y0 + 11) / 20)), out = 8.2 - 1.4 * high, on = 6.6 - 2.2 * high
      return { at: [x + axis[0] * out + down[0] * on, Math.max(50.6, y + 2.2 - 1.6 * high), z + axis[2] * out + down[2] * on], aim: [x - down[0] * 1.6, y + 2.5 + 0.5 * high, z - down[2] * 1.6], up: [0, 1, 0], wide: 1.0 }
    },
  })
}
