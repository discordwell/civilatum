import { smooth } from '../../../deadwatch/ending/mesh'
import { bellsOf, crownOf, GREAT, middleOf, strikes as sounds } from '../../alp/bells'
import { COME } from '../../alp/gathers'
import { gathersAt } from '../../alp/lanterns'
import { markOf, rollsUp, type Mark } from '../../isle/halt'
import { brought, liftsOf } from '../../isle/lift'
import { say } from '../../ride/moments'
import { clamp, wrap } from '../../ride/tuning'
import type { Eye, Spot, State, V3, Wheel, World } from '../../types'
import { DAY } from './day'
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

const HELD = 'evening', HUMS = 270
/** Ticks: until one sees the lamp, if he is calm by then; however wild he is; and for how long. */
const LAMP = { soon: 200, late: 900, shows: 250 } as const
/** Of the great one: so long one looks at the two of them; from when on and how far apart the others answer; and how long all of it takes. */
const RINGS = { near: 170, answers: 205, each: 43, all: 840 } as const
/** So far beside its lip he stands meanwhile. */
const CLEAR = 3
/** At home: they and he; he alone; and up and away, with the title. */
const FEAST = { him: 260, away: 450, title: 480, all: 830 } as const
/** So near to the lantern in the yard he pulls up there. Until he comes it stays dusk, and every so many ticks the bell at home calls him. */
const HOME = 17, CALLS = 60 * 14

const great = (w: World) => bellsOf(w).find((a) => a.bell.id === GREAT)?.bell
const next = (e: Eve, s: State, is: Eve['is']): void => void Object.assign(e, { is, tick: s.tick, shown: 0 } satisfies Partial<Eve>)

/** The hour it is to be, for each. */
export const hour = (e: Eve, s: State): readonly [hour: number, quick: number] => (e.is === 'calls' || e.is === 'rings' ? [DAY.glow, 2] : e.is === 'feast' && s.tick - e.tick > FEAST.away ? [DAY.night, 6] : [DAY.dusk, 2])

/** He stands, and nothing moves him. */
function rests(s: State, w: World, held: string): void {
  const r = s.ride as Wheel, v = r.v * 0.9, y = w.solid.under(r.at[0], r.at[1] + 0.6, r.at[2])?.y ?? r.at[1]
  s.held = held
  Object.assign(r, { v, at: [r.at[0] + (Math.cos(r.yaw) * v) / 60, r.at[1] + (y - r.at[1]) * 0.3, r.at[2] - (Math.sin(r.yaw) * v) / 60], lean: r.lean * 0.88, leanV: 0, side: 0, vy: 0, air: 0, danger: 0, trouble: 0, stuck: 0, turn: r.turn + v / 60 } satisfies Partial<Wheel>)
}
const lets = (s: State): void => { if (s.held === HELD) s.held = null; if (s.act && ['lookUp', 'look', 'cheer', 'tada'].includes(s.act.kind)) s.act = null; (s.ride as Wheel).help = 60 }
const calm = (s: State): boolean => s.ride.kind === 'wheel' && !s.fall && !s.held && !s.hang && !s.rail && !s.ride.air

/** From the needle: the way to the peak that burns longest, due south and a little to the east (draw/alp/peaks.ts). */
const PEAK = [0.087, 0.996] as const
/** The great bell has rung. */
export function rung(r: Rules, s: State, w: World): void {
  if (r.eve?.is !== 'calls') return
  next(r.eve, s, 'rings')
  // Behind the two of them stands what still sees the sun.
  r.eve.eye = place(s, w, GREAT, PEAK)
  r.strap = 0
  s.fall = null
  s.rail = null
  say(s, 'great', 5, s.ride.at)
}

