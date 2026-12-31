import { add, clamp, lerp, mix3, smooth, sub } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/heap/gate'
import { fit } from '../../ride/lent'
import type { Eye, State, V3, World } from '../../types'
import { deckFrame } from '../cursor/deck'
import { flat } from '../cursor/state'
import { cursorOf, secs } from '../cursor/state'
import { towerHigh } from '../../ride/hats'
import { OPENS } from './climb'
import { at, HOME, LEDGE, LIFT, SILL } from './plan'
import { HANGS } from './rodeo'
import { finaleOf, type Finale } from './state'
import { beats, FOLD, seenFrom } from './turn'

// From where one sees it. On the window from the front, as the climb is seen: so he, what is written there and the island behind the glass are in one picture. On the arrow from
// behind it. And while he finds out that it is his nothing in the picture moves but he and the arrow.

/** Where it wants to be; how soon it is there; and whether it goes along with him meanwhile. */
interface Wish { at: V3; aim: V3; wide: number; soon: number; along: 0 | 1; up?: V3; /** Never nearer to him than that, in metres. */ off?: number }
interface Cam { tick: number; phase: string; at: V3; aim: V3; up: V3; wide: number; him: V3 }
const cams = new WeakMap<State, Cam>()

/** `room`: 1 in a wide picture, 0 in one that is held upright: there he stays in the middle of it, or he is out of it. */
function climbs(me: Finale, s: State, room: number, shape: number): Wish {
  const [u, v] = me.near, t = secs(s, me.open), tall = clamp(towerHigh(s) / 8)
  if (me.phase === 'slides') return { at: at(u + 2, v + 1.2, 12), aim: at(u - 0.8, v - 0.9, 1), wide: 0.92, soon: 7, along: 1 }
  // First all of it, from the far side of nothing; then to him, or as soon as he sets out.
  const sets = Math.abs(u - HOME) > 3
  if (v < 0 && t < (sets ? OPENS.straight : OPENS.empty + 0.5) && !me.ups) {
    // It goes back as the arrow comes to click: then there is room for it.
    if (t < OPENS.clicks - 0.3) return { at: at(HOME - 7, SILL.v + 3, 21), aim: at(HOME - 1, SILL.v + 5.5, 0), wide: 0.95, soon: 9, along: 0 }
    // All of it, in a picture that is held upright too.
    return { at: at(5, SILL.v + 13, 84 * Math.max(1, 1.12 / shape)), aim: at(1, -3.5, 0), wide: 0.9, soon: 3.4, along: 0 }
  }
  if (me.phase === 'lifts') return { at: at(LIFT.u - 7 * room, v + 6.5 + tall * 2, 18 + tall * 5), aim: at(LIFT.u - 4.5 * room, v + 1 + tall * 2, 1), wide: 0.92, soon: 4, along: 1 }
  if (v < 0) return { at: at(u + 2.5, SILL.v + 5 + tall * 2, SILL.mid + 16 + tall * 6), aim: at(u + 0.5 + 4 * room, SILL.v + 4 + tall * 2, 0), wide: 0.92, soon: 3.2, along: 1 }
  // Along the top one looks down past him, through the glass. At its end the arrow has to be in the picture too.
  const end = me.stuck ? smooth((-u - 20) / 18) : 0
  return { at: at(u - (3 + 6 * end) * room, LEDGE.v + 9.4 + tall * 2.6 + end * 1.5, LEDGE.w + 15 + tall * 6 + end * 5), aim: at(u - 0.8 - (5.2 + 6 * end) * room, LEDGE.v - 2.2 + tall * 1.6, LEDGE.w), wide: 0.96, soon: 3.2, along: 1 }
}

/** Over the button that is still to be pressed: from where one reads what is written on it, and the arrow and his face are over that. To its reader's right, and to him, on the ground. */
const READS = { right: [-0.987, 0, 0.16] as V3, here: [-0.16, 0, -0.987] as V3 }
export function pressing(him: V3, there: number, shape: number, tall = 0): Wish {
  const to = (right: number, here: number, y: number): V3 => add(add(add(TOP, READS.right, right), READS.here, here), [0, 1, 0], y), room = clamp((shape - 0.5) / 1.1)
  // On its way there it goes round him, and looks at him.
  return { at: to(lerp(-2.4, -0.8, room), lerp(11, 10.5, room) + tall * lerp(0.2, 0.42, room), lerp(7.6, 6.6, room) + tall * 0.12), aim: mix3(add(him, [0, 1, 0]), to(lerp(1.5, 2.4, room), -4, lerp(4.2, 3, room) + tall * 0.26), smooth(there * 1.1 - 0.1)), wide: 0.94, soon: 2.6, along: 0, off: 14 }
}

