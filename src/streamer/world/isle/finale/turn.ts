import { add, clamp, lerp, mix3, smooth } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Input, State, V3, Wheel, World } from '../../types'
import { tipOf, type Deck } from '../cursor/deck'
import { secs, type Cursor } from '../cursor/state'
import { inUse, sentence } from '../story/words'
import { storyOf } from '../story'
import { SIZE } from './climb'
import { at, BUTTONS, KNOBS, LEFT, uvw } from './plan'
import { HANGS, hangs, puts, rides } from './rodeo'
import { to, type Finale } from './state'

// It hangs still. He breathes, and rolls one turn to the left; and the arrow goes to the left. He stops, and so does the arrow. He looks at it. He looks at you. From then on it
// goes wherever he rolls.

/** Seconds: it hangs; he breathes; one turn; nothing; he looks at it; he looks at you. And in how many all his hats are back. */
const T = { sags: 0.7, breathes: 1, turns: 1.25, still: 0.7, down: 1, you: 1.4 }
const HATS = { from: 0.4, all: 1.1 }
/** So many metres it goes for one that he rolls. */
const GAIN = 1.25
/** From when to when each of these is, once his hats are back at `on`. */
export const beats = (me: Finale): Record<'on' | 'rolls' | 'stops' | 'down' | 'you' | 'his', number> => {
  const on = Math.max(T.sags, HATS.from + (me.kept ? HATS.all : 0)), rolls = on + T.breathes, stops = rolls + T.turns, down = stops + T.still, you = down + T.down
  return { on, rolls, stops, down, you, his: you + T.you }
}

/** Where it hangs, for whoever rolls it about: the middle of its back, to the right and up. */
const lies = ([u, v]: readonly [number, number], s: State, pitch = 0): Deck => {
  const t = s.tick / 60
  return { ...hangs(), at: at(u, v + 0.18 * Math.sin(t * 1.3), HANGS.w), pitch: HANGS.pitch + pitch + 0.012 * Math.sin(t * 0.9) }
}

export function stepGives(me: Finale, c: Cursor, s: State): void {
  const t = secs(s, me.tick), r = s.ride as Wheel, b = beats(me)
  if (s.tick === me.tick + 1) {
    me.kept = me.hats.length
    me.aim = [HANGS.u, HANGS.v]
    me.aimV = [0, 0]
  }
  const every = Math.max(3, Math.min(9, Math.round((HATS.all * 60) / Math.max(1, me.kept))))
  if (t > HATS.from && s.tick % every === 0 && me.hats.length) puts(me, s, 1)
  // One turn, softly begun and softly ended: and what is under him goes with it, tick for tick.
  const turned = smooth((t - b.rolls) / T.turns), was = smooth((t - 1 / 60 - b.rolls) / T.turns), by = (turned - was) * 2 * Math.PI * r.radius
  me.aim = [me.aim[0] - by * GAIN, me.aim[1]]
  if (by > 0.02 && s.tick % 7 === 0) say(s, 'tick', 1, r.at, 0.8)
  // It has let its tip sink, and its tail.
  const sag = smooth(t / T.sags), d = lies(me.aim, s, -0.1 * Math.sin(Math.min(1, t / 0.5) * Math.PI) * (1 - sag))
  c.hand!.deck = { ...d, at: add(d.at, [0, 1, 0], -1.1 * sag * (1 - smooth((t - b.on) / 0.8))) }
  const yaw = turn(r.yaw, t > b.on - 0.4 ? LEFT : r.yaw, 3.4)
  rides(s, c.hand!.deck, yaw, by * 60)
  r.turn += by / r.radius
  Object.assign(r, { lean: r.lean * 0.9, leanV: 0, crouch: r.crouch * 0.85 })
  me.near = uvw(r.at)
  const cue = (sec: number): boolean => s.tick - me.tick === Math.round(sec * 60)
  if (cue(b.on + 0.3)) say(s, 'phew', 2, r.at)
  if (cue(b.stops)) say(s, 'tk', 1, r.at)
  if (cue(b.down)) s.act = { kind: 'under', tick: s.tick }
  if (cue(b.you)) s.act = { kind: 'look', tick: s.tick }
  // It has gone where he has rolled, and he tries whether it does that again: then it does. Somebody had pressed W, A and D while he looked, and thought that it is none of his business (2026-12-31).
  const keyed = !!(s.input.drive || s.input.lean), tries = keyed && me.keyed === false && t > b.stops + 0.1
  me.keyed = keyed
  if (t < b.his && !tries) return
  s.act = null
  me.press = -999
  me.held = s.input.jump
  to(me, s, 'his')
}
/** Turned on towards `to`, so many radians a second at most. */
export const turn = (yaw: number, to: number, most: number): number => wrap(yaw + clamp(wrap(to - yaw), -most / 60, most / 60))

