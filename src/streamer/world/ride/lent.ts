import { heightAt } from '../solid'
import type { Eye, Lens, State, V3, World } from '../types'
import { along } from './glide'
import { goesIn } from './level'
import { closes, FRAME, leastOf, shareOf, whole } from './frame'
import { around, round, type Round } from './round'
import { picks } from './seeks'
import { alone, onlyDives } from './show'
import { past, sightOf } from './sight'
import { clear } from './swing'
import { DT, clamp, wrap } from './tuning'
import { drowned } from './water'

// The eye a place lends (Site.lens), or a game (Game.eye). From one to the next it goes over softly, and keeps up with him while it does: what is
// eased is how far the two are apart, not where they are. A place draws up its eye for a window that is wider than high; for any other it is made to
// fit here, unless it asks for the shape itself. A game fits its own.

type On = Lens | 'game'
const GAME = 0.6
/** To one that is about two of them, and back from it, for he stands there and nobody is in a hurry. */
const SLOW = 0.8
/** No place does it in less, and a long way takes longer: so many metres a second, on the whole. */
const SOFT = 0.5, PACE = 22
/** And so many seconds more, if it goes half round him on its way. */
const ROUND = 0.45
/** A `clear` lens sees him now, and in so many seconds. */
const SOON = 0.5
/** From one change to the next at least so many seconds. */
const KEEPS = 1
/** So high over the ground his own eye is at least. */
const LEAST = 0.7
/** So many seconds a place may look away from him. */
const LOSES = 0.35
/** Farther than this, in metres, it does not go over softly. */
const CUT = 45
/** So many seconds he may be small in it, and in so many more it has closed on him. */
const SMALL = 1.3, CLOSES = 0.7
/** Whoever has fallen is alone, and not half as high as he is with his wheel, which is what is measured: as if he took so much of it with that. */
const FALLEN = 0.75
/** In a narrow window he is never farther from its middle than this (1 is its edge). */
const INSIDE = 0.56
/** And with an eye that knows the shape of the window no farther than this. */
const ROOM = 0.8
interface Lent { on: On | null; tick: number; since: number; blend: number; idle: number; last: Eye; off: Apart; /** For how many ticks one has not seen him with it, and which lens has lost him so for good, until he has left its box. */ gone: number; lost: Lens | null; /** For how many seconds he has been small in it. */ small: number; /** `last` as it was shown: gone round him a little (swing.ts). */ shown: Eye; /** Which of the places of a lens that offers several it has. */ pick: { lens: On; i: number; since: number } | null }
interface Apart { at: V3; aim: V3; up: V3; wide: number; round?: Round | null }
const all = new WeakMap<State, Lent>()
/** What one saw a moment ago, whoever lent it. */
export const lastSeen = (s: State): Eye | undefined => { const l = all.get(s); return l && s.tick - l.tick < 9 ? l.shown : undefined }
/** Ticks that went by while a game held the world still. */
const stood = new WeakMap<State, number>()
/** A game says so in each of them (Game.holds): then an eye goes over in a pause too. */
export const standsStill = (s: State): void => void stood.set(s, (stood.get(s) ?? 0) + 1)

/** Whose eye it is now, by its name; none: his own. */
export const lentOf = (s: State): string => { const on = all.get(s)?.on; return !on ? '' : on === 'game' ? on : on.id }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]

/** How much wider the angle of a lens has to be, so that a narrow window sees as much to the sides as a wide one. */
export const fit = (angle: number, shape: number): number => 2 * Math.atan(Math.tan(angle / 2) * clamp(1.5 / shape, 1, 1.6))

/** The eye of a place in a window of this shape: and where that is still too narrow for him, it turns to him. */
const fitted = (e: Eye, on: V3, shape: number): Eye => (shape >= 1.5 ? e : turned({ ...e, wide: fit(e.wide, shape) }, on, shape, INSIDE))
/** It turns to him just so far that he is no farther from the middle of the picture than `inside` (1 is its edge). */
function turned(e: Eye, on: V3, shape: number, inside: number, always = false): Eye {
  const [aim, him] = [sub(e.aim, e.at), sub(on, e.at)]
  const off = wrap(Math.atan2(him[2], him[0]) - Math.atan2(aim[2], aim[0]))
  // Whom one would not see in a wide window either is not what it is about.
  if (!always && Math.abs(off) > Math.atan(Math.tan(e.wide / 2) * 1.78)) return e
  const most = Math.atan(Math.tan(e.wide / 2) * shape * inside)
  const by = off - clamp(off, -most, most)
  if (!by) return e
  const [c, n] = [Math.cos(by), Math.sin(by)]
  return { ...e, aim: add(e.at, [aim[0] * c - aim[2] * n, aim[1], aim[0] * n + aim[2] * c], 1) }
}