function wish(me: Finale, s: State, shape: number): Wish | null {
  const d = cursorOf(s)?.hand?.deck, him = s.fall?.him.at ?? s.ride.at, t = secs(s, me.tick)
  switch (me.phase) {
    case 'climb':
    case 'lifts':
    case 'slides': return climbs(me, s, clamp((shape - 0.5) / 1.1), shape)
    case 'rodeo': {
      if (!d) return null
      if (t < 0.85) return { at: at(-70, LEDGE.v + 8.5, 20), aim: at(-60, LEDGE.v + 0.5, LEDGE.w), wide: 0.92, soon: 4, along: 0 }
      // Behind it and to its right, as he is behind his wheel on the ground; and where it dives over its back, or its tail would be before him.
      const f = deckFrame({ ...d, roll: 0 }), to = (a: number, r: number, y: number): V3 => add(add(add(him, f.x, a), f.z, r), f.y, y)
      const k = deckFrame(d).y
      return { at: to(-12, 4.4, 5.6), aim: to(7, 0.4, 1.3), wide: 1.05, soon: 5, along: 1, up: [k[0] * 0.16, 1, k[2] * 0.16] }
    }
    case 'thrown': {
      const u = smooth(t / (me.way?.long ?? 1))
      return { at: add(him, [lerp(-9, 2.5, u), lerp(5, 6.5, u), -17]), aim: add(him, [lerp(2, 5, u), -0.4, 0]), wide: 0.98, soon: 5, along: 1 }
    }
    case 'gives': {
      const b = beats(me), [u, v] = me.aim
      // He looks at you: then one is there, as high as his eyes are, and there is nothing else to see.
      if (t > b.you - 0.12) return { at: at(u + 1.2, v + 3.1, HANGS.w + 8.2), aim: at(u - 0.9, v + 2.5, HANGS.w), wide: 0.8, soon: 7, along: 0 }
      return { at: at(HANGS.u + 1.5, HANGS.v + 8.4, HANGS.w + 17), aim: at(HANGS.u - 3.4, HANGS.v + 1.7, HANGS.w - 1), wide: 0.9, soon: t < 1.2 ? 3.4 : 5, along: 0 }
    }
    case 'his': {
      const [u, v] = me.aim
      if (me.asked) {
        const [x, y] = me.answer
        return { at: at(x + 3, y - 1, HANGS.w + 34), aim: at(x + 1, y - 6.5, 6), wide: 1, soon: 4, along: 0 }
      }
      return { at: at(...seenFrom(me.aim)), aim: at(clamp(u, -40, 44) * 0.96 - 2, clamp(v, -24, 24) - 0.5, 4), wide: 1, soon: 2.8, along: 0 }
    }
    case 'folds':
      // First one sees the window go.
      if (t < FOLD.stays) return { at: at(me.aim[0] * 0.7, me.aim[1] + 15, HANGS.w + 40), aim: at(me.aim[0] * 0.6, -4, 0), wide: 1.12, soon: 5.5, along: 0 }
    // falls through
    case 'flies':
    case 'lands':
    case 'hops': {
      if (!d) return null
      if (me.docked && me.phase !== 'lands' && (me.phase === 'hops' || (me.nods ?? 0) > 0.05)) return pressing(him, me.phase === 'hops' ? 1 : me.nods ?? 0, shape, towerHigh(s))
      const v = Math.abs(me.fly.v) / 46, far = me.phase === 'folds' ? 1 : v, high = me.has?.is === 'carries' ? 5 : 0
      const [c, n] = [Math.cos(d.yaw), Math.sin(d.yaw)], to = (a: number, r: number, y: number): V3 => [d.at[0] + c * a + n * r, d.at[1] + y, d.at[2] - n * a + c * r]
      const own: Wish = { at: to(-15.5 - 4 * far - high, 3.6, 8.6 + 1.6 * far + high), aim: to(8 + 9 * far, 0.8, -1.6 - 3 * far), wide: 0.98 + 0.12 * far, soon: me.phase === 'folds' ? 2.4 : 4, along: 1 }
      // Behind him, and he and the button are both in it.
      if (me.phase === 'hops') {
        const o = me.way!.from, l = Math.hypot(TOP[0] - o[0], TOP[2] - o[2]) || 1, [x, z] = [(TOP[0] - o[0]) / l, (TOP[2] - o[2]) / l], u = smooth(t / me.way!.long)
        return { at: add(him, [-x * 12 + z * 3, 4.6 + 1.6 * u, -z * 12 - x * 3]), aim: add(mix3(him, TOP, 0.35 + 0.65 * u), [0, 1.8, 0]), wide: 0.98, soon: 7, along: 1 }
      }
      // On the way to the button it is that at which one looks, as long as it lies before him: behind him it had turned the eye away from him.
      const way: V3 = [TOP[0] - d.at[0], 0, TOP[2] - d.at[2]], off = Math.hypot(way[0], way[2]) || 1, before = (way[0] * c - way[2] * n) / off
      const k = me.first ? 0.5 * smooth((before - 0.45) / 0.4) * (1 - smooth((off - 120) / 80)) * smooth((off - 16) / 24) : 0
      return { ...own, aim: mix3(own.aim, TOP, k) }
    }
    default: return null
  }
}

/** Null: his own. For Game.eye, before all others of the island. */
export function finaleEye(s: State, w: World, own: Eye, shape: number): Eye | null {
  const me = finaleOf(s), to = me?.phase ? wish(me, s, shape) : null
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
    // Where it wanted to be when he was there.
    c.him = to.along ? add(c.him, by) : him
    const back = sub(c.him, him)
    c.at = mix3(add(c.at, by), add(to.at, back), k)
    c.aim = mix3(add(c.aim, by), add(to.aim, back), Math.min(1, k * 1.25))
    if (to.off) {
      const by = sub(c.at, him), l = Math.hypot(...by) || 1
      if (l < to.off) c.at = add(him, by, to.off / l)
    }
    c.up = mix3(c.up, up, k)
    c.wide = lerp(c.wide, wide, k)
  }
  Object.assign(c, { tick: s.tick, phase: me.phase, him })
  // Over the island it is before whatever comes in between, a cloud or the mountain, and not in it.
  const head = add(him, [0, 2.5, 0]), hit = me.phase === 'flies' || me.phase === 'lands' ? w.solid.ray(head, c.at, false, true) : null
  // And what lies under it is as sharp as he is: one looks where to go.
  const both = ['flies', 'lands', 'hops'].includes(me.phase!) || undefined
  if (hit) return { ...own, at: mix3(head, hit.at, 0.88), aim: c.aim, up: c.up, wide: c.wide, on: head, both }
  return { ...own, at: c.at, aim: c.aim, up: c.up, wide: c.wide, on: add(him, [0, 2, 0]), both }
}