export function step(r: Rules, s: State, w: World): void {
  const e = r.eve
  if (!e || s.ride.kind !== 'wheel') return
  const t = s.tick - e.tick
  // The wire hums as long as the wind of the evening goes over it.
  const wire = t % HUMS === 0 && (e.is === 'calls' || e.is === 'back') ? w.rails.find((x) => x.id.endsWith('wire')) : undefined
  if (wire) say(s, 'hums', 1, s.rail?.id === wire.id ? s.ride.at : wire.points[0]!, s.rail ? 1 : 0.4)
  offTheWire(e, s, w)
  if (e.is === 'calls') {
    const g = great(w)
    if (!g) return next(e, s, 'back')
    // Whoever is over there already needs no lamp to show him where.
    if (!e.shown && Math.hypot(...[0, 1, 2].map((i) => g.at[i]! - s.ride.at[i]!)) < 40) e.shown = 1
    if (!e.shown) {
      if (t > LAMP.soon && calm(s) && !r.struck?.held && (Math.abs(s.ride.v) < 9 || t > LAMP.late)) { e.shown = s.tick; e.eye = overThere(s, w) }
      return
    }
    const u = s.tick - e.shown
    if (u === 70) say(s, 'lamp', 3, crownOf(s, g))
    if (u < LAMP.shows) return rests(s, w, HELD)
    if (u === LAMP.shows) lets(s)
    return
  }
  if (e.is === 'rings') {
    rests(s, w, HELD)
    // It swings wide: he gets out of its way.
    const g = great(w)!, o = middleOf(s, g), [dx, dz] = [s.ride.at[0] - o[0], s.ride.at[2] - o[2]], l = Math.hypot(dx, dz) || 1, lacks = CLEAR + g.size! * 0.56 - l
    if (lacks > 0.01) { const by = Math.min(lacks, lacks * 0.09 + 0.004); s.ride.at = [s.ride.at[0] + (dx / l) * by, s.ride.at[1], s.ride.at[2] + (dz / l) * by]; s.ride.turn -= by }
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
      e.mark = rollsIn(w, s)
    }
    // Nobody had known that one goes home now (a stranger, 2026-12-31).
    const yard = t % CALLS === 90 && bellsOf(w).find((a) => a.bell.id === 'yard')
    if (yard) sounds(s, yard.bell, 0.9, 'bell-answers')
    return
  }
  if (e.is === 'feast') {
    rests(s, w, HELD)
    // He looks at them, for they look at him; and then at you.
    const home = gathersAt(w), to = Math.atan2(s.ride.at[2] - home.at[2], home.at[0] - s.ride.at[0]) + 0.35
    if (t < FEAST.him) s.ride.yaw = wrap(s.ride.yaw + clamp(wrap(to - s.ride.yaw), -0.03, 0.03))
    if (t === 70) s.act = { kind: 'cheer', tick: s.tick }
    if (t === 170) s.act = null
    if (t === FEAST.him) s.act = { kind: 'look', tick: s.tick, what: 'hi' }
    if (t === FEAST.title) r.title = s.tick
    if (t < FEAST.all) return
    lets(s)
    say(s, 'won', 5, s.ride.at)
    r.night = s.tick
    return next(e, s, 'night')
  }
  // They stay while he is about, and go home when he has ridden on.
  if (s.called && t > 60 * 60 && Math.hypot(gathersAt(w).at[0] - s.ride.at[0], gathersAt(w).at[2] - s.ride.at[2]) > 70) s.called = null
}

/** Whoever has fallen off the wire on his way over is set down where it begins, and looked back the way he had come: W had taken him down into the valley (a stranger, 2026-12-31). So he is turned to it once more. */
function offTheWire(e: Eve, s: State, w: World): void {
  const wire = w.rails.find((x) => x.id.endsWith('wire')), m = e.is === 'calls' && wire ? s.moments.at(-1) : undefined
  if (m?.tick === s.tick && m.kind === 'fall' && s.fall && s.moments.some((o) => o.kind === 'off' && o.what === wire!.id && o.tick === s.tick)) e.off = s.tick
  if (!e.off || !wire || !calm(s) || s.tick - e.off < 30) return
  const from = wire.points[0]!, to = wire.points[1]!, l = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1, before: V3 = [from[0] - ((to[0] - from[0]) / l) * 3, from[1], from[2] - ((to[2] - from[2]) / l) * 3], { at } = s.ride
  e.off = 0
  if (Math.hypot(from[0] - at[0], from[2] - at[2]) > 40) return
  s.ride.yaw = Math.atan2(at[2] - before[2], before[0] - at[0])
  s.safe = { at, yaw: s.ride.yaw }
}

// ---- in the yard

