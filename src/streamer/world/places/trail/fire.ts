import { atIn, dice, hex, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { fxOf } from '../../fx'
import { puff as wisp } from '../../fx/memory'
import { smalls } from '../../things/small'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { at, part, put, tinted } from './bake'

// A camp beside the trail: burnt matches in a ring of gravel, a little fire that has not gone out since 1985, and over it on another match a crumb of cheese.

const stone = hex(0x9b8a86), flames: readonly RGB[] = [[1.25, 0.6, 0.08], [1.15, 0.42, 0.05], [1.35, 0.95, 0.25]]
/** When each run has last seen smoke. */
const smoked = new WeakMap<State, number>()

export function campfire(site: Site, x: number, z: number): void {
  const f = turned([x, site.land(x, z), z], 0.4)
  site.draw((s) => {
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, r = 0.78 + dice(i) * 0.12; puff(s, at(f, [Math.cos(a) * r, 0.09, Math.sin(a) * r], a), [0.2 + dice(i + 0.3) * 0.08, 0.17, 0.17], tinted(stone, 0.8 + dice(i + 0.5) * 0.35), 6, STUFF.stone) }
    const burnt = part('burntMatch far', (q) => smalls.burntMatch!.far!(q)), match = part('match far', (q) => smalls.match!.far!(q)), crumb = part('crumb far', (q) => smalls.cheeseCrumb!.far!(q))
    for (let i = 0; i < 6; i++) put(s, burnt, at(at(f, [0, 0.16, 0], i * 1.05), [0.2, 0.06, 0], 0, 0, -0.42))
    put(s, match, at(f, [0.86, 0.5, 0.35], 0.35, 0, 2.45))
    put(s, crumb, at(f, [0.52, 0.74, 0.22], 0.8))
  }, { seen: 110 })
  const actor: Actor<0> = {
    id: 'trail.fire', at: f.o, wakes: 20, seen: 130, sudden: true,
    begin: () => 0,
    step() {},
    draw(_me, sink, s, shot) {
      const t = s.tick / 60
      for (let i = 0; i < 5; i++) {
        const high = 0.42 + 0.3 * Math.abs(Math.sin(t * (5.1 + i) + i * 2.1)) - i * 0.03, a = i * 1.26 + Math.sin(t * 2.3 + i) * 0.2, lean = Math.sin(t * 6.7 + i * 1.9) * 0.09
        flame(sink, (u, v) => atIn(f, [Math.cos(a) * (0.13 + u * 0.16) + lean * v * v, 0.12 + v * high, Math.sin(a) * (0.13 + u * 0.16) + lean * v]), flames[i % 3]!)
      }
      const fx = fxOf(s), last = smoked.get(s) ?? -1e6
      if (!fx || s.tick - last < 16 || Math.hypot(f.o[0] - shot.at[0], f.o[2] - shot.at[2]) > 55) return
      smoked.set(s, s.tick)
      const o = atIn(f, [0, 0.8, 0])
      wisp(fx, { life: 110, at: [o[0], o[1], o[2]], v: [0.5, 1.7, 0.15], size: 0.16, grows: 0.42, tint: hex(0xd8c8c0), thick: 0.3 })
    },
  }
  site.actor(actor)
}
/** A tongue of it, seen from both sides: `P(across, up)`. */
function flame(s: Sink, P: (u: number, v: number) => V3, c: RGB): void {
  const [a, b, d, e] = [P(-1, 0), P(1, 0), P(0.75, 0.45), P(-0.75, 0.45)], tip = P(0, 1)
  s.quad(a, b, d, e, [0, 1, 0], c, STUFF.glow)
  s.quad(e, d, tip, tip, [0, 1, 0], [c[0] * 0.8, c[1] * 0.62, c[2] * 0.5], STUFF.glow)
}
