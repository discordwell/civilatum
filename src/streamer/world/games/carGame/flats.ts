import { atIn, mul, Sink, stamp, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { measure } from '../../signs/hand'
import { say } from '../../ride/moments'
import type { Actor, Body, State, V3 } from '../../types'
import { behind, board, front, hasty, pen, PEN, rect, sheet, string, stroke, tape, PAPER, type Outline } from './paper'

// Flats: upright sheets of cardboard, hinged at their foot, as on a stage. One that is let go of topples, slaps down, and lies
// there to be driven over. One that stands before the next takes it with it.

/** What its foot does: `holds` like the wall it says it is; `goes` at the first touch; `waits` until somebody lets go of it. */
export type Foot = 'holds' | 'goes' | 'waits'
export interface Flat {
  id: string
  /** Its foot, and which way its front looks. */
  at: V3
  yaw: number
  wide: number
  high: number
  text: string
  /** Letters on it, in metres, and where their middle is, as a share of its height. */
  letters?: number
  word?: number
  shape?: Outline
  /** A door cut out of its foot: how wide, how high. */
  door?: readonly [wide: number, high: number]
  foot: Foot
  /** It falls against this one (its place in the list); and it is one of a row that goes at a pace of its own (Flats.hurry). */
  next?: number
  row?: boolean
  /** Which way it goes when nobody says: 1 on its face, -1 on its back. */
  way?: 1 | -1
  /** Seconds it takes to come down (by default as long as its height says). */
  time?: number
  /** It hangs on strings from above and never stands on anything. */
  hangs?: boolean
}
/** How far it has gone over (radians, on its face counts up) and how fast; how far its foot has slid, to the right of its front. */
export type Now = [over: number, fast: number, slid: number, free: 0 | 1 | 2]
/** `hurry`: how much faster than by themselves the ones of a row fall, which has to keep up with him. */
export interface Flats {
  now: Now[]
  hurry: number
  /** Those near enough to him to be bumped into or driven over. */
  near: number[]
}

export const THICK = 0.25
export const FLATS = 'flats'
const DT = 1 / 60
/** Lying. */
const DOWN = Math.PI / 2
/** One stands on two cardboard feet: they hold it like a spring, until it leans further than this. */
const STAND = { spring: 60, calm: 3.4, most: 0.34 }

const flatsOf = (s: State): Flats | undefined => s.cast[FLATS] as Flats | undefined

export function frameOf(f: Flat, [over, , slid]: Now): Frame {
  const g = turned([f.at[0], f.at[1] + (over ? THICK / 2 : 0), f.at[2]], f.yaw, 0, -over)
  return slid ? { ...g, o: atIn(g, [0, 0, -slid]) } : g
}

/** Lets go of flat `i`: it goes the way `way`, with a push. */
export function topple(s: State, list: readonly Flat[], i: number, way: 1 | -1 = list[i]!.way ?? -1, push = 0.5): void {
  const now = flatsOf(s)?.now[i]
  if (!now || now[3]) return
  now[3] = 1
  now[1] = way * Math.max(push, way * now[1])
  if (way * now[0] < 0.02) now[0] = way * 0.02
}
export const lies = (s: State, i: number): boolean => flatsOf(s)?.now[i]?.[3] === 2
export const stands = (s: State, i: number): boolean => (flatsOf(s)?.now[i]?.[3] ?? 0) === 0
/** Somebody brushes against it: it sways. */
export function sway(s: State, i: number, by: number): void {
  const now = flatsOf(s)?.now[i]
  if (now && !now[3]) now[1] += by
}

/** How fast it falls: as a sheet of its height does, or so that it takes the time it is given. */
const pull = (f: Flat): number => (f.time ? (3.1 / f.time) ** 2 : 21 / f.high)

function stepOne(f: Flat, now: Now, s: State, hurry: number): void {
  if (now[3] === 2) return
  const [over, fast] = now
  const free = now[3] === 1, dt = free && f.row ? DT * hurry : DT
  let a = (free ? pull(f) * Math.sin(over) : 0) - fast * (free ? 0.25 : STAND.calm)
  if (!free) {
    if (!over && !fast) return
    a -= STAND.spring * over
  }
  now[1] = fast + a * dt
  now[0] = over + now[1] * dt
  if (!free && Math.abs(now[0]) < 0.0005 && Math.abs(now[1]) < 0.002) now[0] = now[1] = 0
  if (!free && Math.abs(now[0]) > STAND.most) {
    if (f.foot === 'goes') now[3] = 1
    else now[0] = Math.sign(now[0]) * STAND.most
  }
  if (Math.abs(now[0]) >= DOWN) {
    const hard = Math.abs(now[1])
    now[0] = Math.sign(now[0]) * DOWN
    if (hard > 0.5) {
      // Once it lifts a finger again.
      now[1] *= -0.13
      const g = frameOf(f, now)
      say(s, 'fwap', f.high > 11 ? 3 : 1, atIn(g, [0, f.high / 2, 0]), Math.min(1, (hard * f.high) / 24), f.id)
    } else {
      now[1] = 0
      now[3] = 2
    }
  }
}

/** How a row goes: one that falls leans on the next and takes it along, and none is down before the next one is. */
function lean(list: readonly Flat[], all: Now[], i: number, s: State): void {
  const f = list[i]!, now = all[i]!
  if (f.next === undefined || now[3] !== 1) return
  const n = list[f.next]!, to = all[f.next]!
  const way = Math.sign(now[0]) as 1 | -1
  const far = ((n.at[0] - f.at[0]) * Math.cos(f.yaw) - (n.at[2] - f.at[2]) * Math.sin(f.yaw)) * way
  if (far <= 0 || far >= f.high || to[0] * way < -0.05) return
  // So far over its top edge lies against the next one, however that one stands.
  const over = Math.max(0, to[0] * way), most = Math.min(DOWN, over + Math.asin((far * Math.cos(over)) / f.high))
  if (now[0] * way < most) return
  if (to[3] === 0) {
    to[3] = 1
    to[1] = way * PUSH
    say(s, 'fwap', 1, atIn(frameOf(n, to), [0, f.high * 0.6, 0]), 0.6, f.id)
  }
  now[0] = way * most
  now[1] = way * Math.min(Math.abs(now[1]), Math.abs(to[1]))
}
/** How fast one goes over that has been hit by the one before it, radians a second. */
const PUSH = 0.9
/** At `hurry` 1 a row of houses goes down at so many metres a second. */
export const ROW = 9.4

/** Its boards, seen from its front: all of it, or what a door leaves. */
export function boards(f: Flat): readonly (readonly [x: number, y: number, w: number, h: number])[] {
  if (!f.door) return [[0, f.high / 2, f.wide, f.high]]
  const [w, h] = f.door, side = (f.wide - w) / 2
  return [[-(w + side) / 2, f.high / 2, side, f.high], [(w + side) / 2, f.high / 2, side, f.high], [0, (f.high + h) / 2, w, f.high - h]]
}
function bodies(f: Flat, now: Now): Body[] {
  const [over, , , free] = now
  const lying = Math.abs(over) > DOWN - 0.05
  // What falls or gives way is nothing one could bump into.
  if (f.hangs || (!lying && (free || f.foot !== 'holds'))) return []
  const g = frameOf(f, now)
  return boards(f).map(([x, y, w, h]): Body => ({
    shape: 'box', f: { ...g, o: atIn(g, [0, y, -x]) }, half: [THICK / 2, h / 2, w / 2], floor: 'card',
  }))
}

// ---- how they look

const made = new Map<string, Sink>()
/** Each is cut out and written on once. */
function drawn(f: Flat, i: number): Sink {
  const name = `${f.text} ${f.wide} ${f.high} ${f.door} ${f.letters} ${f.shape ? f.id : ''} ${i % 3}`
  let part = made.get(name)
  if (part) return part
  made.set(name, (part = new Sink()))
  const g = turned([0, 0, 0], 0)
  const shape = f.shape ?? outlineOf(f, i)
  sheet(part, g, shape, THICK, board(i))
  if (f.hangs) cloudy(part, g, shape, f)
  const room = f.door ? f.high - f.door[1] - 1 : f.high * 0.8
  // He began too big, but not by much.
  const high = f.letters ?? Math.min(f.high * 0.42, room, (f.wide * 0.98) / (measure(f.text, 1).w))
  const y = f.high * (f.word ?? 0.52)
  pen(part, front(g, 0, f.door ? (f.high + f.door[1]) / 2 : y, THICK), f.text, { high, wide: f.wide * 0.86, lines: 1, crowd: true, seed: i + 3 })
  // What holds it, on its back: a strut on tape.
  if (!f.hangs) {
    const b = behind(g, 0, 0, THICK)
    for (const x of f.wide > 10 ? [-f.wide * 0.38, f.wide * 0.38] : [-f.wide * 0.3, f.wide * 0.3]) {
      if (f.door && Math.abs(x) < f.door[0] / 2 + 0.5) continue
      const tall = f.high * 0.62
      sheet(part, { o: atIn(g, [-THICK / 2 - 0.05, 0, x]), x: mul(g.z, -1), y: g.y, z: g.x }, [[0, 0], [Math.min(1.5, f.high * 0.2), 0], [0.12, tall], [0, tall]], 0.12)
      tape(part, b, x, tall * 0.86, 1.5, 0.42, 0.1)
      tape(part, b, x, tall * 0.4, 1.4, 0.42, -0.14)
    }
  }
  if (i % 3 === 1 && !f.door) tape(part, front(g, 0, 0, THICK), f.wide * 0.41, f.high * 0.93, 1.7, 0.5, 0.7, PAPER)
  return part
}
/** A cloud: a thick line round it, white put on in a hurry, and the string it hangs on. */
function cloudy(part: Sink, g: Frame, shape: Outline, f: Flat) {
  for (const [side, x] of [[front(g, 0, 0, THICK), 1], [behind(g, 0, 0, THICK), -1]] as const) {
    const w = f.wide
    for (let k = 0; k < 5; k++) {
      const y = f.high * (0.16 + k * 0.17), half = w * (0.42 - k * 0.075) * (k === 0 ? 0.9 : 1), slip = w * 0.02 * Math.sin(k * 5 + w)
      stroke(part, side, [[x * (slip - half + w * 0.03), y], [x * (slip + half * 0.86), y + f.high * 0.07]], f.high * 0.062, PAPER, 0.02)
    }
    stroke(part, side, [...shape, shape[0]!].map(([a, b]): readonly [number, number] => [x * a * 0.985, f.high * 0.02 + b * 0.965]), w * 0.011, PEN, 0.03)
  }
  const top = atIn(g, [0, f.high * 0.8, 0])
  string(part, top, [top[0], top[1] + 60, top[2]], 0.07, PEN)
}
function outlineOf(f: Flat, i: number): Outline {
  const { wide: w, high: h, door } = f
  if (!door) return hasty(rect(w, h), i + 1)
  const [a, b] = door
  return hasty([[-w / 2, 0], [-a / 2, 0], [-a / 2, b], [a / 2, b], [a / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], i + 1, 0.1)
}

/** All flats of a round are one actor. */
export const flatsActor = (list: readonly Flat[], middle: V3): Actor<Flats> => ({
  id: FLATS, at: middle, wakes: 400, seen: 400,
  begin: () => ({ now: list.map((): Now => [0, 0, 0, 0]), hurry: 1, near: [] }),
  step(me, s) {
    list.forEach((f, i) => stepOne(f, me.now[i]!, s, me.hurry))
    // From the far end: each rests on what the next one has just done.
    for (let i = list.length - 1; i >= 0; i--) lean(list, me.now, i, s)
    const [x, , z] = s.fall?.him.at ?? s.ride.at
    me.near = list.flatMap((f, i) => (!f.hangs && Math.hypot(f.at[0] - x, f.at[2] - z) < f.wide / 2 + f.high + 6 ? [i] : []))
  },
  body: (me) => me.near.flatMap((i) => bodies(list[i]!, me.now[i]!)),
  hit(me, i, hard, s) {
    // Body numbers count only those that have one: look for it again the same way.
    let k = 0
    for (const n of me.near) {
      const f = list[n]!, now = me.now[n]!
      k += bodies(f, now).length
      if (i >= k) continue
      const before = (s.ride.at[0] - f.at[0]) * Math.cos(f.yaw) - (s.ride.at[2] - f.at[2]) * Math.sin(f.yaw) > 0
      if (!now[3]) now[1] += (before ? -1 : 1) * Math.min(1.6, hard * 0.13)
      return
    }
  },
  draw(me, sink) { list.forEach((f, i) => stamp(sink, drawn(f, i), frameOf(f, me.now[i]!))) },
})
