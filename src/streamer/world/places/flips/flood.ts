import { atIn, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { block, lathe } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Cone, type Site } from '../../types'
import { edge, F, GATE } from './plan'
import { beatOf, passes } from './quake'
import { C, strut } from './shapes'

// Floodlights on tall masts, as over every stadium. They go on when somebody comes in at the gate, one after the other, clack, clack; and their plugs are loose: with every landing of the car
// each goes out for a moment as the wave comes by.

const HIGH = 21
/** Where they stand, outside the rim, and how far they are turned from looking at the canvas. */
const MASTS: readonly (readonly [x: number, z: number])[] = [[267, -128], [241, -210.6], [184, -221.5], [126, -183], [201, -91.5]]
const headOf = ([x, z]: readonly [number, number]): Frame => turned([x, F + HIGH, z], Math.atan2(-(-150 - z), 199 - x) - Math.PI / 2 + Math.PI, 0.34)
const LAMPS: readonly V3[] = [-1, 0, 1].flatMap((i) => [-0.78, 0.78].map((j): V3 => [i * 1.62, j, 0.24]))
const light: RGB = [2.5, 2.75, 3]
/** Three of them do not look at the canvas but at the floor, where the way goes: a white pool of light each, and whoever rolls through it is the brightest thing here. Which mast, and where. */
const POOLS: readonly (readonly [mast: number, x: number, z: number, r: number])[] = [[4, 157.5, -127.5, 5.6], [0, 197, -139.5, 5.6], [1, 221, -152, 5.6]]

/** How bright number `i` is, 0 to 1: a tube like that needs a moment, and its plug is loose. */
const burns = (me: Flood, i: number, tick: number): number => {
  const t = tick - me.on[i]!
  return !me.on[i] || t < 0 ? 0 : tick < me.out[i]! ? 0.1 : t < 22 ? (t % 7 < 3 ? 0.75 : 0.15) : clamp(0.7 + (t - 22) / 90)
}
interface Flood { /** For each the tick at which it went on, 0 for off; and until when its plug has no contact. */ on: number[]; out: number[]; away: boolean }
export const flood: Actor<Flood> = {
  id: 'flips.flood', at: [199, F, -152], wakes: 190, seen: 330,
  begin: () => ({ on: MASTS.map(() => 0), out: MASTS.map(() => 0), away: true }),
  step(me, s) {
    const [x, y, z] = s.fall?.him.at ?? s.ride.at, beat = beatOf(s)
    const near = edge(x, z) < 3 || Math.hypot(x - GATE.x, z - GATE.z) < 13
    if (edge(x, z) > 45 && !s.held) me.away = true
    if (me.away && near) {
      me.away = false
      me.on = MASTS.map((_, i) => s.tick + 34 + i * 24)
    } else if (me.away) me.on = me.on.map((t) => (t && s.tick - t > 600 ? 0 : t))
    MASTS.forEach((m, i) => {
      if (me.on[i] === s.tick && y < F + 30) say(s, 'clack', 1, [m[0], F + HIGH * 0.5, m[1]], 0.8, 'flood')
      if (passes(beat, m[0], m[1])) me.out[i] = s.tick + 9
    })
  },
  lights: (me, s) => POOLS.flatMap(([i, x, z, r]): Cone[] => {
    const k = burns(me, i, s.tick)
    return k ? [{ at: [x, F, z], r, high: HIGH, hue: [1.1 * k, 1.08 * k, 1.04 * k], air: 0.12 * k }] : []
  }),
  draw(me, sink, s) {
    MASTS.forEach((m, i) => {
      const much = burns(me, i, s.tick), f = headOf(m)
      if (!much) return
      for (const [j, l] of LAMPS.entries()) {
        const k = much * (j === (i * 2 + 1) % 6 ? 0.25 : 1), n = 12, o = atIn(f, l)
        for (let a = 0; a < n; a++) {
          sink.room(3)
          for (const q of [null, a, a + 1]) {
            const p = q === null ? o : atIn(f, [l[0] + Math.cos((q / n) * Math.PI * 2) * 0.62, l[1] + Math.sin((q / n) * Math.PI * 2) * 0.62, l[2] - 0.05])
            sink.corner(p[0], p[1], p[2], f.z[0], f.z[1], f.z[2], [light[0] * k + 0.12, light[1] * k + 0.1, light[2] * k + 0.1], STUFF.glow)
          }
        }
      }
    })
  },
}

export function setFlood(site: Site): void {
  site.actor(flood)
  site.draw((s) => {
    for (const m of MASTS) {
      const [x, z] = m, f = headOf(m), foot = Math.min(F, site.land(x, z) || 0) - 0.5
      // Three legs that come together, with rungs between them.
      const leg = (k: number, u: number): V3 => { const a = k * 2.094 + 0.4, r = 1.3 * (1 - u) + 0.24; return [x + Math.cos(a) * r, foot + (F + HIGH - 0.6 - foot) * u, z + Math.sin(a) * r] }
      for (let k = 0; k < 3; k++) {
        strut(s, leg(k, 0), leg(k, 1), 0.1, C.blue)
        for (let i = 0; i < 5; i++) strut(s, leg(k, i / 5), leg(k + 1, (i + 1) / 5), 0.06, C.red)
      }
      block(s, f, [2.65, 1.62, 0.1], C.dark, 0.05, STUFF.metal)
      for (const l of LAMPS) lathe(s, { o: atIn(f, [l[0], l[1], 0]), x: f.x, y: f.z, z: f.y }, [[0, 0.42], [0.28, 0.74]], C.steel, 8, STUFF.metal, 'none')
    }
  }, { seen: 480 })
}