/** Some draw themselves up for the shape of the window; but he is in the picture with those too. */
const suits = (l: Lens, e: Eye, him: V3, shape: number): Eye => (l.eye.length > 1 ? turned(e, him, shape, ROOM) : fitted(e, him, shape))

/** On a slope the land behind him is higher than he is: the eye stands on it and not in it. But not if he is under it himself. */
function over(w: World, e: Eye, him: V3): Eye {
  const y = heightAt(w.land, e.at[0], e.at[2]) + LEAST
  return y > e.at[1] && him[1] > heightAt(w.land, him[0], him[2]) - 1 ? { ...e, at: [e.at[0], y, e.at[2]] } : e
}
/** Nor does he slide to its edge while a place looks at something beside him: no farther from the middle than this. */
const ASIDE = 0.32
/** All of him is in it, from the foot of the cheese to the top of his hats, for every eye that comes near him and for one that a place makes out of his own and lifts. */
function framed(w: World, own: Eye, s: State, shape: number): Eye {
  const e = own.near ? over(w, own, where(s)) : own
  if (!e.near || !rides(s)) return e
  const all = whole(e, s)
  return e.both || e.still ? all : turned(all, where(s), shape, ASIDE, true)
}
const rides = (s: State): boolean => !s.fall && !s.hang && !s.held && !s.rail && !s.foot && s.ride.kind === 'wheel'
/** A view in which he is small is for a moment: then it closes on him, whoever has lent it. Not one that is about somebody else as well (Eye.both). */
function near(e: Eye, s: State, shape: number, small: number): Eye {
  const u = clamp((small - SMALL) / CLOSES)
  return u ? closes(e, s, s.fall ? FALLEN : leastOf(shape) * 1.1, u * u * (3 - 2 * u)) : e
}

function lens(w: World, s: State, idle: number, shape: number, his: Eye, lost: Lens | null): { lens: On; eye: Eye } | null {
  const only = alone(s), cuts = only && !!w.map.level && onlyDives(s)
  if (only && !cuts) return null
  const p = s.fall ? s.fall.him.at : s.ride.at
  for (const l of w.lenses) {
    if (l === lost || (cuts && l.blend !== 0) || (l.idle && idle < l.idle / DT)) continue
    if (!inBox(l, p)) continue
    const own = l.eye(s, shape, his)
    const eye = own && suits(l, own, p, shape)
    // Lent only while one sees him from there: then it is he who has to stay in sight.
    // And whoever only says from where one looks means him: without that nothing goes from before him (draw/way.ts), and at the foot of the mountain one had looked at him through stem after stem (2026-12-31).
    // Not a view one gets for touching nothing, nor one that is about somebody else as well: what stands there was put there.
    if (eye && (!l.clear || sees(w, s, eye))) return { lens: l, eye: !eye.on && (l.clear || (!l.idle && !eye.both)) ? { ...eye, on: his.on } : eye }
  }
  return null
}
function sees(w: World, s: State, { at }: Eye): boolean {
  const { yaw, v } = s.ride
  const see = sightOf(w, s)
  const him: V3 = s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 2.3, s.ride.at[2]]
  const by: V3 = s.fall ? s.fall.him.v : [Math.cos(yaw) * v, 0, -Math.sin(yaw) * v]
  return [0, SOON].every((t) => past(see, add(him, by, t), add(at, by, t)) === 1)
}
const inBox = ({ at, half }: Lens, p: V3): boolean => Math.abs(p[0] - at[0]) <= half[0] && Math.abs(p[1] - at[1]) <= half[1] && Math.abs(p[2] - at[2]) <= half[2]
/** He is in its picture, and not just at the edge of it. */
export function shows({ at, aim, wide }: Eye, him: V3, shape: number): boolean {
  const [f, d] = [sub(aim, at), sub(him, at)], flat = Math.hypot(f[0], f[2]) || 1, long = Math.hypot(...f) || 1
  const far = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / long, across = (d[2] * f[0] - d[0] * f[2]) / flat
  const over = (d[1] * flat - (f[1] * (d[0] * f[0] + d[2] * f[2])) / flat) / long, half = far * Math.tan(wide / 2) * 0.88
  return far > 0 && Math.abs(across) < half * shape && Math.abs(over) < half
}
/** Whether one can go from one eye to the other without going through a wall. */
const open = (w: World, s: State, a: Eye, b: Eye): boolean => past(sightOf(w, s), a.at, b.at) === 1