/** A point of the yard as one sees it in that picture: so far to the right of the lantern, and so far behind it. */
function stage(w: World, right: number, deep: number): V3 {
  const { at, yaw } = gathersAt(w), [c, n] = [Math.cos(yaw), -Math.sin(yaw)], x = at[0] - c * deep + n * right, z = at[2] - n * deep - c * right
  return [x, w.solid.under(x, at[1] + 3, z)?.y ?? at[1], z]
}
/** He stands on the right, before the lantern; and from beside it round to the front sit those whom he has brought home, so far off and so far round him (0 is right behind him, a quarter to the left). */
const HIM = [2.7, -1.2] as const
/** And behind the lantern the hens, as high as houses. */
const TOWERS = [[-5.4, 4.6], [0.4, 7.4], [7.2, 5.6]] as const
function seats(w: World, s: State): Record<string, Spot> {
  const all = liftsOf(w).filter((a) => brought(s, a.id)).sort((a, b) => b.lift.tall - a.lift.tall), n = all.length, him = stage(w, ...HIM)
  const great = Object.fromEntries(COME.map((id, i) => { const [right, deep] = TOWERS[i % TOWERS.length]!, at = stage(w, right, deep); return [id, { at, yaw: Math.atan2(at[2] - him[2], him[0] - at[0]) + (i - 1) * 0.5 }] as const }))
  return { ...great, ...Object.fromEntries(all.map((a, i) => {
    // The large ones at the back.
    const u = n > 1 ? i / (n - 1) : 0.5, round = 1.5 + 0.86 * u, far = 5.4 - 2.1 * u + (n > 5 && i % 2 ? 1.8 : 0), at = stage(w, HIM[0] - Math.sin(round) * far, HIM[1] + Math.cos(round) * far)
    // To him, and a little to whoever looks on, or those in front show nothing but their backs.
    const to = Math.atan2(at[2] - him[2], him[0] - at[0])
    return [a.id, { at, yaw: to + wrap(gathersAt(w).yaw - to) * (0.2 + 0.35 * u) }]
  })) }
}
/** The way he rolls up to his place there: in from the right, however he comes. */
function rollsIn(w: World, s: State): Mark {
  const r = s.ride as Wheel, end = stage(w, ...HIM), before = stage(w, HIM[0] + 5, HIM[1] + 1.6), here = r.at, straight = Math.hypot(here[0] - end[0], here[2] - end[2]), { yaw } = gathersAt(w)
  // From the left or from behind he goes round the lantern and everybody first.
  const right = -(here[0] - end[0]) * Math.sin(yaw) - (here[2] - end[2]) * Math.cos(yaw), over = right < 2 ? [stage(w, HIM[0] + 4.5, HIM[1] + 7)] : [], stops: V3[] = [here, ...over, before, end], way: V3[] = [here]
  const at = (i: number): V3 => stops[Math.max(0, Math.min(stops.length - 1, i))]!
  for (let i = 0; i < stops.length - 1; i++) for (let k = 1; k <= 12; k++) {
    const u = k / 12, [a, b, c, d] = [i ? at(i - 1) : [here[0] - Math.cos(r.yaw) * straight * 0.7, 0, here[2] + Math.sin(r.yaw) * straight * 0.7] as const, at(i), at(i + 1), at(i + 2)]
    const on = (j: 0 | 2): number => b[j] + 0.5 * u * (c[j] - a[j] + u * (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j] + u * (3 * (b[j] - c[j]) + d[j] - a[j]))), x = on(0), z = on(2)
    way.push([x, w.solid.under(x, way.at(-1)![1] + 1.6, z)?.y ?? way.at(-1)![1], z])
  }
  return { way, long: way.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - way[i - 1]![0], p[2] - way[i - 1]![2]) : 0), 0), gone: 0, v: Math.abs(r.v), tick: s.tick }
}

// ---- who looks from where

/** Up over him until one sees the chapel from there. */
function overThere(s: State, w: World): V3 | null {
  const g = great(w)
  if (!g) return null
  const it = middleOf(s, g), [x, y, z] = s.ride.at, l = Math.hypot(it[0] - x, it[2] - z) || 1, d = [(x - it[0]) / l, (z - it[2]) / l] as const
  // All of the needle's head, and not only its roof over a hill.
  for (const up of [3.4, 7, 13, 22, 34, 50, 70, 95, 125]) {
    const o: V3 = [x + d[0] * 6.5, y + up, z + d[1] * 6.5]
    if (!w.solid.touch(o, 0.6).length && [2, -14].every((h) => !w.solid.ray(o, [it[0] + d[0] * 13, it[1] + h, it[2] + d[1] * 13]))) return o
  }
  return null
}

