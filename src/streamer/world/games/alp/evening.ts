import { smooth } from '../../../deadwatch/ending/mesh'
import { bellsOf, crownOf, GREAT, middleOf, strikes as sounds } from '../../alp/bells'
import { gathersAt } from '../../alp/lanterns'
import { markOf, pullsUp, rollsUp, type Mark } from '../../isle/halt'
import { brought, liftsOf } from '../../isle/lift'
import { say } from '../../ride/moments'
import { clamp, wrap } from '../../ride/tuning'
import type { Eye, Spot, State, V3, Wheel, World } from '../../types'
import { DAY, goesOn, goesTo } from './day'
import type { Eve, Rules } from './state'
import { both, place } from './struck'

// When all of them have rung it is evening. One after the other:
//
//   calls   across the clouds a lamp goes on in the chapel on the needle, and the wire hums; he goes over on it as slowly as he likes
//   rings   he has rung the great bell: it is still, the twelve answer from the alp one after the other, by themselves, and down there the lanterns go on
//   back    he goes home, where the lanterns show him the way
//   feast   there they are all, everybody he has brought home; they look at him, and he looks at you. The title once more
//   night   and after some minutes the days come and go as they like
//
// All of it is told by the tick, so nothing of it can get out of step.

const HELD = 'evening'
/** Ticks: until one sees the lamp, if he is calm by then; however wild he is; and for how long. */
const LAMP = { soon: 200, late: 900, shows: 250 } as const
/** Of the great one: so long one looks at the two of them; from when on and how far apart the others answer; and how long all of it takes. */
const RINGS = { near: 170, answers: 205, each: 43, all: 840 } as const
/** At home: they and he; he alone; and up and away, with the title. */
const FEAST = { him: 260, away: 450, title: 480, all: 830 } as const
/** So near to the lantern in the yard he pulls up there; and after so many ticks of dusk it is night, whether he has come or not. */
const HOME = 19, WAITS = 60 * 60 * 7
/** So long the night stays, before the days go on by themselves. */
export const SLEEPS = 60 * 200

const great = (w: World) => bellsOf(w).find((a) => a.bell.id === GREAT)?.bell
const next = (e: Eve, s: State, is: Eve['is']): void => void Object.assign(e, { is, tick: s.tick, shown: 0 } satisfies Partial<Eve>)

/** The hour it is to be, for each. */
export function hour(e: Eve, s: State): number {
  const t = (s.tick - e.tick) / 60
  return e.is === 'calls' ? DAY.glow : e.is === 'rings' ? 0.83 : e.is === 'back' ? 0.86 + 0.03 * smooth(t / 90) : 0.93
}
export function nights(r: Rules, s: State): void {
  if (s.tick - r.eve!.tick < SLEEPS) goesTo(r.day, DAY.night, 2)
  else goesOn(r.day)
}

/** The lamp in the chapel, 0 to 1: from when one has seen it go on. */
export const lampOf = (s: State): number => { const e = (s.game as Rules | null)?.eve; return !e ? 0 : e.is !== 'calls' ? 1 : e.shown ? smooth((s.tick - e.shown - 70) / 40) : 0 }

/** He stands, and nothing moves him. */
export function rests(s: State, w: World, held: string): void {
  const r = s.ride as Wheel, v = r.v * 0.9, y = w.solid.under(r.at[0], r.at[1] + 0.6, r.at[2])?.y ?? r.at[1]
  s.held = held
  Object.assign(r, { v, at: [r.at[0] + (Math.cos(r.yaw) * v) / 60, r.at[1] + (y - r.at[1]) * 0.3, r.at[2] - (Math.sin(r.yaw) * v) / 60], lean: r.lean * 0.88, leanV: 0, side: 0, vy: 0, air: 0, danger: 0, trouble: 0, stuck: 0, turn: r.turn + v / 60 } satisfies Partial<Wheel>)
}
const lets = (s: State): void => { if (s.held === HELD) s.held = null; if (s.act && ['lookUp', 'look', 'cheer', 'tada'].includes(s.act.kind)) s.act = null; (s.ride as Wheel).help = 60 }
const calm = (s: State): boolean => s.ride.kind === 'wheel' && !s.fall && !s.held && !s.hang && !s.rail && !s.ride.air

