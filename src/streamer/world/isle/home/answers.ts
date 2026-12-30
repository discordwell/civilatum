import { add, cross, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { brought } from '../lift'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Shot, type Site } from '../../types'
import { clamp } from './sums'

// The green thing sits on the top of the mountain beside the light it wanted to, and hears him, wherever he is: as often as he squeaks, so often it shines.

const LATE = 32, SHINES = 30
interface Answers { due: number[] }
export function answers(site: Site): void {
  const [x, y, z] = [-3.1, 75.4, -8.4]
  site.actor({
    id: 'home.light', at: [x, y, z], wakes: 1e5, seen: 1e5, hears: 1e5,
    begin: () => ({ due: [] }),
    heard(me, s) { if (brought(s, 'green')) me.due = [...me.due, s.tick + LATE].slice(-8) },
    step(me, s) {
      if (!me.due.length) return
      const { at } = s.ride, l = Math.hypot(x - at[0], z - at[2]) || 1
      // It is far away, and still one hears it: from over there.
      if (me.due.includes(s.tick)) say(s, 'plays', 1, [at[0] + ((x - at[0]) / l) * Math.min(l, 14), at[1] + 4, at[2] + ((z - at[2]) / l) * Math.min(l, 14)], 0.9, `vibes:${79 + 2 * (me.due.indexOf(s.tick) % 3)}`)
      if (me.due.every((t) => s.tick - t > SHINES)) me.due = []
    },
    draw(me, sink, s, shot) { for (const t of me.due) star(sink, [x, y + 3, z], shot, (s.tick - t) / SHINES, s.night ?? 0) },
  } satisfies Actor<Answers>)
}

/** A light with eight points, turned to the eye, and a beam of it straight up; as large in the picture from the sea as from the foot of the mountain. */
function star(s: Sink, o: V3, shot: Shot, u: number, night: number): void {
  if (u <= 0 || u >= 1) return
  const k = Math.min(1, u * 7) * clamp((1 - u) * 1.7), far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]), r = clamp(far * 0.055, 3, 24) * k
  const z = unit([shot.at[0] - o[0], shot.at[1] - o[1], shot.at[2] - o[2]]), x = unit(cross([0, 1, 0], z)), y = cross(z, x), c: RGB = night > 0.5 ? [0.1, 1.5, 0.42] : [0.2, 2.1, 0.62], white: RGB = [1.3, 2.2, 1.5]
  const p = (a: number, l: number, on = 0): V3 => add(add(add(o, x, Math.cos(a) * l), y, Math.sin(a) * l), z, on)
  s.room(8 * 6 + 12)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI + 0.39 * u, l = r * (i % 2 ? 0.55 : 1), w = 0.2
    for (const [q, colour] of [[[p(a, l), p(a + w, r * 0.24), p(a - w, r * 0.24)], c], [[p(a, r * 0.42, 0.2), p(a + 0.4, r * 0.2, 0.2), p(a - 0.4, 0, 0.2)], white]] as const) for (const v of q) s.corner(v[0], v[1], v[2], z[0], z[1], z[2], colour, STUFF.glow)
  }
  const w = clamp(far * 0.004, 0.25, 1.6) * k, high = 70
  const q = (side: number, up: number, wide: number): V3 => add(add(o, x, side * wide), [0, 1, 0], up)
  s.quad(q(-1, 0, w), q(1, 0, w), q(1, high, w * 0.15), q(-1, high, w * 0.15), z, c, STUFF.glow)
}
