import { along, LONG, whereOn } from '../../../places/ring/road'
import { say } from '../../../ride/moments'
import { newWheel } from '../../../ride/state'
import { clamp, wrap } from '../../../ride/tuning'
import { waterAt } from '../../../ride/water'
import type { Eye, State, V3, Wheel, World } from '../../../types'
import { cursorOf } from '../../cursor/state'
import { ease } from '../../cursor/arrow'
import { DOWN, go, press } from '../../cursor/hand'
import { speaker } from '../../pile'
import { storyOf } from '../../story/story'
import type { Comer, ComerKind } from '../comers'
import { byHim, flat, isFree } from '../feet'
import { now, secs } from './move'

// He rolls towards the sea, and steers nowhere; or he is in it already and does not get out. Then the arrow takes him by the scruff, cheese and all, and sets him back on the road. It does not
// say why. It tidies up.

/** While it has him: State.held. */
const SCRUFF = 'scruff'
const GRABS = 0.42, HANGS = 2.75

/** The sea is before him in less than so many seconds, and he does nothing about it. */
const seaAhead = (s: State, w: World): boolean => [0.7, 1.1, 1.5].some((t) => {
  const p = byHim(s, Math.max(3, s.ride.v) * t, 0), water = waterAt(w, p[0], p[2])
  return water !== null && (w.solid.under(p[0], s.ride.at[1] + 1.5, p[2])?.y ?? -9) < water - 0.7
})
/** Whoever holds a key to the side knows where he wants to go. And whoever holds only W up the mountain is thrown off it again and again: after so many times it takes him down to the road. */
const THROWS = 3
/** So near to where somebody on his hats wants to be, in metres. */
const DELIVERS = 130
export function lostAt(s: State, w: World, { steered, thrown, lifted }: { steered: number; thrown: number; lifted: number }): boolean {
  const c = cursorOf(s)
  if (!c?.on || c.play || c.chase || c.glass || !isFreeOrSwims(s) || s.place === 'coast' || s.tick - lifted < 60 * 20) return false
  const r = s.ride as Wheel
  if (s.place === 'heap') return thrown >= THROWS && !r.air
  // With somebody on top who wants to be close by he is on his way, and nobody takes him off it: 25 m before the daisies the arrow had carried an ox back to the ring road, twice.
  const word = r.wet > 0.5 ? null : speaker(w, s)
  if (word && flat(r.at, word.goal) < DELIVERS) return false
  // The ring road leads him over its bridges by itself, and the rag road round its bends, each of which has the sea before it; and while the window is open the arrow is up there.
  if (Math.hypot(r.at[0], r.at[2]) < 120 || storyOf(s)?.show || (s.place === 'runner' && r.at[1] > 5) || (r.wet < 0.1 && Math.abs(whereOn(r.at[0], r.at[2]).side) < 4.6)) return false
  return r.wet > 0.5 ? (r.log ?? 0) > 0.1 || s.tick - steered > 60 * 2.5 : !r.air && r.v > 2 && s.tick - steered > 60 * 1.6 && seaAhead(s, w)
}
const isFreeOrSwims = (s: State): boolean => isFree(s) || (s.ride.kind === 'wheel' && s.ride.wet >= 0.3 && !s.fall && !s.held && !s.rail)

/** Back on the ring road, where he is nearest to it, and on he goes the way he went. */
function home(s: State, w: World): { at: V3; yaw: number } {
  const on = whereOn(s.ride.at[0], s.ride.at[2]), way = Math.cos(wrap(along(on.s).yaw - s.ride.yaw)) >= -0.2 ? 1 : -1
  const p = along((on.s + 10 * way + LONG) % LONG, 0.6 * way)
  return { at: [p.x, w.solid.under(p.x, 30, p.z)?.y ?? 6, p.z], yaw: way > 0 ? p.yaw : wrap(p.yaw + Math.PI) }
}
/** From farther back, so that one sees who has him there: an arrow as high as a house. */
export function scruffEye(s: State, own: Eye): Eye | null {
  if (s.held !== SCRUFF) return null
  const { at } = s.ride, [dx, dz] = [own.at[0] - at[0], own.at[2] - at[2]], l = Math.hypot(dx, dz) || 1
  return { ...own, at: [at[0] + (dx / l) * 13, at[1] + 2.4, at[2] + (dz / l) * 13], aim: [at[0], at[1] + 4.6, at[2]], up: [0, 1, 0], wide: 0.94 }
}
const from = (c: Comer): V3 => [c.yaw, c.v, c.hop]
export const scruff: ComerKind = {
  can: () => true,
  begin(c, s) {
    c.does = 'comes'
    go(cursorOf(s)!, s, byHim(s, s.ride.v * GRABS, 0, 3.6), DOWN, GRABS)
  },
  step(c, s, w) {
    const me = cursorOf(s)
    if (!me || s.ride.kind !== 'wheel') return false
    const r = s.ride, t = secs(c, s)
    // It has nothing else on its mind (cursor/mind.ts).
    me.rest = s.tick
    if (c.does === 'comes') {
      if (t < GRABS) return !s.fall
      if (s.fall || s.held) return false
      me.move = null
      press(me, s, true)
      s.held = SCRUFF
      s.act = { kind: 'hang', tick: s.tick }
      // Where he was, kept in what this one does not need.
      Object.assign(c, { at: home(s, w).at, m: home(s, w).yaw, yaw: r.at[0], v: r.at[1], hop: r.at[2] })
      Object.assign(r, { v: 0, side: 0, vy: 0, leanV: 0, crouch: 0, wait: null, wet: 0, air: 0, trouble: 0, danger: 0, log: undefined })
      now(c, s, 'hangs')
      say(s, 'startled', 3, r.at, 1)
      return true
    }
    if (s.held !== SCRUFF) return false
    const a = from(c), long = clamp(flat(a, c.at) / 30, 1.5, HANGS), u = clamp(t / long), k = ease(u), up = 7 * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.7
    const at: V3 = [a[0] + (c.at[0] - a[0]) * k, a[1] + (c.at[1] - a[1]) * k + up, a[2] + (c.at[2] - a[2]) * k]
    // He swings.
    r.lean = 0.34 * Math.sin(t * 6.5) * (1 - k * 0.6)
    r.yaw = wrap(r.yaw + wrap(c.m - r.yaw) * 0.05)
    r.at = at
    me.at = [at[0], at[1] + 3.5, at[2]]
    if (u < 1) return true
    s.held = null
    if (s.act?.kind === 'hang') s.act = null
    me.holds = false
    const fresh = newWheel({ at: c.at, yaw: c.m })
    s.ride = { ...fresh, radius: r.radius, body: r.body, v: 5, help: 60, turn: r.turn }
    s.safe = { at: c.at, yaw: c.m }
    say(s, 'letgo', 2, r.at, 1)
    go(me, s, [c.at[0], c.at[1] + 9, c.at[2]], 0, 0.3)
    return false
  },
}
