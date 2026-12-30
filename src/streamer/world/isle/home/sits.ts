import { add, atIn, turned, within, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { spin } from '../../../roll/cheese'
import { drawWheel } from '../../hero/wheel'
import { fit } from '../../ride/lent'
import { say } from '../../ride/moments'
import type { Eye, Lens, Shot, Sink, State, Wheel } from '../../types'
import { CHEESE, temptation } from './guests'
import { homeOf, type HomeMe, type Sits } from './out'
import { CHAIR } from './set'
import { clamp, smooth, wrap } from './sums'
import { TABLE } from './who'

// Whoever lets go of the keys beside the long table finds out that the small chair is his. He gets down, his cheese leans on the table, the eye goes round all of them once; and he stays for as
// long as nobody presses anything. Nothing says so, and nothing is asked of him.

export const SAT = 'home.table'
/** Ticks without a key before he gets down; how long that takes; and how long getting up again. */
const WAITS = 80, DOWN = 46, UP = 34
/** How near his chair he has to stand: on the quilt, and not on the road before it. */
const NEAR = 6.2
/** The first crumb comes after so long, and then one every so often; it flies, he chews. */
const CRUMB = { first: 430, every: 1500, flies: 34, chews: 110 } as const

const keyed = ({ input: { drive, lean, jump, squeak } }: State): boolean => !!(drive || lean || jump || squeak)
/** The way his soles are when he sits: his seat is on the chair, and he looks at the table. */
const seat = (f: Frame): Frame => within(f, turned([CHAIR.x, CHAIR.high - 0.06, CHAIR.z + 0.04], Math.PI / 2))
const mixed = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

export function stepSits(me: HomeMe, s: State, f: Frame): void {
  const r = s.ride
  if (!me.sits) {
    const d = Math.hypot(r.at[0] - f.o[0] - CHAIR.x, r.at[2] - f.o[2] - CHAIR.z), free = r.kind === 'wheel' && !s.fall && !s.held && !s.rail && !s.rider && !s.auto && (!s.act || s.tick - s.act.tick > 240) && !r.air
    // On the road's side of it: the table is between him and his chair on the other. And somebody has to be home already, or there is nobody whose table it is.
    const quiet = free && me.who.length > 0 && d < NEAR && r.at[2] > f.o[2] + 0.9 && Math.abs(r.at[1] - f.o[1]) < 1.6 && !keyed(s) && Math.abs(r.v) < 0.5 && r.danger < 0.2
    me.calm = quiet ? me.calm + 1 : 0
    if (me.calm < WAITS || r.kind !== 'wheel') return
    me.calm = 0
    me.sits = { since: s.tick, up: 0, from: { at: [...r.at], yaw: r.yaw, turn: r.turn } }
    s.held = SAT
    s.act = null
    say(s, 'hop', 1, r.at)
  }
  // Something else has him now: it has put him down elsewhere, or he is lost.
  if (s.held !== SAT) return void leave(me, s)
  const it = me.sits, wheel = r as Wheel, t = s.tick - it.since
  if (!it.up && keyed(s) && t > DOWN) {
    it.up = s.tick
    s.act = null
    say(s, 'hop', 1, atIn(f, [CHAIR.x, 1, CHAIR.z]))
  }
  const [a, k] = it.up ? [1 - clamp((s.tick - it.up) / UP), clamp((s.tick - it.up) / UP)] : [clamp(t / DOWN), clamp(t / DOWN)]
  // He goes in an arc, and the cheese rolls to where it leans.
  const top = add(it.from.at, [0, 1, 0], 2 * wheel.radius), down = seat(f), o = mixed(top, down.o, smooth(a)), arc = 1.1 * 4 * k * (1 - k)
  const face = it.from.yaw + wrap(Math.PI / 2 - it.from.yaw) * smooth(a)
  s.foot = turned([o[0], o[1] + arc, o[2]], face)
  const lean = atIn(f, [CHEESE.x, 0, CHEESE.z]), along = Math.hypot(lean[0] - it.from.at[0], lean[2] - it.from.at[2])
  Object.assign(wheel, { at: mixed(it.from.at, lean, smooth(a)), yaw: it.from.yaw + wrap(0 - it.from.yaw) * smooth(a), turn: it.from.turn + (rests(it.from.turn + along) - it.from.turn) * smooth(a), lean: -CHEESE.tilt * smooth((a - 0.6) / 0.4), v: 0, side: 0, vy: 0, leanV: 0, crouch: 0,
    danger: 0, trouble: 0, air: 0, shift: 0 })
  if (it.up && k >= 1) {
    Object.assign(wheel, { at: [...it.from.at], yaw: it.from.yaw, lean: 0, help: 60 })
    return leave(me, s)
  }
  if (it.up) return
  if (t === DOWN) say(s, 'plop', 1, down.o, 0.6)
  if (t >= DOWN) acts(me, it, s, f, t)
}
function leave(me: HomeMe, s: State): void {
  me.sits = null
  if (s.held === SAT) s.held = null
  s.foot = null
  if (s.act?.kind === 'sit') s.act = null
}
/** The gap up and a little aside, so that one sees what it is. */
const rests = (turn: number): number => Math.round((turn - 2.5) / (2 * Math.PI)) * 2 * Math.PI + 2.5

/** Ticks since the latest crumb was thrown to him; below 0 before the first. */
const crumbs = (t: number): number => (t < CRUMB.first ? -1 : (t - CRUMB.first) % CRUMB.every)
/** There has to be somebody who gives it to him. */
export const crumbOf = (me: HomeMe, tick: number): number => (me.sits && me.there.some((g) => g !== 'cake') ? crumbs(tick - me.sits.since) : -1)
function acts(me: HomeMe, it: Sits, s: State, f: Frame, t: number): void {
  const c = crumbOf(me, s.tick), eats = c >= CRUMB.flies && c < CRUMB.flies + CRUMB.chews
  if (c === CRUMB.flies) say(s, 'bite', 1, s.foot!.o, 0.4)
  // He looks round at them; when they have all looked at his cheese he looks at us; and at the end of the eye's round over his shoulder.
  const us = lookEye(it, s.tick, f), wants = temptation(t)
  const to: V3 = wants === 'caught' ? atIn(f, [CHEESE.x, 1, CHEESE.z]) : (t > ROUND - 60 && t % 700 < 330) || (c >= CRUMB.flies + CRUMB.chews && c < CRUMB.flies + CRUMB.chews + 150) ? us
    : atIn(f, [Math.sin(t * 0.011) * 4.5 - 0.5, 1.7, -1.9])
  const was = s.act?.kind === 'sit' ? s.act : null
  s.act = { kind: 'sit', tick: was?.tick ?? s.tick, at: was?.at ? mixed(was.at, to, 0.07) : to, ...(eats && { what: 'chews' }) }
}

// ---- the eye

/** Ticks for once round the table. */
const ROUND = 26 * 60
/** From behind him by the west: over the dummy, between the chairs and the tree over all their heads, over the ox, and back to the road's side, always between the two poles. There it stays, and breathes. */
const PATH: readonly V3[] = [[-2.4, 3.2, 7.6], [-5.9, 3.3, 5.2], [-7.7, 3.9, 1.5], [-7.3, 4.0, -2.4], [-4.4, 3.7, -4.7], [0, 3.5, -4.95], [4.6, 3.8, -4.85], [8.4, 4.5, -3.2], [7.5, 3.9, 2.2], [5.6, 3.2, 5.6], [2, 2.9, 7.3], [-2.9, 2.7, 6.9]]
function lookEye(it: Sits, tick: number, f: Frame): V3 {
  const t = tick - it.since, u = clamp(t / ROUND), k = u < 1 ? u - (Math.sin(u * 2 * Math.PI) / (2 * Math.PI)) * 0.55 : 1, at = k * (PATH.length - 1), i = Math.min(PATH.length - 2, Math.floor(at)), v = at - i
  const p = (j: number): V3 => PATH[Math.max(0, Math.min(PATH.length - 1, j))]!, [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)]
  const on = [0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * v + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * v * v + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * v * v * v))
  return atIn(f, [on[0]! + (u >= 1 ? 0.6 * Math.sin((t - ROUND) / 420) : 0), on[1]!, on[2]!])
}
export const round: (f: Frame) => Lens = (f) => ({
  id: SAT, at: [TABLE.x, f.o[1] + 2, TABLE.z], half: [14, 8, 14], blend: 1.5,
  eye(s, shape): Eye | null {
    const it = homeOf(s)?.sits
    if (!it || it.up) return null
    const at = lookEye(it, s.tick, f), t = clamp((s.tick - it.since) / ROUND), [dx, dz] = [at[0] - f.o[0], at[2] - f.o[2]]
    // At first at him, then at all of them, and in the end so that he is before them.
    const him = 1 - smooth(t * 5) + smooth((t - 0.8) * 5), aim = atIn(f, [-0.2 + him * -0.5 - dx * 0.06, 1.55 + 0.1 * him, him * 0.7 - dz * 0.04])
    return { at, aim, up: [0, 1, 0], wide: fit(0.86, shape), on: atIn(f, [CHAIR.x, 1.7, CHAIR.z]) }
  },
})

/** What he rode here leans on the table. */
export function drawCheese(sink: Sink, s: State, shot: Shot): void {
  const r = s.ride
  if (r.kind !== 'wheel' || Math.hypot(r.at[0] - shot.at[0], r.at[2] - shot.at[2]) > 200) return
  const road = turned(r.at, r.yaw), tilt = r.lean, rim = r.radius * (Math.cos(tilt) + Math.abs(Math.sin(tilt)) * 0.45)
  drawWheel(sink, s, within(within(road, turned([0, rim, 0], 0, tilt)), spin(r.turn)), r.radius)
}