const where = (s: State): V3 => (s.fall ? s.fall.him.at : s.ride.at)
/** What it looks at, taken as near as he is: on the way from an eye that looks at him to one that looks at the mountain that point had run off ahead, and nearly all of the turn lay in the first tenth of it (2026-12-31). */
function aimed(e: Eye, him: V3): V3 {
  const f = sub(e.aim, e.at), l = Math.hypot(...f) || 1, d = sub(him, e.at)
  return add(e.at, f, Math.max(3, (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / l) / l)
}
/** `own` is what he would see without; `game` what the game lends, which goes before any place. */
export function lent(w: World, s: State, own: Eye, shape: number, calm: boolean, game?: Eye | null): Eye {
  if (!w.lenses.length && game === undefined) return framed(w, own, s, shape)
  const was = all.get(s)
  const tick = s.tick + (stood.get(s) ?? 0)
  const gone = was ? tick - was.tick : Infinity
  const { drive, lean, jump, squeak } = s.input
  const idle = drive || lean || jump || squeak ? 0 : (was?.idle ?? 0) + (gone < 90 ? Math.max(0, gone) : 0)
  // A place that shows something else for longer than a moment while he rolls on has to give him back.
  let [out, lost] = was && gone >= 0 && gone < 90 ? [was.gone, was.lost] : [0, null]
  if (lost && !inBox(lost, where(s))) lost = null
  let now = game ? { lens: 'game' as const, eye: game } : lens(w, s, idle, shape, own, lost)
  // (And it is he who has to be seen in it, or a post came back before him for just that second.)
  // Whoever has only just got an eye, or his own back, keeps it for a second, unless it was only lent for as long as he touches nothing: at the edge of a box it had come and gone three times while he steered.
  // But a cut that a place has set for just this moment does not wait, where the lens stands level: it had waited inside of the ox.
  const cuts = w.map.level && now && now.lens !== 'game' && now.lens !== was?.on && now.lens.blend === 0
  if (was && !game && !cuts && gone >= 0 && gone < 9 && was.on !== 'game' && !was.on?.idle && now?.lens !== (was.on ?? undefined) && (tick - was.since) * DT < KEEPS && !alone(s)) {
    const own_ = was.on?.eye(s, shape, own), eye = own_ && was.on && suits(was.on, own_, where(s), shape)
    if (!was.on) now = null
    else if (eye && shows(eye, add(where(s), [0, 1, 0], s.fall ? 0 : 1.9), shape)) now = { lens: was.on, eye: w.map.level && !eye.on && !eye.both ? { ...eye, on: own.on } : eye }
  }
  // Of several places the one from which one sees him.
  let pick: Lent['pick'] = null
  const several = !!now?.eye.or && !!w.map.level
  if (now?.eye.or && w.map.level) {
    const { or, ...first } = now.eye, all_ = [first, ...or]
    pick = { lens: now.lens, ...picks(w, s, all_.map((e) => e.at), was?.pick?.lens === now.lens && gone >= 0 && gone < 9 ? was.pick : null) }
    now = { ...now, eye: { ...first, ...all_[pick.i] } }
  }
  const heart = add(where(s), [0, 1, 0], s.fall ? 0 : 1.9), see = sightOf(w, s)
  if (now && now.lens !== 'game' && !s.held && !s.rail && (!shows(now.eye, heart, shape) || (past(see, heart, now.eye.at) < 1 && past(see, heart, own.at) === 1))) {
    // Of a place that offers several it is the others one asks, and it is not lost for that.
    if ((out += Math.min(9, gone)) > LOSES / DT) [lost, now, out] = several ? [lost, now, out] : [now.lens, null, 0]
  } else out = 0
  const to = framed(w, now?.eye ?? own, s, shape)
  const fresh = !was || gone < 0 || gone > 90
  let { since, blend, off } = fresh ? { since: 0, blend: 0, off: null as unknown as Apart } : was
  if (!fresh && now?.lens !== (was.on ?? undefined)) {
    const by = (now?.lens ?? was.on)!
    // Somebody has set him down somewhere else, in the sky or in a room: a cut. Where the lens stands level it always goes round him: he rides on meanwhile, and the straight way had gone two metres past his nose (2027-01-01).
    const far = Math.hypot(was.last.at[0] - to.at[0], was.last.at[1] - to.at[1], was.last.at[2] - to.at[2])
    blend = calm || far > CUT || (w.map.level && was.on && was.on !== 'game' && was.on.blend === 0) || (by !== 'game' && by.clear && !open(w, s, was.last, to)) ? 0 : by === 'game' ? now?.eye.takes ?? was.last.takes ?? (now?.eye.both || was.last.both ? SLOW : GAME) : by.blend && Math.max(SOFT, by.blend, far / PACE)
    since = tick
    off = { at: sub(was.last.at, to.at), aim: sub(aimed(was.last, heart), aimed(to, heart)), up: sub(was.last.up, to.up), wide: was.last.wide - to.wide, round: !blend ? null : w.map.level ? round(w, s, where(s), was.last.at, to.at, true) : round(w, s, where(s), was.last.at, to.at) }
    if (off.round) blend = Math.max(GAME, blend) + (ROUND * Math.min(Math.PI, Math.abs(off.round.turn))) / Math.PI
  }
  // Where the horizon stays it takes the time it needs for that.
  if (w.map.level && !fresh && blend && since === tick) blend = Math.max(blend, goesIn(was.last, to, off.round?.turn, (now?.lens ?? was.on) !== 'game' && !s.fall))
  // Nor past anything that would come between the two on its way: then it is a cut (two art directors, 2027-01-02: round him it had gone through the post of the bell).
  if (w.map.level && !fresh && blend && since === tick && !s.fall && !s.held && s.ride.kind === 'wheel' && !along(w, s, see, was.last.at, to.at)) blend = 0
  // And none goes softly through the skin of the water.
  if (!fresh && drowned(w, s, was.last.at) !== drowned(w, s, to.at)) blend = 0
  // To where he hangs show.ts goes by itself, from what one saw last.
  if (s.hang) blend = 0
  const u = blend ? clamp((tick - since) * DT / blend) : 1
  const k = 1 - u * u * (3 - 2 * u)
  const goes = k ? { ...to, at: off.round ? around(to.at, where(s), off.at[1], off.round, k) : add(to.at, off.at, k), aim: add(aimed(to, heart), off.aim, k), up: add(to.up, off.up, k), wide: to.wide + off.wide * k } : to
  // Whoever falls just then is in it all the way there, however close the eye is that waits for him; and so is he who has brought somebody.
  const eye = k && (s.fall || now?.eye.both) ? turned(goes, where(s), shape, s.fall ? INSIDE : ROOM, true) : goes
  // Small from the first picture on, as somebody finds him who has only just come: then it has closed already.
  const his = (rides(s) || (s.fall && now && now.lens !== 'game' && s.ride.kind === 'wheel')) && !eye.both && !eye.still && (eye.near || (now && now.lens !== 'game')) ? shareOf(eye, s) : null
  const small = his === null ? 0 : fresh ? (his < FRAME.small ? SMALL + CLOSES : 0) : clamp(was.small + (his < FRAME.small ? 1 : his > leastOf(shape) ? -1 : 0) * gone * DT, 0, SMALL + CLOSES)
  const last = near(eye, s, shape, small)
  // What a game lends has been put just there, between what is about to be cut out and whatever else (isle/cursor): it does not go round him.
  const shown = eye.still ? last : clear(w, s, last, rides(s) && his !== null && !!eye.near && now?.lens !== 'game', calm)
  all.set(s, { on: now?.lens ?? null, tick, since, blend, idle, last, off, gone: out, lost, small, shown, pick })
  return shown
}
