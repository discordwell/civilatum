import { add, atIn, box, hex, Sink, stamp, turned, within, type Frame } from '../../../deadwatch/ending/mesh'
import { at, block, ink, line, metal, red, sides, white } from '../../../roll/props/kit'
import { hatOf } from '../../hero/hats'
import { find } from '../../isle/finds'
import { sweeps } from '../../isle/lift'
import { topOf } from '../../isle/tower'
import { say } from '../../ride'
import { write } from '../../signs'
import type { Actor, Site, V3 } from '../../types'

// MAX 5 m: a bar on two chains over the way in. At first he rolls through under it and thinks nothing of it. From five hats on
// the topmost one knocks against it, tonk, and it swings. Crouching helps for a while; one day he goes round it. Nobody has
// measured: it hangs at six metres twenty. Whoever sits on his hats higher than that has not read it, and stays there.

const HIGH = 6.2, HALF = 5.5, HUNG = 1.5
interface BarMe { swing: number; v: number; knocked: number }

/** The even tinier hat has stood on the bar since the first minute, six centimetres high. Only a tower that knocks against it gets it. */
export function onTheBar(site: Site, f: Frame): void {
  const spot = (swing: number): V3 => atIn(f, [Math.sin(swing) * -HUNG, HIGH + HUNG + 0.3 - HUNG * Math.cos(swing) + 0.25, 2.6])
  const o = spot(0)
  find(site, 'tinier', o[0], o[2], {
    y: o[1], abs: true, large: 1,
    given(s) {
      const me = s.cast.bar as BarMe | undefined
      return me?.knocked && s.tick - me.knocked < 3 ? spot(me.swing) : null
    },
    draws(sink, s, shot) {
      const at = spot((s.cast.bar as BarMe | undefined)?.swing ?? 0)
      if (Math.hypot(at[0] - shot.at[0], at[2] - shot.at[2]) < 70) stamp(sink, (part = part?.n ? part : made()), turned(at, 1.2))
    },
  })
}
let part: Sink | null = null
function made(): Sink {
  const s = new Sink()
  hatOf('tinier').draw(s)
  return s
}

export const bar = (f: Frame): Actor<BarMe> => ({
  id: 'bar', at: f.o, wakes: 140, seen: 260,
  begin: () => ({ swing: 0.05, v: 0, knocked: 0 }),
  step(me, s, w) {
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
      if (sweeps(w, s, f.o[1] + HIGH)) return
      // It takes the tower with it a little.
      const last = s.swayV.at(-1)
      if (last) last[0] -= Math.sign(v || 1) * 2.4
      if (s.ride.kind === 'wheel') s.ride.leanV += (s.tick % 2 ? 1 : -1) * Math.min(0.9, (high - HIGH) * 0.5)
    }
    me.v += (-9 * Math.sin(me.swing) - 0.9 * me.v) / 60
    me.swing += me.v / 60
  },
  draw(me, s) { shape(s, f, me.swing) },
  body: () => sides.map((k) => ({ shape: 'post' as const, f: { ...f, o: atIn(f, [0, 4, k * HALF]) }, half: [0.24, 4, 0.24] as V3, floor: 'metal' as const })),
})

function shape(s: Sink, f: Frame, swing: number): void {
  for (const k of sides) {
    // Posts in red and white, a foot of concrete, an arm on top.
    for (let i = 0; i < 7; i++) box(s, at(f, [0, 0.62 + i * 1.12, k * HALF]), [0.2, 0.56, 0.2], i % 2 ? white : red)
    block(s, at(f, [0, 0.1, k * HALF]), [0.5, 0.24, 0.5], hex(0xb9bccb), 0.08)
  }
  box(s, at(f, [0, 8.06, 0]), [0.18, 0.16, HALF + 0.3], ink)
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
