import { add, atIn, box, hex, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, ink, line, metal, red, sides, white } from '../../../roll/props/kit'
import { topOf } from '../../isle/tower'
import { say } from '../../ride'
import { write } from '../../signs'
import type { Actor, V3 } from '../../types'

// MAX 5 m: a bar on two chains over the way in. At first he rolls through under it and thinks nothing of it. With seven hats
// the topmost one knocks against it, tonk, and it swings. Crouching helps for a while; one day he goes round it.

const HIGH = 5, HALF = 5.5, HUNG = 1.5
interface BarMe { swing: number; v: number; knocked: number }

export const bar = (f: Frame): Actor<BarMe> => ({
  id: 'bar', at: f.o, wakes: 140, seen: 260,
  begin: () => ({ swing: 0.05, v: 0, knocked: 0 }),
  step(me, s) {
    const top = topOf(s).o
    const d: V3 = [top[0] - f.o[0], top[1] - f.o[1], top[2] - f.o[2]]
    const ahead = d[0] * f.x[0] + d[2] * f.x[2]
    const aside = d[0] * f.z[0] + d[2] * f.z[2]
    const high = d[1] + (s.load?.tall ?? 0)
    if (!s.fall && Math.abs(ahead) < 0.5 && Math.abs(aside) < HALF - 0.3 && high > HIGH && s.tick - me.knocked > 40) {
      me.knocked = s.tick
      const v = s.ride.v * Math.cos(s.ride.yaw - Math.atan2(-f.x[2], f.x[0]))
      me.v += Math.sign(v || 1) * Math.min(3.2, 1.2 + Math.abs(v) * 0.25)
      say(s, 'tonk', 3, add(f.o, f.y, HIGH), Math.min(1, Math.abs(v) / 8), 'bar')
      // It takes the tower with it a little.
      const last = s.swayV.at(-1)
      if (last) last[0] -= Math.sign(v || 1) * 2.4
      if (s.ride.kind === 'wheel') s.ride.leanV += (s.tick % 2 ? 1 : -1) * Math.min(0.9, (high - HIGH) * 0.5)
    }
    me.v += (-9 * Math.sin(me.swing) - 0.9 * me.v) / 60
    me.swing += me.v / 60
  },
  draw(me, s) { shape(s, f, me.swing) },
  body: () => sides.map((k) => ({ shape: 'post' as const, f: { ...f, o: atIn(f, [0, 3.4, k * HALF]) }, half: [0.24, 3.4, 0.24] as V3, floor: 'metal' as const })),
})

function shape(s: Sink, f: Frame, swing: number): void {
  for (const k of sides) {
    // Posts in red and white, a foot of concrete, an arm on top.
    for (let i = 0; i < 6; i++) box(s, at(f, [0, 0.62 + i * 1.12, k * HALF]), [0.2, 0.56, 0.2], i % 2 ? white : red)
    block(s, at(f, [0, 0.1, k * HALF]), [0.5, 0.24, 0.5], hex(0xb9bccb), 0.08)
  }
  box(s, at(f, [0, 6.86, 0]), [0.18, 0.16, HALF + 0.3], ink)
  const hung = within(f, turned([0, HIGH + HUNG + 0.3, 0], 0, 0, swing))
  for (const k of sides) for (let i = 0; i < 6; i++) {
    const y = -0.1 - i * 0.24
    line(s, hung, [0, y, k * 3.6], [0, y - 0.2, k * 3.6], i % 2 ? 0.05 : 0.08, metal, 5)
  }
  const beam = at(hung, [0, -HUNG, 0])
  for (let i = 0; i < 9; i++) block(s, at(beam, [0, 0, (i - 4) * 1.02]), [0.14, 0.24, 0.51], i % 2 ? red : white, 0.04)
  // The words, to both sides.
  for (const k of sides) {
    const face = within(beam, turned([0.17 * k, 0.72, 0], (k * Math.PI) / 2))
    block(s, at(beam, [0, 0.72, 0]), [0.09, 0.46, 1.75], white, 0.05)
    write(s, face, 'MAX 5 m', { high: 0.52, colour: red, fat: 0.7, seed: 4 })
  }
}
