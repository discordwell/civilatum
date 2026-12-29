import { add, atIn, clamp, mix3, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/plate/ground'
import { place } from '../../places/plate/letters'
import { framed } from '../../places/plate/framed'
import { marked } from '../../places/plate/pointer'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import { newWheel } from '../../ride/state'
import { toQuat } from '../../ride/turns'
import type { Car, Eye, Frame, Input, Shot, State } from '../../types'
import { drawWheel } from '../../hero/wheel'
import { follow, leaves, OFF, sendTo, tk } from './arrow'
import { drawPieces, pieceFrame, sizeOf, type Piece } from './pieces'
import { coloured } from './colour'
import { CAR, MID, TITLE } from './plan'
import type { Rules } from './rules'
import { onButton, osWindow, popped, type Asked } from './window'

// Round one: "new idea. delete everything." The car goes piece by piece while he still sits in it. What is left at the end is what was in
// the boot, and he on it.

export interface Deleting {
  /** The tick from which it is counted: the first key. */
  t0: number
  /** So many of the letters are done, and so many pieces are gone. */
  words: number
  cut: number
  scene: 'drive' | 'falls' | 'rolls' | 'asks' | 'goes' | 'over'
  since: number
  /** Where the wheel in the boot is now, along the car, and how high; and how fast it turns. */
  boot: { x: number; y: number; turn: number }
  /** Tipped to the side that has no wheel, and how far he has gone up since nothing weighs him down. */
  sag: { roll: number; pitch: number; up: number }
  /** Yes is 0, No is 1. */
  hot: number
  /** He has seen it: the arrow is in a hurry. ("Still funny once more. Not a third time", and no way to skip it: a stranger, 2026-12-29.) */
  quick?: boolean
}
/** So many times faster it goes then. */
const HURRY = 2.3
const paceOf = (d: Deleting): number => (d.quick ? HURRY : 1)

/** Seconds from the first key: the piece goes, and for so long before that it is marked. */
const CUTS: readonly { at: number; mark: number; what: Piece }[] = [
  { at: 4.35, mark: 0.45, what: 'luggage' }, { at: 5.4, mark: 0.4, what: 'roof' },
  { at: 6.4, mark: 0.35, what: 'door1' }, { at: 6.6, mark: 0.13, what: 'door3' }, { at: 6.9, mark: 0.2, what: 'door0' }, { at: 7.1, mark: 0.13, what: 'door2' },
  // The body with the motor in it. Four wheels, a seat and he go on.
  { at: 8.15, mark: 0.5, what: 'shell' }, { at: 9.3, mark: 0.35, what: 'wheel0' },
  { at: 10.3, mark: 0.3, what: 'wheel1' }, { at: 10.48, mark: 0.1, what: 'wheel3' }, { at: 10.66, mark: 0.1, what: 'wheel2' },
  { at: 11.5, mark: 0.35, what: 'seat' }, { at: 11.95, mark: 0.12, what: 'book0' }, { at: 12.18, mark: 0.1, what: 'book1' }, { at: 12.41, mark: 0.1, what: 'book2' },
  { at: 13.15, mark: 0.4, what: 'rim' },
]
/** The letters: C A R are taken away, from the back; and M O U S E are put there. */
const TAKES = [{ at: 0.95, i: 2 }, { at: 1.15, i: 1 }, { at: 1.35, i: 0 }] as const
const PUTS = [1.6, 1.74, 1.88, 2.02, 2.16] as const
const FALLS = 14.1, ASKS = 1.35, WAITS = 2.6
export const QUESTION: Asked = { text: 'Delete "mouse"?', buttons: ['Yes', 'No'] }

export const begin = (t0: number, quick = false): Deleting => ({ ...(quick && { quick }), t0, words: 0, cut: 0, scene: 'drive', since: t0, boot: { x: -2.3, y: 1.55, turn: 0 }, sag: { roll: 0, pitch: 0, up: 0 }, hot: 0 })

const gone = (d: Deleting, p: Piece): boolean => CUTS.findIndex((c) => c.what === p) < d.cut
export const left = (d: Deleting, p: Piece): boolean => !gone(d, p)

/** The keys as the car gets them: there is less and less that could listen. */
export function driven(d: Deleting, s: State, input: Input): Input {
  if (d.scene !== 'drive') return d.scene === 'over' ? input : {}
  // Whoever lets go is pushed along gently: the arrow has no time.
  return { ...input, drive: Math.max(input.drive ?? 0, s.ride.v < 4 ? 0.6 : 0), jump: false }
}

export function step(r: Rules, s: State, input: Input): void {
  const d = r.car!
  const t = ((s.tick - d.t0) / 60) * paceOf(d)
  const a = r.arrow
  if (d.scene === 'drive') {
    const c = s.ride as Car
    words(r, d, s, t)
    if (d.words === TAKES.length + PUTS.length) cuts(r, d, s, c, t)
    rolling(d, c)
    limits(d, c)
    // Once there is no wheel left to pull, it finds back to the middle, or he would miss the ramp.
    if (!left(d, 'wheel1') && Math.abs(input.lean ?? 0) < 0.1) c.yaw += clamp(wrap(Math.atan2(c.at[2] - MID, 14) - c.yaw) * 0.05, -0.011, 0.011)
    if (t > 3.4) shovel(s, c)
    c.bare = { y: d.sag.up, roll: d.sag.roll, pitch: d.sag.pitch, rim: left(d, 'rim'), motor: left(d, 'shell') }
    if (d.cut === CUTS.length) {
      // He looks at his paws. He looks at you.
      const since = t - CUTS[CUTS.length - 1].at
      s.act = { kind: since < 0.45 ? 'nothing' : 'look', tick: s.act?.kind === (since < 0.45 ? 'nothing' : 'look') ? s.act.tick : s.tick }
      follow(a, s, OFF(c.at))
      if (t >= FALLS) drop(r, d, s, c)
    }
    return
  }
  // What he rides now finds the middle of the course by itself, as on a road.
  if (d.scene !== 'asks' && Math.abs(input.lean ?? 0) < 0.1 && !s.fall) s.ride.yaw += clamp(wrap(Math.atan2(s.ride.at[2] - MID, 14) - s.ride.yaw) * 0.05, -0.012, 0.012)
  if (d.scene === 'falls') {
    if (s.ride.air) return
    Object.assign(d, { scene: 'rolls', since: s.tick })
    say(s, 'phew', 3, s.ride.at, 1)
    return
  }
  const since = (s.tick - d.since) / 60
  if (d.scene === 'rolls') {
    // It takes him along for a moment. Then it is back.
    if (since < 0.75) return
    s.held = 'mouseGame'
    s.ride.v = 0
    Object.assign(d, { scene: 'asks', since: s.tick, hot: 0 })
    a.tip = add(s.ride.at, [16, 18, -18])
    sendTo(a, s, 0.5)
    say(s, 'hush', 4, s.ride.at, WAITS + ASKS)
    s.act = { kind: 'look', tick: s.tick }
    return
  }
  if (d.scene === 'asks') {
    const f = windowAt(s)
    if (since < 0.5) {
      follow(a, s, add(s.ride.at, [0.2, 3.7, 1]))
      return
    }
    if (since < 0.52) {
      tk(a, s, 'mouse')
      sendTo(a, s, 0.42)
      return
    }
    if (!d.hot) {
      if (since < ASKS + WAITS / paceOf(d) && !(input.squeak && since > 1)) return void follow(a, s, onButton(f, 0))
      d.hot = 1
      sendTo(a, s, 0.55)
    }
    const slid = (s.tick - a.since) / 60
    if (slid < 1.05) return void follow(a, s, onButton(f, 1))
    tk(a, s, 'no')
    sendTo(a, s, 0.9)
    s.held = null
    s.act = null
    Object.assign(d, { scene: 'goes', since: s.tick })
    return
  }
  if (d.scene === 'goes') {
    follow(a, s, OFF(s.ride.at))
    if (since > 1.1) {
      a.shown = false
      d.scene = 'over'
    }
  }
}

/** Three letters go, five come: if he has gone through them already they change where they lie. */
function words(r: Rules, d: Deleting, s: State, t: number): void {
  const a = r.arrow
  const now = d.words
  if (now >= TAKES.length + PUTS.length) return
  const where = (i: number): V3 => s.loose.find((l) => l.i === i)?.at ?? [TITLE[0], TOP + 4.5, TITLE[2] + (i - 1) * 3.03]
  if (now < TAKES.length) {
    const { at, i } = TAKES[now]
    const target = add(where(i), [-1, 0.8, 0.6])
    if (!a.shown) {
      a.tip = add(s.ride.at, [-14, 20, 10])
      if (t > 0.4) sendTo(a, s, at - 0.4)
      return
    }
    follow(a, s, target)
    if (t < at) return
    tk(a, s)
    const o = where(i)
    leaves(r, s, o, 0, [0.8, 1.5, 1.5])
    place(s, i, [o[0], -300, o[2]], [0, 0, 0, 1], true)
    d.words++
    sendTo(a, s, now < 2 ? 0.2 : 0.25)
    return
  }
  const k = now - TAKES.length
  // Over GAME (1) if that still stands, five in a row; if not, on the heap.
  const stands = !s.loose.some((l) => l.i >= 3 && l.i < 10)
  const o: V3 = stands ? [TITLE[0], TOP + 4.52, TITLE[2] + (k - 2) * 3.05] : [TITLE[0] + 9 + k * 1.2, TOP + 1.5, TITLE[2] + (k - 2) * 3.4 + 3]
  follow(a, s, add(o, [-1, 1, 0.6]))
  if (t < PUTS[k]) return
  place(s, 10 + k, o, toQuat(turned([0, 0, 0], (k % 2 ? 1 : -1) * 0.05)))
  a.tk = s.tick
  say(s, 'knock', 2, o, 0.7, 'brick')
  d.words++
  sendTo(a, s, 0.16)
}

function cuts(r: Rules, d: Deleting, s: State, c: Car, t: number): void {
  const a = r.arrow
  const next = CUTS[d.cut]
  if (!next) return
  const f = pieceFrame(c, next.what)
  const { half } = sizeOf(next.what)
  // Held so that its body hangs beside the car and not before him.
  follow(a, s, atIn(f, [0, half[1] * 0.4, half[2] * 0.95]))
  if (t < next.at) return
  tk(a, s, next.what)
  leaves(r, s, f.o, c.yaw, half)
  d.cut++
  const after = CUTS[d.cut]
  if (after) sendTo(a, s, Math.max(0.08, ((after.at - after.mark - t) * 0.9) / paceOf(d)))
  else sendTo(a, s, 0.7)
  if (next.what === 'shell') {
    s.act = { kind: 'feet', tick: s.tick }
  }
  if (next.what === 'seat') s.act = { kind: 'nothing', tick: s.tick }
}

/** The wheel in the boot turns with the road all the time, and when there is no boot any more it rolls on, and in under him. */
function rolling(d: Deleting, c: Car): void {
  d.boot.turn += c.v / 60
  if (!left(d, 'shell')) {
    d.boot.y = Math.max(0, d.boot.y - 0.11)
    if (!left(d, 'wheel2')) d.boot.x += (0.9 - d.boot.x) * 0.03
  }
  if (!left(d, 'wheel2')) d.sag.up += (0.75 - d.sag.up) * 0.03
  const three = !left(d, 'wheel0') && left(d, 'wheel1')
  d.sag.roll += ((three ? -0.1 : 0) - d.sag.roll) * 0.2
  d.sag.pitch += ((three ? -0.08 : 0) - d.sag.pitch) * 0.2
}

/** No motor, three wheels, no wheels: it gets slower and pulls to one side, and he steers all the same. */
function limits(d: Deleting, c: Car): void {
  const most = !left(d, 'wheel2') ? 5 : !left(d, 'wheel0') ? 7 : !left(d, 'shell') ? 9.5 : 12.5
  if (c.v > most) c.v += (most - c.v) * 0.05
  if (!left(d, 'shell') && c.v < most * 0.8) c.v += 0.1
  if (!left(d, 'wheel0') && left(d, 'wheel1')) c.yaw += 0.0035
}

/** What he pushes along before him goes over the side: one shall see the car. */
function shovel(s: State, c: Car): void {
  const f = turned(c.at, c.yaw)
  for (const l of s.loose) {
    const [dx, dz] = [l.at[0] - f.o[0], l.at[2] - f.o[2]]
    const [ahead, right] = [dx * f.x[0] + dz * f.x[2], dx * f.z[0] + dz * f.z[2]]
    if (l.held || ahead < 2 || ahead > 8 || Math.abs(right) > 3.2 || l.at[1] < TOP) continue
    const side = right < 0 ? -1 : 1
    l.v = [l.v[0] + f.z[0] * side * 2, Math.max(l.v[1], 3.5), l.v[2] + f.z[2] * side * 2]
    l.quiet = 0
  }
}

/** He drops onto what has been rolling along under him. */
function drop(r: Rules, d: Deleting, s: State, c: Car): void {
  const o = atIn(turned(c.at, c.yaw), [d.boot.x, 0, 0.81])
  const w = newWheel({ at: [o[0], TOP + 0.9, o[2]], yaw: c.yaw })
  Object.assign(w, { v: Math.max(4.5, c.v), whole: true, turn: d.boot.turn, air: 20, vy: 0.4, help: 120 })
  s.ride = w
  s.act = null
  s.safe = { at: [o[0], TOP, o[2]], yaw: 0 }
  Object.assign(d, { scene: 'falls', since: s.tick })
  r.arrow.shown = false
}

/** The window stands before him, turned to whoever looks over his shoulder. */
export function windowAt(s: State): Frame {
  const { at, yaw } = s.ride
  const f = turned(at, yaw)
  const o = atIn(f, [7.2, 3.6, 3.4])
  const g = turned(o, yaw - Math.PI / 2 + 0.16)
  return { o, x: g.x, y: g.y, z: g.z }
}

export function draw(r: Rules, sink: Sink, s: State, _shot: Shot): void {
  const d = r.car!
  const t = (s.tick - d.t0) / 60
  if (d.scene === 'drive' && s.ride.kind === 'car') {
    const c = s.ride
    // It is the last thing here that has a colour, and that goes with it.
    const first = sink.n
    drawPieces(sink, c, (p) => left(d, p))
    coloured(sink, first)
    const g = turned(c.at, c.yaw)
    const hub = atIn(g, [d.boot.x, 1 + d.boot.y, 0.81 * (1 - Math.min(1, d.boot.y / 1.55))])
    const f = turned(hub, c.yaw, 0, -d.boot.turn)
    const from = sink.n
    drawWheel(sink, { ...s, ride: { ...newWheel({ at: hub, yaw: c.yaw }), whole: true } }, f, d.boot.y > 0.8 && left(d, 'roof') ? 0.86 : 1)
    coloured(sink, from)
    const next = CUTS[d.cut]
    if (next && d.words === TAKES.length + PUTS.length && t > next.at - next.mark) {
      const { half } = sizeOf(next.what)
      const u = clamp((t - next.at + next.mark) / Math.min(0.12, next.mark))
      const frame = sink.n
      marked(sink, pieceFrame(c, next.what), [half[0] * u + 0.12, half[1] * u + 0.12, half[2] * u + 0.12], s.tick / 60)
      coloured(sink, frame)
    }
  }
  if (d.scene === 'asks') {
    const u = (s.tick - d.since) / 60
    const o = s.ride.at
    const first = sink.n
    if (u > 0.45) marked(sink, turned([o[0], o[1] + 1.75, o[2]], s.ride.yaw), [1.4, 2.05, 1.25], s.tick / 60)
    coloured(sink, first)
    if (u > 0.55) osWindow(sink, windowAt(s), QUESTION, popped(u - 0.55), d.hot, Math.exp(-(s.tick - r.arrow.tk) * 0.2))
  }
}
/** The eye over his shoulder while the window asks. */
export function eye(r: Rules, s: State, own: Eye, shape: number): Eye | null {
  const d = r.car
  if (d?.scene === 'drive') {
    // The less there is of the car the nearer one looks: in the end there is only he.
    const u = clamp((s.tick - d.t0) / 60 - 8.2, 0, 4.6) / 4.6
    const k = 0.4 * u * u * (3 - 2 * u)
    const him: V3 = [s.ride.at[0], s.ride.at[1] + 2.4 + d.sag.up, s.ride.at[2] + 0.6]
    return { ...own, at: mix3(own.at, him, k), aim: mix3(own.aim, him, k * 1.1) }
  }
  if (d?.scene !== 'asks') return null
  const f = turned(s.ride.at, s.ride.yaw)
  const u = clamp((s.tick - d.since) / 40)
  const k = u * u * (3 - 2 * u)
  return framed({ at: atIn(f, [-9.8 + k * 0.8, 4.4, 3.4]), aim: atIn(f, [6, 2.9, 2.5]), up: [0, 1, 0], wide: 0.86 }, shape)
}
export const START = CAR
