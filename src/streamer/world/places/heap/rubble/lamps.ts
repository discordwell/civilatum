import { add, cross, dice, dot, len, mul, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { STUFF, type Actor, type RGB, type Site } from '../../../types'
import { bear, bearing, FOOT, hollow, TERRACE } from '../shape'
import { behind } from './index'

// Nobody has pulled a plug: chargers, routers, things on stand-by. By day one does not see them. At night the mountain is a town.

/** As light: over 1 it shines past its edge. */
const COLOURS: readonly RGB[] = [[2.6, 1.7, 0.6], [0.3, 2.4, 0.7], [2.9, 0.5, 0.25], [2.4, 1.9, 1.1], [0.5, 1.1, 2.9]]
const MANY = 380
/** Half as large as one is near by; and half as large as it stays, for each metre it is away: some points of a large picture. */
const HALF = 0.035, STAYS = 0.0019

type Room = readonly (readonly [x: number, z: number, room: number])[]
function where(site: Site, alive: Room, seed: number, n: number): V3[] {
  const out: V3[] = []
  for (let i = 0; i < n * 6 && out.length < n; i++) {
    const [x, , z] = bear(dice(seed + i * 2) * 360, Math.sqrt(TERRACE.r ** 2 + dice(seed + i * 2 + 1) * (FOOT.r ** 2 - TERRACE.r ** 2)), 0), y = site.land(x, z)
    if (site.road(x, z) > 4.5 && alive.every(([a, c, q]) => Math.hypot(a - x, c - z) > q + 1.5) && !behind(bearing(x, z), y) && !hollow(x, z)) out.push([x, y + 1.3 + 0.8 * dice(seed + i * 2 + 7), z])
  }
  return out
}
/** `alive`: whoever stands there and has to be seen. */
export function lamps(site: Site, alive: Room): void {
  const all = where(site, alive, 4000, MANY).map((o, i) => ({ o, c: COLOURS[Math.floor(dice(i + 4400) ** 1.3 * COLOURS.length)]!, big: 0.75 + 0.7 * dice(i + 4800) }))
  const actor: Actor<0> = {
    id: 'heap.lamps', at: [0, 20, 0], wakes: 340, seen: 400, begin: () => 0, step() {},
    draw(_me, sink, s, { at: eye }) {
      const dark = s.night ?? 0
      if (dark < 0.1) return
      sink.room(all.length * 6)
      all.forEach(({ o, c, big }, i) => {
        const to = sub(eye, o), far = len(to), out = unit([o[0], 0, o[2]])
        // Those on the other side of the mountain nobody sees.
        if (dot(to, out) < -0.35 * far) return
        // Most of them only shine; of the others some go once a second, and some as if a great deal came in over the line.
        const on = i % 5 ? true : i % 2 ? (s.tick + i * 17) % 72 < 40 : dice((s.tick >> 2) * 7 + i) > 0.45
        const z = mul(to, 1 / (far || 1)), k = Math.max(HALF, far * STAYS) * big * 1.7 * dark, x = mul(unit(cross([0, 1, 0], z)), k), y = mul(cross(z, unit(x)), k)
        const p = (u: number, v: number): V3 => add(add(o, x, u), y, v)
        sink.quad(p(-1, 0), p(0, -1), p(1, 0), p(0, 1), z, on ? c : mul(c, 0.12), STUFF.glow)
      })
    },
  }
  site.actor(actor)
}
