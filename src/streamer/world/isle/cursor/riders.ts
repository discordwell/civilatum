import { dice } from '../../../deadwatch/ending/mesh'
import { along } from '../../places/ring/road'
import { clamp, wrap } from '../../ride/tuning'
import type { Input, State } from '../../types'
import { cutOf } from './boxes'
import { facing } from './chase'
import { gap, isOn } from './ringroad'
import { ringAt } from './rings'
import { cursorOf } from './state'
import { KINDS } from './things'

// Three people whom the arrow is after, for chase.check.ts and for films of it (part.tsx, world.run(600, 'good')).

/** Seconds until he sees a thing and does something about it; how far off he lets it get before he steers; how often he jumps when he should; what he leaves for luck. */
export const HANDS = {
  beginner: { late: 0.55, dead: 0.2, jumps: 0.35, room: 0.5, holds: 0.3 },
  average: { late: 0.32, dead: 0.1, jumps: 0.75, room: 0.9, holds: 0.14 },
  good: { late: 0.2, dead: 0.05, jumps: 1, room: 0.95, holds: 0.07 },
}
export type Skill = keyof typeof HANDS
export interface Mind { lean: number; till: number; space: number; want: number }

/** Keys as such a person would have them down now. */
export function hands(s: State, skill: Skill, m: Mind): Input {
  const h = HANDS[skill], me = cursorOf(s), r = s.ride
  const on = isOn(s, 30)
  if (!on || !me || r.kind !== 'wheel') return { drive: 1 }
  const way = me.chase?.way ?? on.way, side = on.way === way ? on.side : -on.side
  const seen = (tick: number): boolean => s.tick - tick > h.late * 60
  // Whatever is in the way: how far ahead its middle is, how far to the right, and half its sides.
  const list: { d: number; side: number; a: number; b: number; wide: boolean }[] = []
  const at = (x: number, z: number): { d: number; side: number } => {
    const p = isOn({ ...s, fall: null, ride: { ...r, at: [x, 0, z] } } as State, 60)
    if (!p) return { d: 999, side: 0 }
    return { d: gap(on.s, p.s) * way, side: p.way === way ? p.side : -p.side }
  }
  for (const b of me.boxes) {
    const c = cutOf(s, b.id)
    // What takes one along one wants to be in, once one has seen it.
    if (!c || b.thing || b.id.startsWith('e') || (skill !== 'beginner' && me.play?.kind === 'drag' && b.id === me.play.id && b.is === 'marked') || (c.moved && me.play?.id === b.id && on.side < 99 && at(c.at[0], c.at[2]).d < 3) || (b.is !== 'gone' && !(b.is === 'marked' && seen(b.tick)))) continue
    list.push({ ...at(c.at[0], c.at[2]), a: c.half[0], b: c.half[2], wide: c.half[2] > 5 })
  }
  for (const d of me.things) if (d.is === 'lies' || seen(d.tick)) {
    const k = KINDS[d.kind]!
    list.push({ ...at(d.at[0], d.at[2]), a: Math.max(k.half[0], k.half[2]) * d.size, b: Math.max(k.half[0], k.half[2], 1) * d.size, wide: false })
  }
  // One after the other: first past this one, then past the next.
  const near = list.filter((q) => q.d > -q.a - 0.6 && q.d < 27).sort((a, b) => a.d - b.d)
  let [best, cost] = [0, Infinity]
  for (let c = -10; c <= 10; c += 0.5) {
    let k = Math.abs(c) * (Math.abs(c) > 3.6 ? 0.5 : 0.1) + Math.abs(c - side) * 0.12
    for (const [i, q] of near.entries()) if (Math.abs(c - q.side) < q.b + h.room && !(q.wide && skill === 'good')) k += [40, 1.2, 0.3][i] ?? 0
    if (k < cost) [best, cost] = [c, k]
  }
  m.want += (best - m.want) * 0.2
  const yaw = along(on.s + way * 5).yaw + (way > 0 ? 0 : Math.PI)
  const err = wrap(yaw - clamp((m.want - side) * 0.16, -0.62, 0.62) - r.yaw)
  // He holds a key for a moment, and lets go before the wheel is over.
  if (s.tick >= m.till) {
    const lean = Math.abs(r.lean) > 0.5 ? -Math.sign(r.lean) : err > h.dead ? -1 : err < -h.dead ? 1 : 0
    if (lean !== m.lean) m.till = s.tick + Math.round(h.holds * 60)
    m.lean = lean
  }
  // Space: over a ring, and over a hole that takes all of the road.
  const hole = near.find((q) => q.wide && q.d - q.a > 0 && q.d - q.a < 8)
  const ring = (s.rings ?? []).map((q) => ({ q, d: Math.hypot(q.at[0] - r.at[0], q.at[2] - r.at[2]), r: ringAt((s.tick - q.tick) / 60).r })).find((q) => q.d > q.r)
  const dares = dice(Math.floor((me.chase?.i ?? 0) * 7.3 + (me.chase?.k ?? 0) + s.seed)) < h.jumps
  if (dares && skill === 'good' && hole) m.space = hole.d - hole.a > 1.1 ? 2 : 0
  else if (dares && ring) {
    const t = (ring.d - ring.r) / (15 + Math.max(0, r.v))
    m.space = t < 0.42 && t > 0.13 ? 2 : 0
  } else m.space = 0
  const front = facing(me.chase) ? -1 : 1
  // Whoever sees that he will not get round it in time brakes, but for a beginner.
  const stops = hole && skill !== 'beginner' && !m.space && Math.abs(hole.side - side) < hole.b && hole.d - hole.a < (r.v * r.v) / 8 + 1.2 && r.v > 1.5
  return { drive: stops ? -1 : 1, lean: m.lean * front, jump: m.space > 0 }
}

const minds = new WeakMap<State, Mind>()
/** The same with a memory of his own. */
export function rides(s: State, skill: Skill): Input {
  const m = minds.get(s) ?? { lean: 0, till: 0, space: 0, want: 0 }
  minds.set(s, m)
  return hands(s, skill, m)
}
