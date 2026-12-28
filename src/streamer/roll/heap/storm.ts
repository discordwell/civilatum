import { atIn, dice, hex } from '../../deadwatch/ending/mesh'
import { courseOf } from '../course'
import { ease } from '../math'
import { point, stand } from '../model'
import { at } from '../toys'
import { T } from '../tuning'
import type { State, Thing } from '../types'
import { cloud as thunder } from '../props/storm'
import { slab, streak, type Part } from './draw'
import { model, put, toy } from './fit'

let dark: Float32Array, light: Float32Array

/** Where the cloud hangs over him, and how far the rain slants: a moment before the push, and harder while it blows. */
function cloud(s: State, t: Thing) {
  if (s.x < t.x - 1 || s.x > t.x + t.long || s.fall?.kind === 'well') return null
  const c = courseOf(s)
  const x = Math.min(t.x + t.long, Math.max(t.x, s.x + 0.3))
  const age = s.gust ? (s.tick - s.gust.tick) / 60 : 9
  const gust = ease(age / 0.3) * ease((T.gust.warn + T.gust.blow - age) / 0.2)
  const slant = s.gust ? s.gust.side * gust * (0.5 + ease((age - T.gust.warn) / 0.16) * 0.65) : 0
  const o = point(c, x, s.height + 5.74 - Math.min(0, slant) * 0.87, s.z * 0.4 - slant * 1.74)
  return { slant, f: { ...stand(c, x), o } }
}

/** A cloud as big as a car over him alone. The rain says where the wind will come from. */
export const storm: Part = {
  id: 'storm',
  way(m, c, a, b, i) {
    slab(m, c, a, b - 0.019, -1.3, 1.3, 0, 0.35, i % 2 ? 0x6787ad : 0x6382a8, 0x353857, 1)
    for (const k of [-1, 1]) {
      streak(m, c, a, k * dice(i + k), 0.78, 0.071, 0xb4ddf2)
      streak(m, c, a + 0.35, k * (0.1 + dice(i + k)), 0.41, 0.044, 0xf0faff)
    }
  },
  things: {
    cloud: {
      draw(m, _f, t, _l, s) {
        const k = cloud(s, t)
        if (!k) return
        const u = s.gust ? ((s.tick - s.gust.tick) / 60 - T.gust.warn) : 2
        const flash = ease((u + 0.1) / 0.1) * (1 - ease(u / 0.45))
        dark ??= model(thunder)
        light ??= model(q => thunder(q, undefined, 1))
        toy(m, flash ? model(q => put(q, dark, light, flash)) : dark, at(k.f, [0, -1.16, 0], -0.38), 0.92)
      },
      over(m, _f, t, _l, s) {
        const k = cloud(s, t)
        if (!k) return
        for (let i = 0; i < 46; i++) {
          const u = (s.tick * 0.028 + dice(i)) % 1
          const [across, deep] = [(dice(i + 60) - 0.5) * 4.6, (dice(i + 120) - 0.5) * 2.2]
          const p = (v: number, w: number) => atIn(k.f, [across + w, -0.7 - v * 4.96, deep + k.slant * v * 3.4])
          const end = Math.min(1, u + (s.gust ? 0.13 : 0.08))
          m.quad(p(u, -0.018), p(u, 0.018), p(end, 0.032), p(end, -0.032), k.f.z, hex(0xd8f0ff), 3)
        }
      },
    },
    gust: { draw() {} },
  },
}
