import { add, dice, turned, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { beginFall, say } from '../../../ride'
import type { Actor, Prop, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { each, HONEY, SILVER } from '../hut/timber'
import { MOLE, RAKE } from './plan'
import { limb } from './tools'

// A wooden rake that somebody has let lie with its teeth up. Everybody knows what comes now. The second time it goes all the way over, and hits somebody else.

const LONG = RAKE.long, HALF = 5.9, WOOD: RGB = [0.6, 0.52, 0.4]
/** Its head across, its handle along x; the teeth look up. */
function shape(s: Sink): void {
  limb(s, [[0, 0.3, -HALF], [0.06, 0.34, 0], [0, 0.3, HALF]], () => 0.33, each(SILVER, 2), ALP.beam, 8)
  for (let i = 0; i < 12; i++) {
    // One is missing, one is new.
    if (i === 8) continue
    const z = -HALF + 0.45 + i * ((HALF * 2 - 0.9) / 11), tip = 0.12 * (dice(i) - 0.5)
    limb(s, [[0, 0.2, z], [0.05 + tip * 0.5, 1.2, z + tip * 0.4], [0.16 + tip, 2.1, z + tip]], (u) => 0.135 - 0.075 * u, i === 3 ? [0.74, 0.62, 0.42] : each(WOOD, i, 0.2), ALP.beam, 7)
  }
  const bow = (k: number): V3[] => [[0.1, 0.34, 3.2 * k], [2.2, 0.42, 2.5 * k], [4.8, 0.45, 0.9 * k], [6.6, 0.42, 0.1 * k]]
  for (const k of [-1, 1]) limb(s, bow(k), () => 0.16, each(HONEY, 3 + k), ALP.beam, 7)
  limb(s, Array.from({ length: 13 }, (_, i): V3 => [0.1 + (i / 12) * LONG, 0.36 + 0.1 * Math.sin(i * 0.8), 0.13 * Math.sin(i * 0.55)]), (u) => 0.33 - 0.06 * u, each(WOOD, 9, 0.05), ALP.beam, 10)
}
/** It moves, but it goes to the painter as a copy and not through anybody's hands: so its grain lies along it and comes with it. */
const RAKE_IT: Prop = { id: 'meadow.rake', draw: shape, seen: 330 }
interface RakeMe {
  /** How far its handle has come up, 0 lying, a half turn over on the other side; and how fast, in radians and seconds. */
  a: number; v: number
  /** How often somebody has rolled over it; what becomes of it this time; and since when. */
  n: number; goes: 'lies' | 'up' | 'stands' | 'back' | 'over'; since: number
  /** It has struck: whom, and at which tick. */
  hit: number
}
const RAKED = 'meadow.rake'
export const rakeOf = (s: State): RakeMe | undefined => s.cast[RAKED] as RakeMe | undefined

export function rake(site: Site): void {
  const [x, z] = RAKE.at, y = site.land(x, z), f = turned([x, y, z], RAKE.yaw), end = add([x, y, z], f.x, LONG), other = add([x, y, z], f.x, -LONG)
  // It lies on the ground at both ends, whichever way it lies.
  const rests = Math.atan2(site.land(end[0], end[2]) - y - 0.1, LONG), beyond = Math.PI - Math.atan2(site.land(other[0], other[2]) + 1.4 - y, LONG)
  const lies = new Float32Array(12), goes = (me: RakeMe, s: State, to: RakeMe['goes']): void => { me.goes = to; me.since = s.tick }
  const actor: Actor<RakeMe> = {
    id: RAKED, at: [x, y, z], wakes: 90, seen: 330, sudden: true,
    begin: () => ({ a: rests, v: 0, n: 0, goes: 'lies', since: 0, hit: 0 }),
    step(me, s, w) {
      const r = s.ride, d = [r.at[0] - x, r.at[2] - z] as const, along = d[0] * f.x[0] + d[1] * f.x[2], across = d[0] * f.z[0] + d[1] * f.z[2], t = (s.tick - me.since) / 60
      if (me.goes === 'lies') {
        // Whoever has seen it goes round and comes back: somebody has turned it over again.
        if (me.a > 1 && t > 20 && Math.hypot(...d) > 70) me.a = rests
        if (me.a > 1 || s.fall || r.air || Math.abs(along) > 1.25 || Math.abs(across) > HALF || Math.abs(r.v) < 1 || Math.abs(r.at[1] - y) > 2.5) return
        me.n++
        me.v = me.n % 2 ? 3.7 : 4.3
        goes(me, s, 'up')
        say(s, 'creak', 2, r.at, 0.8, 'rake')
        return
      }
      me.a += me.v / 60
      if (me.goes === 'up') {
        if (me.n % 2 && !me.hit && me.a > 0.85 && Math.abs(across) < 2.3 && Math.abs(along) < 5 && !s.fall && r.kind === 'wheel') {
          me.hit = s.tick
          say(s, 'tonk', 4, add(r.at, [0, 3, 0]), 1, 'rake')
          say(s, 'rake', 3, r.at)
          beginFall(w, s, 'bonk')
          me.v *= 0.3
        }
        if (me.n % 2 === 0) {
          // Up there it stands for as long as one needs to see what is on the other side.
          if (me.a > 1.62) { me.v = 0.42; goes(me, s, 'over') }
        }
        else if (me.a > 1.5) {
          me.v = 0
          goes(me, s, 'stands')
        }
        return
      }
      if (me.goes === 'stands') {
        // It thinks about it.
        me.v = 0.35 * Math.cos(t * 7) * Math.exp(-t * 1.6)
        if (t > 1.1) { me.v = -0.12; goes(me, s, 'back') }
        return
      }
      me.v += (me.goes === 'over' ? 2.2 : -2.2) * Math.max(0.12, Math.abs(Math.cos(me.a))) / 60
      if (me.goes === 'back' ? me.a > rests : me.a < beyond) return
      me.a = me.goes === 'back' ? rests : beyond
      say(s, 'tonk', me.goes === 'back' ? 2 : 4, me.goes === 'back' ? end : [MOLE[1]![0], y + 2, MOLE[1]![1]], 0.8, me.goes === 'back' ? 'rake' : 'mole')
      me.hit = me.goes === 'over' ? s.tick : 0
      me.v = 0
      goes(me, s, 'lies')
    },
    copies(me) {
      const c = Math.cos(me.a), n = Math.sin(me.a), up = 0.05 + 0.5 * Math.max(0, -c)
      lies.set([f.o[0], f.o[1] + up, f.o[2], f.x[0] * c, n, f.x[2] * c, -f.x[0] * n, c, -f.x[2] * n, ...f.z])
      return [{ prop: RAKE_IT, at: lies, n: 1 }]
    },
    draw() {},
  }
  site.actor(actor)
}