export function eye(r: Rules, s: State, w: World, own: Eye, shape: number): Eye | null {
  const e = r.eve
  if (!e || s.fall) return null
  const t = s.tick - e.tick, base = { ...own, up: [0, 1, 0] as V3, both: true, near: 0, soft: 0, on: undefined }
  const g = great(w)
  if (e.is === 'calls' && e.shown && g && e.eye && s.tick - e.shown < LAMP.shows - 20) {
    const it = middleOf(s, g), u = smooth((s.tick - e.shown) / LAMP.shows)
    return { ...base, at: e.eye, aim: [it[0], it[1] - 6 + 4 * (1 - u), it[2]], wide: (0.56 - 0.26 * u) * (shape < 1 ? 1.2 : 1) }
  }
  if (e.is === 'rings' && g) {
    const [x, y, z] = s.ride.at
    if (t < RINGS.near && e.eye) return { ...both(own, e.eye, [[[x, y + 1.9, z], 2.7], [middleOf(s, g), g.size! * 0.6], [[e.eye[0] + PEAK[0] * 16, e.eye[1] + 1.4, e.eye[2] + PEAK[1] * 16], 1.5]], shape, 1 - 0.12 * smooth(t / RINGS.near)), near: 0 }
    // From beside the bell, past its lip: he on the right, and over there the alp, where one after the other answers. Under it the lip had gone through his helmet (a stranger, 2026-12-31).
    const l = Math.hypot(x, z + 60), out = [x / l, (z + 60) / l] as const, u = smooth((t - RINGS.near) / (RINGS.all - RINGS.near)), back = 5.9 + 0.5 * u, aside = 3.7, wide = (shape < 1 ? 1.2 : 0.94) - 0.06 * u
    // So far round to the left of him it looks that he stands well inside the picture, whatever its shape.
    const turn = Math.atan(aside / back) - Math.atan(0.58 * Math.tan(wide / 2) * shape), [c, n] = [Math.cos(turn), Math.sin(turn)], go = [-out[0] * c + out[1] * n, -out[1] * c - out[0] * n] as const, o: V3 = [x + out[0] * back + out[1] * aside, y + 2.1 + 0.3 * u, z + out[1] * back - out[0] * aside]
    return { ...base, at: o, aim: [o[0] + go[0] * 30, o[1] + 1.2 - 2.4 * u, o[2] + go[1] * 30], wide }
  }
  if (e.is === 'back' && e.mark) return feastEye(w, s, base, shape, 0, markOf(e.mark))
  return e.is === 'feast' ? feastEye(w, s, base, shape, t, s.ride.at) : null
}
/** All of them and him, near and low; then his face; and then over them all, out to where the last light is. */
function feastEye(w: World, s: State, base: Eye, shape: number, t: number, him: V3): Eye {
  const { at, yaw } = gathersAt(w), a = yaw + 0.12, narrow = shape < 1
  if (t < FEAST.him) {
    const u = smooth(t / FEAST.him), off = (narrow ? 14.5 : 11.6) - 1.6 * u, c = stage(w, narrow ? 1.2 : 0.7, 0)
    return { ...base, at: [c[0] + Math.cos(a) * off, c[1] + 1.75, c[2] - Math.sin(a) * off], aim: [c[0], c[1] + 2.15, c[2]], wide: narrow ? 1.05 : 0.72, soft: 1.2 }
  }
  if (t < FEAST.away) {
    const u = smooth((t - FEAST.him) / 190), c: V3 = [him[0], him[1] + 2.75, him[2]], l = 4.6 - 0.7 * u, b = a - 0.25
    return { ...base, at: [c[0] + Math.cos(b) * l, c[1] - 0.25, c[2] - Math.sin(b) * l], aim: [c[0], c[1] + 0.12, c[2]], wide: narrow ? 0.95 : 0.7, soft: 1.8 }
  }
  const e = (s.game as Rules).eve!, [gx, gz] = (e.out ??= opens(w)), { at: o, aim } = above(w, gx, gz, smooth((t - FEAST.away) / (FEAST.all - FEAST.away)))
  return { ...base, at: o, aim, wide: narrow ? 1.25 : 0.95 }
}
/** Over them all and back, and out over them that way: `u` from 0 to 1. */
function above(w: World, gx: number, gz: number, u: number): { at: V3; aim: V3 } {
  const back = 12 + 8 * u, m = stage(w, 1.2, -0.6)
  return { at: [m[0] - gx * back, m[1] + 3.2 + 4.6 * u, m[2] - gz * back], aim: [m[0] + gx * 30, m[1] + 2.6 + 4.6 * u, m[2] + gz * 30] }
}
/** Which way is open: first to where the last light is, or else more and more to the south and the west. It had gone through the trough, and the title had stood over the dark (a stranger, 2026-12-31). */
function opens(w: World): readonly [number, number] {
  const ways = [[0.75, 0.66], [0.5, 0.87], [0.26, 0.97], [0, 1], [-0.26, 0.97], [-0.5, 0.87], [-0.8, 0.6]] as const, head = stage(w, ...HIM)
  return ways.find(([x, z]) => [0, 0.2, 0.4, 0.6, 0.8, 1].every((u) => { const { at } = above(w, x, z, u); return !w.solid.touch(at, 1.2).length && !w.solid.ray(at, [head[0], head[1] + 3, head[2]]) && (w.solid.under(at[0], at[1] + 30, at[2])?.y ?? -99) < at[1] })) ?? ways[3]
}