/** The great bell has rung. */
export function rung(r: Rules, s: State, w: World): void {
  if (r.eve?.is !== 'calls') return
  next(r.eve, s, 'rings')
  r.eve.eye = place(s, w, GREAT)
  r.strap = 0
  s.fall = null
  s.rail = null
  say(s, 'great', 5, s.ride.at)
}

export function step(r: Rules, s: State, w: World): void {
  const e = r.eve
  if (!e || s.ride.kind !== 'wheel') return
  const t = s.tick - e.tick
  if (e.is === 'calls') {
    if (!great(w)) return next(e, s, 'back')
    if (!e.shown) {
      if (t > LAMP.soon && calm(s) && !r.struck?.held && (Math.abs(s.ride.v) < 9 || t > LAMP.late)) { e.shown = s.tick; e.eye = overThere(s, w) }
      return
    }
    const u = s.tick - e.shown
    if (u === 70) say(s, 'lamp', 3, crownOf(s, great(w)!))
    if (u < LAMP.shows) return rests(s, w, HELD)
    if (u === LAMP.shows) lets(s)
    return
  }
  if (e.is === 'rings') {
    rests(s, w, HELD)
    if (t === 10) s.act = { kind: 'lookUp', tick: s.tick }
    if (t === 90) s.act = { kind: 'cheer', tick: s.tick }
    if (t === RINGS.near) s.act = null
    // Out over the clouds he turns to where they answer.
    if (t > RINGS.near - 20) { const to = Math.atan2(s.ride.at[2] + 60, -s.ride.at[0]) - 0.35; s.ride.yaw = wrap(s.ride.yaw + clamp(wrap(to - s.ride.yaw), -0.03, 0.03)) }
    const k = (t - RINGS.answers) / RINGS.each
    if (k >= 0 && Number.isInteger(k)) { const b = [...bellsOf(w)].filter((a) => a.bell.id !== GREAT).sort((a, c) => a.bell.note - c.bell.note)[k]; if (b) sounds(s, b.bell, 1, 'bell-answers') }
    if (t < RINGS.all) return
    lets(s)
    s.called = seats(w, s)
    return next(e, s, 'back')
  }
  if (e.is === 'back') {
    const home = gathersAt(w), far = Math.hypot(home.at[0] - s.ride.at[0], home.at[2] - s.ride.at[2])
    if (!s.called) s.called = seats(w, s)
    if (e.mark) { if (rollsUp(s, e.mark)) { e.mark = null; next(e, s, 'feast') } return }
    if (far < HOME && calm(s) && Math.abs(home.at[1] - s.ride.at[1]) < 6) {
      if (s.tick % 6 === 0) e.mark = pullsUp(w, s, home.at, 3.1, 4.4, home.yaw)
      if (!e.mark && far < 8) next(e, s, 'feast')
    } else if (t > WAITS) { s.called = null; next(e, s, 'night') }
    return
  }
  if (e.is === 'feast') {
    rests(s, w, HELD)
    // He looks at them, for they look at him; and then at you.
    const home = gathersAt(w), to = Math.atan2(s.ride.at[2] - home.at[2], home.at[0] - s.ride.at[0]) - 0.5
    if (t < FEAST.him) s.ride.yaw = wrap(s.ride.yaw + clamp(wrap(to - s.ride.yaw), -0.03, 0.03))
    if (t === 70) s.act = { kind: 'cheer', tick: s.tick }
    if (t === 170) s.act = null
    if (t === FEAST.him) s.act = { kind: 'look', tick: s.tick, what: 'hi' }
    if (t === FEAST.title) r.title = s.tick
    if (t < FEAST.all) return
    lets(s)
    say(s, 'won', 5, s.ride.at)
    return next(e, s, 'night')
  }
  // They stay while he is about, and go home when he has ridden on.
  if (s.called && t > 60 * 60 && Math.hypot(gathersAt(w).at[0] - s.ride.at[0], gathersAt(w).at[2] - s.ride.at[2]) > 70) s.called = null
}

/** In a half circle round the lantern, the small ones in front of nobody: where each of those sits whom he has brought home. */
function seats(w: World, s: State): Record<string, Spot> {
  const { at, yaw } = gathersAt(w), all = liftsOf(w).filter((a) => brought(s, a.id)), n = all.length
  return Object.fromEntries(all.map((a, i) => {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0.2, turn = yaw + Math.PI + u * Math.min(3.3, 0.62 * n), far = 5 + (i % 2) * 1.5, x = at[0] + Math.cos(turn) * far, z = at[2] - Math.sin(turn) * far
    return [a.id, { at: [x, w.solid.under(x, at[1] + 4, z)?.y ?? at[1], z] as V3, yaw: wrap(turn + Math.PI + u * 0.4) }]
  }))
}

