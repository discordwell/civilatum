import { atIn, dice, hex } from '../../deadwatch/ending/mesh'
import { along } from '../arcs'
import { courseOf, floor } from '../course'
import { clamp, ease, mix } from '../math'
import { point, stand } from '../model'
import { at } from '../toys'
import { T } from '../tuning'
import type { State, Thing } from '../types'
import { cloud as thunder } from '../props/storm'
import { slab, streak, type Part } from './draw'
import { model, put, toy } from './fit'

let dark: Float32Array, light: Float32Array

/** Where he is along the way, in a fall too: there he does not come to where he goes on before he is there. */
function whereabouts(s: State) {
  const f = s.fall
  return f ? mix(s.x, courseOf(s).shape.xAt(along(f.mouse, f.time).turn), ease(f.time / 0.3)) : s.x
}

/** Where the cloud hangs, and how far the rain slants: a moment before the push, and harder while it blows. It waits for him at
 * the foot of the storm, hangs over him alone, bends down after him when he falls, and on the tower it has run dry. */
function cloud(s: State, t: Thing) {
  const c = courseOf(s)
  const him = whereabouts(s), end = t.x + t.long
  const x = clamp(him + 0.3, t.x, end)
  const over = 1 - ease((Math.abs(him + 0.3 - x) - 0.5) / 2.5)
  const size = 1 - ease((him - end - 1.5) / 7)
  const age = s.gust ? (s.tick - s.gust.tick) / 60 : 9
  const gust = ease(age / 0.3) * ease((T.gust.warn + T.gust.blow - age) / 0.2)
  const slant = s.gust ? s.gust.side * gust * (0.5 + ease((age - T.gust.warn) / 0.16) * 0.65) : 0
  const way = floor(c, x)
  // As his cheese comes in under him he hops, and the cloud with him: his helmet would be in it.
  const f = s.fall
  const hop = f ? 0.9 * Math.sin(Math.PI * clamp((f.time - f.scoop + 0.15) / (f.last - f.scoop + 0.15))) : 0
  const up = way + over * (Math.max(-3, s.height - way) + hop)
  const z = f ? s.z * (1 - ease(f.time / 0.3)) : s.z
  const o = point(c, x, up + 5.74 - Math.min(0, slant) * 0.87, z * 0.4 * over - slant * 1.74)
  return { slant, over, size, f: { ...stand(c, x), o } }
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
        if (!k.size) return
        const u = s.gust ? ((s.tick - s.gust.tick) / 60 - T.gust.warn) : 2
        const flash = ease((u + 0.1) / 0.1) * (1 - ease(u / 0.45))
        dark ??= model(thunder)
        light ??= model(q => thunder(q, undefined, 1))
        toy(m, flash ? model(q => put(q, dark, light, flash)) : dark, at(k.f, [0, -1.16 * k.size, 0], -0.38), 0.92 * k.size)
      },
      over(m, _f, t, _l, s) {
        const k = cloud(s, t)
        for (let i = 0; i < 46 * k.over; i++) {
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