// ---- it is his: before the window

/** Metres a second; how soon it is as fast as that, and how soon it stands. */
const GOES = { most: 23, soon: 5, stops: 11 }
/** Seconds until it strikes, and until it is back. */
export const STRIKES = 0.11, BACK = 0.34
const EDGE = { u: 50, low: -29, high: 28 }

/** Where the small window stands: over where he was when he pressed. */
const answerAt = ([u, v]: readonly [number, number]): V3 => [clamp(u - 5, -30, 30), clamp(v + 18, -6, 18), 15]
/** From where one sees him before the window. */
export const seenFrom = ([u, v]: readonly [number, number]): V3 => [clamp(u, -36, 40) * 0.92, v + 9.4, HANGS.w + 23]
/** The faces of the buttons are so far before the glass. */
const FACE = 3.7
/** Where the tip is on the window for whoever looks from there: what it covers is what it points at. (It hangs far before the glass: straight ahead of it was something else.) */
export function covers(aim: readonly [number, number]): V3 {
  const o = seenFrom(aim), tip = uvw(tipOf({ ...hangs(), at: at(aim[0], aim[1], HANGS.w) })), k = (o[2] - FACE) / (o[2] - tip[2])
  return [o[0] + (tip[0] - o[0]) * k, o[1] + (tip[1] - o[1]) * k, FACE]
}
/** What its tip points at. */
export function under(aim: readonly [number, number]): string | null {
  const [x, y] = covers(aim)
  for (const name of ['Empty', 'Cancel'] as const) {
    const b = BUTTONS[name]
    if (Math.abs(x - b.u) < b.a + 0.8 && Math.abs(y - b.v) < b.b + 0.8) return name
  }
  return KNOBS.find((k) => k.name === 'x' && Math.hypot(x - k.u, y - k.v) < k.a + 0.8)?.name ?? null
}

/** From where it hangs to where its tip is on that. */
function dart(aim: readonly [number, number]): V3 {
  const [u, v] = covers(aim), tip = tipOf({ ...hangs(), at: at(aim[0], aim[1], HANGS.w) }), to = at(u, v, FACE + 0.5)
  return [to[0] - tip[0], to[1] - tip[1], to[2] - tip[2]]
}
/** That is what it points at now. */
export function points(me: Finale, s: State, on: string | null): void {
  if (on !== me.on) me.since = s.tick
  me.on = on
}

/** He rolls on it, whichever way the keys say; and that way it goes. */
export function rolls(s: State, i: Pick<Input, 'drive' | 'lean'>, v: number, d: Deck, front: number): void {
  const r = s.ride as Wheel, [drive, lean] = [i.drive ?? 0, i.lean ?? 0]
  const yaw = drive || lean ? turn(r.yaw, front - Math.atan2(lean, drive), 11) : r.yaw
  rides(s, d, yaw, Math.min(v, 9))
  r.turn += (Math.min(v, 14) * 0.8) / 60 / r.radius
  Object.assign(r, { lean: r.lean * 0.85, leanV: 0, danger: 0, trouble: 0 })
}

