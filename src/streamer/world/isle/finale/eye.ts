import { add, clamp, lerp, mix3, smooth, sub } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/heap/gate'
import { fit } from '../../ride/lent'
import type { Eye, State, V3 } from '../../types'
import { deckFrame } from '../cursor/deck'
import { flat } from '../cursor/state'
import { cursorOf, secs } from '../cursor/state'
import { towerHigh } from '../../ride/hats'
import { OPENS } from './climb'
import { at, HOME, LEDGE, LIFT, SILL } from './plan'
import { HANGS } from './rodeo'
import { finaleOf, type Finale } from './state'
import { beats } from './turn'

// From where one sees it. On the window from the front, as the climb is seen: so he, what is written there and the island behind the glass are in one picture. On the arrow from
// behind it. And while he finds out that it is his nothing in the picture moves but he and the arrow.

/** Where it wants to be; how soon it is there; and whether it goes along with him meanwhile. */
interface Wish { at: V3; aim: V3; wide: number; soon: number; along: 0 | 1; up?: V3 }
interface Cam { tick: number; phase: string; at: V3; aim: V3; up: V3; wide: number; him: V3 }
const cams = new WeakMap<State, Cam>()

function climbs(me: Finale, s: State): Wish {
  const [u, v] = me.near, t = secs(s, me.open), tall = clamp(towerHigh(s) / 8)
  if (me.phase === 'slides') return { at: at(u + 3, v + 1.5, 17), aim: at(u - 1, v - 1.5, 1), wide: 0.92, soon: 7, along: 1 }
  // First all of it, from the far side of nothing; then to him, or as soon as he sets out.
  const sets = Math.abs(u - HOME) > 3
  if (v < 0 && t < (sets ? OPENS.straight : OPENS.empty + 0.5) && !me.ups) {
    if (t < OPENS.clicks) return { at: at(HOME - 7, SILL.v + 3, 21), aim: at(HOME - 1, SILL.v + 5.5, 0), wide: 0.95, soon: 9, along: 0 }
    return { at: at(5, SILL.v + 13, 84), aim: at(1, -3.5, 0), wide: 0.9, soon: 3.4, along: 0 }
  }
  if (me.phase === 'lifts') return { at: at(LIFT.u - 9, v + 4.5 + tall * 2, 19 + tall * 5), aim: at(LIFT.u - 5.5, v + 2.4 + tall * 2, 1), wide: 0.92, soon: 4, along: 1 }
  if (v < 0) return { at: at(u + 2.5, SILL.v + 5 + tall * 2, SILL.mid + 16 + tall * 6), aim: at(u + 4.5, SILL.v + 4 + tall * 2, 0), wide: 0.92, soon: 3.2, along: 1 }
  // Along the top one looks down past him, through the glass. At its end the arrow has to be in the picture too.
  const end = me.stuck ? smooth((-u - 20) / 18) : 0
  return { at: at(u - 2.5 - 6 * end, LEDGE.v + 6.4 + tall * 2.4 + end * 1.5, LEDGE.w + 16.5 + tall * 6 + end * 5), aim: at(u - 5 - 7 * end, LEDGE.v + 0.4 + tall * 2 - end, LEDGE.w), wide: 0.92, soon: 3.2, along: 1 }
}

