import { add, atIn, turned, within, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { spin } from '../../../roll/cheese'
import { drawWheel } from '../../hero/wheel'
import { fit } from '../../ride/lent'
import { say } from '../../ride/moments'
import { topOf } from '../tower'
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
    const d = Math.hypot(r.at[0] - f.o[0] - CHAIR.x, r.at[2] - f.o[2] - CHAIR.z), free = r.kind === 'wheel' && !s.fall && !s.held && !s.rail && !s.auto && (!s.act || s.tick - s.act.tick > 240) && !r.air
    // On the road's side of it: the table is between him and his chair on the other. And somebody has to be home already, or there is nobody whose table it is.
    const quiet = free && me.home.some((g) => g !== 'cake') && d < NEAR && r.at[2] > f.o[2] + 0.9 && Math.abs(r.at[1] - f.o[1]) < 1.6 && !keyed(s) && Math.abs(r.v) < 0.5 && r.danger < 0.2
    me.calm = quiet ? me.calm + 1 : 0
    if (me.calm < WAITS || r.kind !== 'wheel') return
    me.calm = 0
    me.sits = { since: s.tick, down: 0, up: false, from: { at: [...r.at], yaw: r.yaw, turn: r.turn } }
    s.held = SAT
    s.act = null
    say(s, 'hop', 1, r.at)
  }
  // Something else has him now: it has put him down elsewhere, or he is lost.
  if (s.held !== SAT) return void leave(me, s)
  const it = me.sits, wheel = r as Wheel, t = s.tick - it.since, was = it.down
  // Any key, and he is on his way back, however far he has got: nobody waits for him.
  if (!it.up && keyed(s)) {
    it.up = true
    s.act = null
    if (was >= 1) say(s, 'hop', 1, atIn(f, [CHAIR.x, 1, CHAIR.z]))
  }
  const k = it.down = clamp(was + (it.up ? -1 / UP : 1 / DOWN)), a = smooth(k)
  // He goes in an arc, and the cheese rolls to where it leans.
  const top = add(it.from.at, [0, 1, 0], 2 * wheel.radius), down = seat(f), o = mixed(top, down.o, a), arc = 1.1 * 4 * k * (1 - k)
  const face = it.from.yaw + wrap(Math.PI / 2 - it.from.yaw) * a
  s.foot = turned([o[0], o[1] + arc, o[2]], face)
  const lean = atIn(f, [CHEESE.x, 0, CHEESE.z]), along = Math.hypot(lean[0] - it.from.at[0], lean[2] - it.from.at[2])
  Object.assign(wheel, { at: mixed(it.from.at, lean, a), yaw: it.from.yaw + wrap(0 - it.from.yaw) * a, turn: it.from.turn + (rests(it.from.turn + along) - it.from.turn) * a, lean: -CHEESE.tilt * smooth((k - 0.6) / 0.4), v: 0, side: 0, vy: 0, leanV: 0, crouch: 0,
    danger: 0, trouble: 0, air: 0, shift: 0 })
  if (it.up && !k) {
    Object.assign(wheel, { at: [...it.from.at], yaw: it.from.yaw, lean: 0, help: 60 })
    return leave(me, s)
  }
  if (it.up) return
  if (k >= 1 && was < 1) say(s, 'plop', 1, down.o, 0.6)
  if (k >= 1) acts(me, it, s, f, t)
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
  // He looks round at them; at us, when the eye stops between two of them and when it has come round; and when they have all looked at his cheese, at that.
  const us = lookEye(it, s.tick, f), wants = temptation(t), stops = t > AT.stop[0] && t < AT.stop[1]
  const to: V3 = wants === 'caught' ? atIn(f, [CHEESE.x, 1, CHEESE.z]) : stops || (t > ROUND - 70 && t % 700 < 330) || (c >= CRUMB.flies + CRUMB.chews && c < CRUMB.flies + CRUMB.chews + 150) ? us
    : atIn(f, [Math.sin(t * 0.011) * 4.5 - 0.5, 1.7, -1.9])
  const was = s.act?.kind === 'sit' ? s.act : null
  s.act = { kind: 'sit', tick: was?.tick ?? s.tick, at: was?.at ? mixed(was.at, to, 0.07) : to, ...(eats && { what: 'chews' }) }
}

// ---- the eye

/** Seconds, where the eye is then, and what it looks at, all from the middle of the table: from behind him by the west, over the dummy, to where one looks between Grandma and Number 1 into his face;
 * there it stops a while. Then quickly by the tree and over the ox, back to the road's side, always between the two poles. There it stays, and breathes. */