export function stepHis(me: Finale, c: Cursor, s: State, w: World): void {
  const { drive, lean, jump } = s.input, asks = me.asked > 0
  const want: [number, number] = [lean * GOES.most, drive * GOES.most * 0.75], k = 1 - Math.exp(-(lean || drive ? GOES.soon : GOES.stops) / 60)
  me.aimV = [lerp(me.aimV[0], want[0], k), lerp(me.aimV[1], want[1], k)]
  me.aim = [clamp(me.aim[0] + me.aimV[0] / 60, -EDGE.u, EDGE.u), clamp(me.aim[1] + me.aimV[1] / 60, EDGE.low, EDGE.high)]
  const on = under(me.aim)
  if (on !== me.on && on && !asks) say(s, 'tick', 1, s.ride.at, 1)
  points(me, s, asks ? null : on)
  me.moved ||= !!(lean || drive)
  // It goes in as far as the glass, and comes back.
  const t = secs(s, me.press), in_ = t < STRIKES ? smooth(t / STRIKES) : 1 - smooth((t - STRIKES) / (BACK - STRIKES))
  const d = lies(me.aim, s, -0.16 * in_)
  c.hand!.deck = { ...d, at: add(d.at, dart(me.aim), Math.max(0, in_)), press: 0.5 * Math.max(0, in_) }
  rolls(s, { drive, lean }, Math.hypot(...me.aimV), c.hand!.deck, -Math.PI / 2)
  me.near = uvw(s.ride.at)
  if (jump && !me.held && t > BACK) {
    me.press = s.tick
    say(s, 'clickOn', 1, s.ride.at)
  }
  me.held = jump
  if (s.tick !== me.press + Math.round(STRIKES * 60)) return
  if (asks) {
    me.asked = 0
    return say(s, 'window-shut', 2, s.ride.at)
  }
  if (me.on === 'Empty') {
    // The answer it has had all the time.
    me.asked = s.tick
    me.answer = answerAt(me.aim)
    me.says = sentence(inUse(w, s), storyOf(s)?.order)
    return say(s, 'window', 3, s.ride.at)
  }
  if (!me.on) return say(s, 'tk', 1, s.ride.at)
  me.shut = s.tick
  say(s, 'canceled', 5, s.ride.at, 1)
  to(me, s, 'folds')
}

/** Seconds: the button goes down, and the window folds; a moment he looks at where it was; then it turns round with him, to where the sun comes up. */
export const FOLD = { waits: 0.75, long: 0.45, stays: 1.45, turns: 1.8 }
/** How much of the window is there, 1 to 0. */
export const folded = (me: Finale, s: State): number => (me.shut ? 1 - clamp((secs(s, me.shut) - FOLD.waits) / FOLD.long) ** 2 : 1)

/** True when the island is his. */
export function stepFolds(me: Finale, c: Cursor, s: State): boolean {
  const t = secs(s, me.tick), r = s.ride as Wheel, k = smooth((t - FOLD.stays) / FOLD.turns), from = lies(me.aim, s), end = east()
  const out = t < BACK - STRIKES ? 1 - smooth(t / (BACK - STRIKES)) : 0
  const d: Deck = { ...from, at: add(mix3(from.at, end.at, k), dart(me.aim), out), yaw: wrap(from.yaw + wrap(end.yaw - from.yaw) * k), pitch: lerp(from.pitch - 0.16 * out, end.pitch, k) }
  c.hand!.deck = d
  rides(s, d, turn(r.yaw, d.yaw, 5), 0)
  me.near = uvw(r.at)
  if (Math.round(FOLD.waits * 60) === s.tick - me.tick) say(s, 'lastFolds', 4, at(0, 0, 0), 1)
  return t > FOLD.stays + FOLD.turns
}
/** From there he goes on: high beside the mountain, his face to the sun, and between the two is the button. */
export const east = (): Deck => ({ at: at(80, 3, 62), yaw: -0.74, pitch: 0, roll: 0, size: SIZE, press: 0 })