function wish(me: Finale, s: State): Wish | null {
  const d = cursorOf(s)?.hand?.deck, him = s.fall?.him.at ?? s.ride.at, t = secs(s, me.tick)
  switch (me.phase) {
    case 'climb':
    case 'lifts':
    case 'slides': return climbs(me, s)
    case 'rodeo': {
      if (!d) return null
      if (t < 0.85) return { at: at(-70, LEDGE.v + 8.5, 20), aim: at(-60, LEDGE.v + 0.5, LEDGE.w), wide: 0.92, soon: 4, along: 0 }
      // Behind it and to its right, as he is behind his wheel on the ground.
      const [c, n] = [Math.cos(d.yaw), Math.sin(d.yaw)], to = (a: number, r: number, y: number): V3 => [him[0] + c * a + n * r, him[1] + y, him[2] - n * a + c * r]
      const k = deckFrame(d).y
      return { at: to(-15, 5.5, 6.4), aim: to(7, 0.5, 1.2), wide: 1.05, soon: 5, along: 1, up: [k[0] * 0.16, 1, k[2] * 0.16] }
    }
    case 'thrown': {
      const u = smooth(t / (me.way?.long ?? 1))
      return { at: add(him, [lerp(-9, 2.5, u), lerp(5, 6.5, u), -17]), aim: add(him, [lerp(2, 5, u), -0.4, 0]), wide: 0.98, soon: 5, along: 1 }
    }
    case 'gives': {
      const b = beats(me), k = smooth((t - b.you) / 1.2)
      return { at: at(HANGS.u - 1.5 - 1.4 * k, HANGS.v + 9.5 - 1.6 * k, HANGS.w + 17.5 - 4.5 * k), aim: at(HANGS.u - 4 - 2.4 * k, HANGS.v + 1.5 + 0.5 * k, HANGS.w - 1.5), wide: 0.92, soon: t < b.you ? 3.4 : 2.6, along: 0 }
    }
    case 'his': {
      const [u, v] = me.aim
      return { at: at(clamp(u, -36, 40) * 0.92, v + 10, HANGS.w + 25), aim: at(clamp(u, -40, 44) * 0.96 - 2, clamp(v, -24, 24) - 0.5, 4), wide: 1, soon: 2.8, along: 0 }
    }
    case 'folds':
    case 'flies':
    case 'hops': {
      if (!d) return null
      const v = Math.abs(me.fly.v) / 46, far = me.phase === 'folds' ? 1 : v, high = me.has?.is === 'carries' ? 5 : 0
      const [c, n] = [Math.cos(d.yaw), Math.sin(d.yaw)], to = (a: number, r: number, y: number): V3 => [d.at[0] + c * a + n * r, d.at[1] + y, d.at[2] - n * a + c * r]
      const own: Wish = { at: to(-20 - 5 * far - high, 4.5, 11 + 1.5 * far + high), aim: to(9 + 10 * far, 1, -2.5 - 3 * far), wide: 0.98 + 0.12 * far, soon: me.phase === 'folds' ? 2.4 : 4, along: 1 }
      if (me.phase === 'hops') return { ...own, at: add(TOP, [-13, 6, -9]), aim: add(TOP, [0, 2.4, 0]), wide: 0.92, soon: 3.4, along: 0 }
      // On the way to the button it is that at which one looks.
      const k = me.own ? 0 : 0.62 * (1 - smooth((flat(d.at, TOP) - 120) / 80)) * smooth((flat(d.at, TOP) - 12) / 20)
      return { ...own, aim: mix3(own.aim, TOP, k) }
    }
    default: return null
  }
}

/** Null: his own. For Game.eye, before all others of the island. */
export function finaleEye(s: State, own: Eye, shape: number): Eye | null {
  const me = finaleOf(s), to = me?.phase ? wish(me, s) : null
  if (!me || !to) {
    cams.delete(s)
    return null
  }
  const him = s.fall?.him.at ?? s.ride.at, wide = fit(to.wide, shape), up = to.up ?? [0, 1, 0]
  let c = cams.get(s)
  // From the climb he comes out of the dark, and there is nothing to go over from.
  if (!c || s.tick < c.tick || s.tick - c.tick > 60) cams.set(s, (c = { tick: s.tick, phase: me.phase!, at: me.own ? own.at : to.at, aim: me.own ? own.aim : to.aim, up, wide: me.own ? own.wide : wide, him }))
  for (let left = s.tick - c.tick; left > 0; left--) {
    const k = 1 - Math.exp(-to.soon / 60), by: V3 = to.along ? mix3([0, 0, 0], sub(him, c.him), 1 / left) : [0, 0, 0]
    c.him = to.along ? add(c.him, by) : him
    c.at = mix3(add(c.at, by), to.at, k)
    c.aim = mix3(add(c.aim, by), to.aim, Math.min(1, k * 1.25))
    c.up = mix3(c.up, up, k)
    c.wide = lerp(c.wide, wide, k)
  }
  Object.assign(c, { tick: s.tick, phase: me.phase, him })
  return { ...own, at: c.at, aim: c.aim, up: c.up, wide: c.wide, on: add(him, [0, 2, 0]) }
}