// ---- who looks from where

/** Up over him until one sees the chapel from there. */
function overThere(s: State, w: World): V3 | null {
  const g = great(w)
  if (!g) return null
  const it = middleOf(s, g), [x, y, z] = s.ride.at, l = Math.hypot(it[0] - x, it[2] - z) || 1, d = [(x - it[0]) / l, (z - it[2]) / l] as const
  for (const up of [3.4, 7, 13, 22, 34, 50, 75, 100]) {
    const o: V3 = [x + d[0] * 6.5, y + up, z + d[1] * 6.5]
    if (!w.solid.touch(o, 0.6).length && !w.solid.ray(o, [it[0] + d[0] * 9, it[1] + 1, it[2] + d[1] * 9])) return o
  }
  return null
}

export function eye(r: Rules, s: State, w: World, own: Eye, shape: number): Eye | null {
  const e = r.eve
  if (!e || s.fall) return null
  const t = s.tick - e.tick, base = { ...own, up: [0, 1, 0] as V3, both: true, near: 0, soft: 0 }
  const g = great(w)
  if (e.is === 'calls' && e.shown && g && e.eye && s.tick - e.shown < LAMP.shows - 20) {
    const it = middleOf(s, g), u = smooth((s.tick - e.shown) / LAMP.shows)
    return { ...base, at: e.eye, aim: [it[0], it[1] - 2 + 3 * (1 - u), it[2]], wide: (0.62 - 0.2 * u) * (shape < 1 ? 1.2 : 1) }
  }
  if (e.is === 'rings' && g) {
    const [x, y, z] = s.ride.at
    if (t < RINGS.near && e.eye) return { ...both(own, e.eye, [[[x, y + 1.9, z], 2.7], [middleOf(s, g), g.size! * 0.6]], shape, 1 - 0.12 * smooth(t / RINGS.near)), near: 0 }
    // From behind him: he, the bell, and over there the alp.
    const l = Math.hypot(x, z + 60), out = [x / l, (z + 60) / l] as const, u = smooth((t - RINGS.near) / (RINGS.all - RINGS.near)), back = 12.5 - 3 * u
    return { ...base, at: [x + out[0] * back - out[1] * 3.6, y + 4.4 + 1.2 * u, z + out[1] * back + out[0] * 3.6], aim: [x - out[0] * 40 - out[1] * 5, y - 2, z - out[1] * 40 + out[0] * 5], wide: shape < 1 ? 1.25 : 0.92 }
  }
  if (e.is === 'back' && e.mark) return feastEye(w, s, base, shape, 0, markOf(e.mark))
  return e.is === 'feast' ? feastEye(w, s, base, shape, t, s.ride.at) : null
}
/** From the south, with the hut behind them: all of them and him; then his face; then up. */
function feastEye(w: World, s: State, base: Eye, shape: number, t: number, him: V3): Eye {
  const { at, yaw } = gathersAt(w), a = yaw + 0.25, from = (off: number, up: number, turn = 0): V3 => [at[0] + Math.cos(a + turn) * off, at[1] + up, at[2] - Math.sin(a + turn) * off]
  const wide = shape < 1 ? 1.25 : 0.9
  if (t < FEAST.him) { const u = smooth(t / FEAST.him); return { ...base, at: from(15.5 - 2.6 * u, 2.6), aim: [at[0], at[1] + 2.6, at[2]], wide } }
  if (t < FEAST.away) {
    const u = smooth((t - FEAST.him) / 190), c: V3 = [him[0], him[1] + 2.75, him[2]], d = [Math.cos(a) * (5 - 0.8 * u), -Math.sin(a) * (5 - 0.8 * u)] as const
    return { ...base, at: [c[0] + d[0], c[1] - 0.3, c[2] + d[1]], aim: [c[0], c[1] + 0.15, c[2]], wide: shape < 1 ? 1 : 0.72, soft: 1.6 }
  }
  const u = smooth((t - FEAST.away) / (FEAST.all - FEAST.away - 40))
  return { ...base, at: from(13 + 17 * u, 2.4 + 15 * u, 0.25 * u), aim: [at[0], at[1] + 3.5 + 21 * u, at[2] - 14 * u], wide: wide + 0.12 * u }
}
export type { Mark }
