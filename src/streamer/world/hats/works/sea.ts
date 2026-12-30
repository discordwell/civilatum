import { add, dice, mul, type V3 } from '../../../deadwatch/ending/mesh'
import { bubble } from '../../cast/figures/seaside'
import { ways } from '../../isle/pocket/kind'
import { splash } from '../../isle/pocket/smoke'
import { say } from '../../ride/moments'
import { drop } from '../../ride/spray'
import { clamp } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import type { Look, State, Wheel } from '../../types'
import { visitors } from './deep'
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
    if (was < 1.6 && me.n >= 1.6) {
      me.tick = s.tick
      say(s, 'splash', 3, r.at, 0.7)
    }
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
      const k = (0.06 + 0.1 * ((i * 0.37) % 1)) * Math.min(1, u * 5) * (u > 0.94 ? 0.3 : 1)
      if (4.5 * u > me.n) continue
      bubble(sink, { o: add(top.o, [Math.cos(a + u * 3) * (0.2 + 0.4 * u), 4.5 * u, Math.sin(a + u * 3) * (0.2 + 0.4 * u)]), x: [k, 0, 0], y: [0, k, 0], z: [0, 0, k] })
    }
    visitors(sink, top.o, s.ride.at[1] + me.n, s.tick / 60, clamp((s.tick - me.tick) / 260))
  },
}
/** Whether the eye has gone under after him: isle/eyes.ts says it with every picture. */
export const eyeUnder = new WeakMap<State, boolean>()
/** Down there all that is far is green, and one does not see far; near by everything has its own colours, and the light has come through waves (draw/shade.ts, lamplight). */
export function sunkLook(s: State): Look | null {
  if (!sunk(s) || !eyeUnder.get(s)) return null
  return { weather: { top: [0.04, 0.5, 0.62], low: [0.1, 0.56, 0.62], sun: [0.25, 1, 0.2], glow: [0.92, 1.02, 1.1], shade: [0.5, 0.72, 0.8], haze: [7, 50], clouds: -0.25, rain: 0 } }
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
    const o: V3 = [r.at[0], y, r.at[2]], t = s.tick / 60, up: V3 = [0, 1, 0], fast = Math.abs(r.v)
    // Each rag of it is thrown where he is and stays behind there while he goes on: `life` seconds, from `bow` metres before his middle, with a speed of its own.
    const thrown = (i: number, life: number, one: (dice1: (k: number) => number, u: number, t: number) => { bow: number; side: number; v: V3; drags: number } & ({ rag: number; much: number } | { drop: number })): void => {
      const born = t / life + i * 0.618, u = born % 1, q = Math.floor(born) * 61 + i, age = u * life
      const p = one((k) => dice(q * 5 + k), u, age)
      const at = add(add(add(add(o, way, p.bow - fast * p.drags * age), right, p.side), p.v, age), up, -7.5 * age * age), v = add(add(p.v, way, -fast * p.drags * 0.5), up, -15 * age)
      if (at[1] < y - 0.15) return
      if ('rag' in p) splash(at, v, p.rag, p.much, q % 97)
      else drop(sink, at, p.drop, v)
    }
    // The bow opens the water: a low sheet of it goes over to each side, thin enough to see who swims there.
    for (let i = 0; i < 44; i++) {
      const k = i % 2 ? 1 : -1
      thrown(i, 0.46 + 0.02 * (i % 5), (d, u) => ({ bow: 1.05 - 1.2 * d(0), side: k * (0.45 + 0.25 * d(1)), v: add(mul(right, k * (1.5 + 2.1 * d(2)) * (0.5 + 0.5 * much)), up, (1.5 + 1.5 * d(3)) * much), drags: 0.75,
        rag: 0.13 + 0.12 * d(4) + 0.3 * u, much: (0.8 - 0.25 * d(1)) * (1 - u) ** 0.8 * much }))
    }
    // And a tail of it stands up behind the wheel, higher than he is.
    for (let i = 0; i < 30; i++) thrown(i + 50, 0.66 + 0.03 * (i % 7), (d, u) => ({ bow: -0.8, side: (d(0) - 0.5) * 0.5, v: add(mul(right, (d(1) - 0.5) * 2.2), up, (6.2 + 3.4 * d(2)) * (0.35 + 0.65 * much)), drags: 0.25 + 0.4 * d(3),
      rag: 0.15 + 0.1 * d(4) + 0.42 * u, much: 0.92 * (1 - u) ** 0.8 * much }))
    for (let i = 0; i < 26; i++) thrown(i + 90, 0.75, (d) => ({ bow: -0.6, side: (d(0) - 0.5) * 0.8, v: add(mul(right, (d(1) - 0.5) * 5), up, (3 + 5 * d(2)) * much), drags: 0.3 + 0.5 * d(3), drop: 0.018 + 0.03 * d(4) ** 2 }))
  },
}
