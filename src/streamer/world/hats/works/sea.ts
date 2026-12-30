import { add, ball, dice, hex, mul, type V3 } from '../../../deadwatch/ending/mesh'
import { ways } from '../../isle/pocket/kind'
import { smoke } from '../../isle/pocket/smoke'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import { STUFF, type Look, type State, type Wheel } from '../../types'
import { eases, type Work } from './work'

// Two for the water.

/** How far under water he is, in metres, where he rolls on its ground; 0 anywhere else. */
export const sunk = (s: State): number => (s.top?.id === 'fish' ? s.top.n : 0)

/** With a goldfish bowl on his head he has his air with him: the cheese rolls on along the bottom of the sea. */
export const fish: Work = {
  id: 'fish',
  rides(me, s, w, r, c) {
    c.deep = true
    const level = waterAt(w, r.at[0], r.at[2])
    const was = me.n
    me.n = level === null ? 0 : Math.max(0, level - r.at[1])
    eases(me, me.n > 2, 0.1, 0.1)
    if (was < 1.6 && me.n >= 1.6) say(s, 'splash', 3, r.at, 0.7)
    if (me.n < 2) return
    // The water carries a part of him.
    c.light = 0.45
    c.falls = 5
    if (s.tick % 50 === 0) say(s, 'bubble', 1, r.at, 0.5)
  },
  draws(sink, me, s, _shot, top) {
    if (me.on < 0.3) return
    for (let i = 0; i < 12; i++) {
      const u = (s.tick / 90 + i * 0.283) % 1, a = i * 2.4
      const k = (0.05 + 0.09 * ((i * 0.37) % 1)) * Math.min(1, u * 5) * (u > 0.94 ? 0.3 : 1)
      if (4.5 * u > me.n) continue
      ball(sink, { o: add(top.o, [Math.cos(a + u * 3) * (0.2 + 0.4 * u), 4.5 * u, Math.sin(a + u * 3) * (0.2 + 0.4 * u)]), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [k, k, k], [0.85, 1, 1], STUFF.gloss, 7)
    }
  },
}
/** Whether the eye has gone under after him: isle/eyes.ts says it with every picture. */
export const eyeUnder = new WeakMap<State, boolean>()
/** Down there the light is green, and one does not see far. */
export function sunkLook(s: State): Look | null {
  if (!sunk(s) || !eyeUnder.get(s)) return null
  return { weather: { top: [0.05, 0.42, 0.55], low: [0.07, 0.5, 0.58], sun: [0.2, 1, 0.15], glow: [0.62, 0.95, 0.9], shade: [0.2, 0.5, 0.62], haze: [4, 58], clouds: -0.25, rain: 0 } }
}

/** A duck cannot sink, and is quicker than anybody. */
export const duck: Work = {
  id: 'duck',
  rides(me, s, _w, r, c) {
    c.swims = 10
    const on = r.wet > 0.4 && !s.fall
    eases(me, on, 0.2, 0.1)
    if (!on) return
    r.log = undefined
    if (me.n++ % 46 === 0 && Math.abs(r.v) > 3) say(s, 'quack', 1, r.at, 0.6, 'hat')
  },
  draws(sink, me, s) {
    const r = s.ride as Wheel, much = me.on * clamp((Math.abs(r.v) - 2) / 6)
    if (much < 0.05) return
    const fore = Math.sign(r.v), { ahead, right } = ways(r), way = mul(ahead, fore), y = r.at[1] + Math.max(0, r.radius * 0.5) - 0.42
    const o: V3 = [r.at[0], y, r.at[2]], t = s.tick / 60
    // A wave to each side of him that stands up, breaks and runs out behind, like a speedboat's.
    for (const k of [-1, 1]) {
      const n = 14
      const at = (i: number, up: number, out: number): V3 => {
        const u = i / n, back = 1.3 - 11 * u, side = 0.55 + 5.4 * u ** 0.85 + out
        const high = (1.35 * Math.sin(Math.min(1, u * 5 + 0.12) * Math.PI * 0.5) * (1 - u) ** 1.6 + 0.1 * Math.sin(t * 17 + i * 1.7)) * much
        return add(add(add(o, way, back), right, k * side), [0, 1, 0], Math.max(0.02, up * high))
      }
      for (let i = 0; i < n; i++) {
        const face: V3 = add(mul(right, -k * 0.6), [0, 1, 0], 0.8)
        sink.quad(at(i, 0, 0.85), at(i + 1, 0, 0.85), at(i + 1, 1, 0.3), at(i, 1, 0.3), add(mul(right, k * 0.7), [0, 1, 0], 0.7), SEA, STUFF.flat)
        sink.quad(at(i, 1, 0.3), at(i + 1, 1, 0.3), at(i + 1, 0, -0.35), at(i, 0, -0.35), face, WHITE, STUFF.flat)
        // Spray off its crest.
        const life = (t * 1.9 + i * 0.37) % 1, c = at(i, 1, 0.3)
        smoke(sink, add(add(add(c, right, k * 0.9 * life), way, -1.6 * life), [0, 1, 0], 0.7 * life - 0.9 * life * life), (0.25 + 0.6 * life) * (1 - i / n) * much, FOAM, 0.8 * (1 - life))
      }
    }
    // And up behind the wheel, higher than he is.
    for (let i = 0; i < 34; i++) {
      const life = 0.62 + 0.3 * dice(i * 3), born = t / life + i * 0.618, u = born % 1, q = Math.floor(born) * 34 + i
      const [a, b, c] = [dice(q), dice(q + 1), dice(q + 2)], v = u * life
      const p = add(add(add(o, way, -0.7 - (3 + 5 * a) * v), right, (b - 0.5) * (0.6 + 4 * v)), [0, 1, 0], (6.4 + 3.4 * c) * v * much - 11 * v * v)
      if (p[1] < y - 0.1) continue
      if (i % 3) ball(sink, { o: p, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.07 + 0.08 * a, 0.09 + 0.1 * a, 0.07 + 0.08 * a], i % 2 ? FOAM : SEA, STUFF.gloss, 6)
      else smoke(sink, p, 0.35 + 0.9 * u, FOAM, 0.7 * (1 - u))
    }
  },
}
const FOAM = hex(0xf7fdff), SEA = hex(0x86d6dc), WHITE = hex(0xeaf8f8)
