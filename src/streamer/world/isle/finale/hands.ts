import { clamp } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/heap/gate'
import { wrap } from '../../ride/tuning'
import type { Input, State, Wheel } from '../../types'
import type { Skill } from '../cursor/riders'
import { cursorOf, flat, secs } from '../cursor/state'
import { tipOf } from '../cursor/deck'
import { BOX, RING } from './climb'
import { BUTTONS, LEDGE, LEFT, RIGHT, SILL } from './plan'
import { finaleOf, type Finale } from './state'
import { TIP, under } from './turn'

// Three people who play it, and the autopilot, who is the second of them. None of them knows more than one sees.

/** Seconds until he does something about what he sees; how far it may be off before he steers; how long he holds a key; how often he jumps when he should; and how often he takes the wrong key at first. */
const HANDS: Record<Skill, { late: number; dead: number; holds: number; jumps: number; wrong: number }> = {
  beginner: { late: 0.48, dead: 0.16, holds: 0.26, jumps: 0.35, wrong: 0.3 },
  average: { late: 0.3, dead: 0.1, holds: 0.14, jumps: 0.8, wrong: 0.08 },
  good: { late: 0.2, dead: 0.05, holds: 0.08, jumps: 1, wrong: 0 },
}
interface Mind { lean: number; till: number; space: number; seen: number[]; pressed: number; dice: number }
const minds = new WeakMap<State, Mind>()

export function finaleHands(s: State, skill: Skill = 'average'): Input {
  const me = finaleOf(s)
  if (!me?.phase) return {}
  let m = minds.get(s)
  if (!m) minds.set(s, (m = { lean: 0, till: 0, space: 0, seen: [], pressed: 0, dice: s.seed * 7 + 1 }))
  const h = HANDS[skill], r = s.ride as Wheel, roll = (): number => ((m.dice = (m.dice * 16807) % 2147483647) / 2147483647)
  // What he sees is a moment old.
  m.seen.push(r.lean)
  if (m.seen.length > 60) m.seen.shift()
  const lean = m.seen[Math.max(0, m.seen.length - 1 - Math.round(h.late * 60))]!
  const steer = (want: number): number => {
    if (s.tick < m.till) return m.lean
    if (want !== m.lean) m.till = s.tick + Math.round(h.holds * 60)
    return (m.lean = want)
  }
  switch (me.phase) {
    case 'climb': return climbs(me, s, h, m, lean, steer, roll)
    case 'rodeo': {
      // He leans over: the other way, quick. And some take the wrong key.
      if (Math.abs(lean) < 0.17) return { lean: steer(0) }
      const to = -Math.sign(lean)
      if (m.lean === 0 && s.tick >= m.till && roll() < h.wrong) {
        m.till = s.tick + 14
        return { lean: (m.lean = -to) }
      }
      return { lean: steer(to) }
    }
    case 'his': {
      if (me.asked) return { jump: pulses(m, s, 40) }
      const on = under(me.aim), b = BUTTONS.Cancel, [u, v] = [me.aim[0] + TIP.u, me.aim[1] + TIP.v]
      if (on === 'Cancel' && Math.hypot(...me.aimV) < 4) return { jump: pulses(m, s, 30) }
      return { lean: Math.abs(b.u - u) > 3 ? Math.sign(b.u - u) : 0, drive: Math.abs(b.v - v) > 2 ? Math.sign(b.v - v) : 0 }
    }
    case 'flies': {
      const d = cursorOf(s)?.hand?.deck
      if (!d) return {}
      const tip = tipOf(d), far = flat(tip, TOP), off = wrap(Math.atan2(-(TOP[2] - d.at[2]), TOP[0] - d.at[0]) - me.fly.yaw)
      if (me.on) return { drive: me.fly.v > 1.5 ? -1 : me.fly.v < -1.5 ? 1 : 0, jump: Math.abs(me.fly.v) < 3 && pulses(m, s, 26) }
      const turn = Math.abs(off) > 0.12 ? -Math.sign(off) : 0
      // Too near to turn into it: away from it once more.
      return { lean: steer(turn), drive: Math.abs(off) > 1 ? (me.fly.v > 6 ? -1 : 0.35) : me.fly.v > far * 0.7 + 3 ? -1 : 1 }
    }
    default: return {}
  }
}
/** Down for a tenth of a second, every so many ticks. */
function pulses(m: Mind, s: State, every: number): boolean {
  if (s.tick - m.pressed > every) m.pressed = s.tick
  return s.tick - m.pressed < 6
}

function climbs(me: Finale, s: State, h: (typeof HANDS)[Skill], m: Mind, lean: number, steer: (want: number) => number, roll: () => number): Input {
  const r = s.ride as Wheel, [u, v, w] = me.near, top = v > 0, mid = top ? LEDGE.w : SILL.mid
  if (secs(s, me.open) < 1.4 + h.late * 3) return {}
  // Along it, and back to its middle: out of the window is to his left on the way to the right, and to his right on the way back.
  const off = w - mid, front = (top ? LEFT : RIGHT) + clamp(off * (top ? 0.16 : -0.16), -0.5, 0.5), err = wrap(front - r.yaw)
  const want = Math.abs(lean) > 0.5 ? -Math.sign(lean) : err > h.dead ? -1 : err < -h.dead ? 1 : 0
  const way = top ? -1 : 1
  // Over a wave, if he thinks of it.
  if (m.space > 0) m.space--
  for (const k of me.waves) {
    const gap = (k.u - u) * way - (1.2 + secs(s, k.tick) * RING.fast), t = gap / (RING.fast + Math.max(0, r.v))
    if (gap > 0 && !k.met && t < 0.3 && t > 0.27 && roll() < h.jumps) m.space = 8
  }
  // A piece is marked before him, or missing.
  const box = me.swat?.kind === 'box' ? me.swat.u + BOX.half : me.cut?.gone ? me.cut.to : null
  const far = box === null ? Infinity : u - box, seen = me.swat?.kind !== 'box' || secs(s, me.swat.tick) > BOX.marked + h.late
  if (top && seen && far > -1 && far < 9) {
    if (me.cut?.gone && far < 1.9 && far > 0.4 && r.v > 6 && h.jumps > 0.9) m.space = 3
    else if (far > 0 && far < (r.v * r.v) / 8 + 1.6 && r.v > 0.5 && h.late < 0.45 && m.space === 0) return { drive: -1, lean: steer(want) }
    else if (far > 0 && far < 2.2 && r.v <= 0.6) return { lean: steer(want) }
  }
  return { drive: 1, lean: steer(want), jump: m.space > 2 }
}
