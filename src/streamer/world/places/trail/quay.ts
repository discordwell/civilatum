import { cross, dice, hex, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, lathe, sides } from '../../../roll/props/kit'
import { STUFF, type Site } from '../../types'
import { at, tinted } from './bake'

// The town's side of the river: boards on its bank, as somebody has laid them who wanted a harbour. Some have gone, and behind those one sees the earth.

const wood: readonly RGB[] = [0xb98352, 0xa87448, 0xc99562, 0x96663f].map(hex), wet = hex(0x5d4335), rope = hex(0xd9b36a)
/** From where to where along the river, in x, and how wide a board is. */
const FROM = -167, TO = -204, WIDE = 0.92

/** Where the bank is so high at this x, from the street's side outwards. */
function edge(site: Site, x: number, y: number): V3 | null {
  for (let z = 86; z > 62; z -= 0.25) if ((site.land(x, z) || 0) < y) return [x, y, z]
  return null
}
export function quay(site: Site): void {
  const n = Math.round((FROM - TO) / WIDE)
  const rows = Array.from({ length: n + 1 }, (_, i) => ({ top: edge(site, FROM - i * WIDE, 5.75), foot: edge(site, FROM - i * WIDE, -0.5) }))
  site.draw((s) => {
    for (let i = 0; i < n; i++) {
      const { top, foot } = rows[i]!, next = rows[i + 1]!
      if (!top || !foot || !next.top || dice(i * 3.3) > 0.87) continue
      const down = unit([foot[0] - top[0], foot[1] - top[1], foot[2] - top[2]]), long = Math.hypot(foot[0] - top[0], foot[1] - top[1], foot[2] - top[2])
      const side = unit([next.top[0] - top[0], 0, next.top[2] - top[2]]), up = unit(cross(side, down)), out: V3 = up[1] < 0 ? [-up[0], -up[1], -up[2]] : up
      const over = 0.25 + dice(i) * 0.5, tone = wood[Math.floor(dice(i + 0.4) * 4)]!, lift = 0.16 + (i % 2) * 0.05
      const f: Frame = { o: [top[0] + side[0] * WIDE / 2 + out[0] * lift, top[1] + out[1] * lift, top[2] + side[2] * WIDE / 2 + out[2] * lift], x: down, y: out, z: cross(down, out) }
      // Down in the water it is dark, and up at the edge it is worn.
      block(s, at(f, [(long * 0.72 - over) / 2, 0, 0], (dice(i + 0.8) - 0.5) * 0.03), [(long * 0.72 + over) / 2, 0.07, WIDE / 2 - 0.03], tinted(tone, 0.94 + dice(i + 0.2) * 0.14), 0.04, STUFF.matt)
      block(s, at(f, [long * 0.86, 0, 0], (dice(i + 0.8) - 0.5) * 0.03), [long * 0.145, 0.068, WIDE / 2 - 0.035], tinted(wet, 0.9 + dice(i) * 0.3), 0.04, STUFF.matt)
      if (i % 5 === 2) for (const k of sides) lathe(s, at(f, [0.5, 0.06, k * 0.2]), [[0, 0.06], [0.05, 0.05]], hex(0x8c5a44), 6, STUFF.metal, 'top')
    }
    // Two beams along it hold them, and on the upper one are rings to tie a boat to.
    for (const [u, thick] of [[0.2, 0.13], [0.62, 0.11]] as const) for (let i = 0; i < n; i += 4) {
      const [a, b] = [rows[i]!, rows[Math.min(i + 4, n)]!]
      if (!a.top || !a.foot || !b.top || !b.foot) continue
      const P = (q: { top: V3 | null; foot: V3 | null }): V3 => [0, 1, 2].map((k) => q.top![k]! + (q.foot![k]! - q.top![k]!) * u + (k === 1 ? 0.3 : k === 2 ? -0.26 : 0)) as unknown as V3
      const [p, q] = [P(a), P(b)], long = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), x = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), z = unit(cross(x, [0, 1, 0]))
      const f: Frame = { o: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], x, y: cross(z, x), z }
      block(s, f, [long / 2 + 0.16, thick, thick], tinted(wood[3]!, 0.8 + dice(i) * 0.2), 0.03, STUFF.matt)
      if (u < 0.3 && i % 8 === 4) lathe(s, at(f, [0, -0.3, 0.1], 0, Math.PI / 2), [[-0.04, 0.27], [0.04, 0.27], [0.04, 0.2], [-0.04, 0.2]], rope, 10, STUFF.cloth, 'loop')
    }
  }, { seen: 260 })
}