const PATH: readonly (readonly [secs: number, at: V3, aim: V3])[] = [
  [0, [-2.4, 3.2, 7.6], [-0.6, 1.6, 0.4]], [3, [-5.9, 3.3, 5.2], [-0.3, 1.5, 0]], [5.6, [-8, 3.9, 1.2], [0.6, 1.4, -0.2]], [7.8, [-6.9, 3.8, -3], [0.2, 1.5, 0.4]], [10.2, [-3, 2.6, -4.2], [-1.0, 1.62, 1.8]],
  [14, [-2.72, 2.52, -4.15], [-0.95, 1.6, 1.8]], [16.4, [1.2, 3.5, -4.95], [0.2, 1.4, 0.8]], [18.4, [5.2, 4.1, -4.6], [0, 1.3, 0.4]], [20.2, [8.3, 4.5, -2.2], [-0.4, 1.3, 0.1]], [22, [7.4, 3.8, 2.6], [-0.6, 1.4, 0]],
  [24, [4.7, 3.1, 6], [-0.4, 1.5, 0]], [27.5, [-2.9, 2.7, 6.9], [-0.35, 1.6, 0.5]],
]
const ROUND = PATH.at(-1)![0] * 60
/** Ticks between which it looks him in the face. */
const AT = { stop: [9.6 * 60, 14.6 * 60] } as const
/** Point `which` of the path then: through all of them, without a jerk. */
function onPath(t: number, which: 1 | 2): V3 {
  const secs = clamp(t / ROUND) * PATH.at(-1)![0], n = PATH.length, next = PATH.findIndex((p) => p[0] > secs), i = (next < 0 ? n - 1 : next) - 1, [a, b] = [PATH[i]!, PATH[i + 1]!], long = b[0] - a[0], u = (secs - a[0]) / long
  const slope = (j: number, k: number): number => (j <= 0 || j >= n - 1 ? 0 : (PATH[j + 1]![which][k]! - PATH[j - 1]![which][k]!) / (PATH[j + 1]![0] - PATH[j - 1]![0])) * long
  const [h0, h1, d0, d1] = [2 * u ** 3 - 3 * u * u + 1, 3 * u * u - 2 * u ** 3, u ** 3 - 2 * u * u + u, u ** 3 - u * u]
  return [0, 1, 2].map((k) => a[which][k]! * h0 + b[which][k]! * h1 + slope(i, k) * d0 + slope(i + 1, k) * d1) as unknown as V3
}
function lookEye(it: Sits, tick: number, f: Frame): V3 {
  const t = tick - it.since, [x, y, z] = onPath(t, 1)
  return atIn(f, [x + (t > ROUND ? 0.6 * Math.sin((t - ROUND) / 420) : 0), y, z])
}
export const round: (f: Frame) => Lens = (f) => ({
  id: SAT, at: [TABLE.x, f.o[1] + 2, TABLE.z], half: [14, 8, 14], blend: 1.5,
  eye(s, shape): Eye | null {
    const it = homeOf(s)?.sits
    if (!it || it.up) return null
    const at = lookEye(it, s.tick, f), aim = atIn(f, onPath(s.tick - it.since, 2)), high = clamp((topOf(s).o[1] + (s.load?.tall ?? 0) - f.o[1] - 2.6) / 7)
    // A tower of hats, and whoever sits on it, has to be in the picture too. Only from the road's side the painter is told whom one has to see: what goes thin before him from anywhere else are cake and lamps.
    return { at, aim: [aim[0], aim[1] + high * 1.3, aim[2]], up: [0, 1, 0], wide: fit(0.86 + high * 0.3, shape), ...(at[2] > f.o[2] + 3 && { on: atIn(f, [CHAIR.x, 1.7, CHAIR.z]) }) }
  },
})

/** What he rode here leans on the table. */
export function drawCheese(sink: Sink, s: State, shot: Shot): void {
  const r = s.ride
  if (r.kind !== 'wheel' || Math.hypot(r.at[0] - shot.at[0], r.at[2] - shot.at[2]) > 200) return
  const road = turned(r.at, r.yaw), tilt = r.lean, rim = r.radius * (Math.cos(tilt) + Math.abs(Math.sin(tilt)) * 0.45)
  drawWheel(sink, s, within(within(road, turned([0, rim, 0], 0, tilt)), spin(r.turn)), r.radius)
}
