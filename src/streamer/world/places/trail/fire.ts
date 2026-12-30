import { atIn, dice, hex, turned, type RGB } from '../../../deadwatch/ending/mesh'
import { lathe, puff } from '../../../roll/props/kit'
import { fxOf } from '../../fx'
import { puff as wisp } from '../../fx/memory'
import { smalls } from '../../things/small'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { at, part, put, tinted } from './bake'

// A camp beside the trail: burnt matches in a ring of gravel, a little fire that has not gone out since 1985, and over it on another match a crumb of cheese.

const stone = hex(0x9b8a86), HOT: RGB = [1.7, 1.25, 0.4], FLAME: RGB = [1.4, 0.68, 0.1], RED: RGB = [1.05, 0.28, 0.05]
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
      // Three tongues, the middle one the tallest: yellow at the foot, red where they end. They never stand still.
      for (const [x, z, k] of [[0, 0, 1], [0.17, 0.1, 0.62], [-0.14, 0.13, 0.55]] as const) {
        const high = k * (0.8 + 0.2 * Math.sin(t * 9.1 + x * 40) + 0.12 * Math.sin(t * 14.7 + z * 30)), g = at(f, [x, 0.14, z], t * 0.7)
        const lean = 0.16 * Math.sin(t * 5.3 + x * 20), side = 0.12 * Math.sin(t * 6.9 + z * 25)
        lathe(sink, { ...g, y: [lean, 1, side] }, [[0, 0.1 * k, HOT], [0.12 * high, 0.19 * k, HOT], [0.36 * high, 0.17 * k, FLAME], [0.66 * high, 0.08 * k, RED], [high, 0.004, RED]], HOT, 8, STUFF.glow, 'none')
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
