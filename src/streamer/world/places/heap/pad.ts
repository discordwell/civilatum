import { box, hex, Sink, stamp, turned } from '../../../deadwatch/ending/mesh'
import { cone } from '../../../roll/props'
import { block } from '../../../roll/props/kit'
import { say } from '../../ride'
import { STUFF, type Actor, type Eye, type Site, type State, type V3 } from '../../types'
import { afar, ARROW, ASK, CASE, GLASS, picture, type Trash } from './screen'
import { bear } from './shape'

// The mouse pad before the screen, and he is the mouse. Whoever stops where the arrow lies on the arrow, and jumps, has clicked:
// the pad goes up with him, and the picture scrolls.

const MIDDLE: V3 = [0, 6.97, -78.9], HALF: V3 = [12, 0.25, 8.6]
/** A click takes it up so far, in so many ticks; it knows three of them, and faster while the hamster is awake. */
const STEP = 8.27, TICKS = 116, QUICK = 62, CLICKS = 3
/** Farther away than this one sees nothing of it but the window on the glass. */
const FAR = 95
/** The glass is as large as the pad and a little more: metres on it for a metre here. */
const SCALE = { u: 14 / 12, v: 10.5 / 8.6 }
/** Its button that says up: from the pad's middle, and half its side. */
export const UP = { x: -ARROW.u / SCALE.u, z: ARROW.up / SCALE.v, r: 1.5 }

export interface Pad {
  up: number
  from: number
  since: number
  /** The tick of the last click, and whether it was one that did something. */
  clicked: number
  /** Since when somebody has squeaked at the hamster (hamster.ts). */
  quick: number
  /** The hamster has stopped: until this tick the screen is dark. */
  dark: number
  now: number
  /** What the window asks; and the tick at which the cone on the case was deleted: 4 s later it is back. */
  trash: Trash
  cone: number
}
export const PAD = 'heap.pad'
export const padOf = (s: State): Pad | undefined => s.cast[PAD] as Pad | undefined

/** How high it is, and how fast it goes up. */
export function padAt(me: Pad, tick: number): { y: number; v: number } {
  const ticks = me.since - me.quick < 1200 ? QUICK : TICKS
  const u = Math.min(1, Math.max(0, (tick - me.since) / ticks))
  const d = me.up * STEP - me.from
  return { y: me.from + d * u * u * (3 - 2 * u), v: (d * 6 * u * (1 - u) * 60) / ticks }
}

/** Where the arrow is on the glass for him, or null: a little beside the pad it still goes with him. */
function shown([x, y, z]: V3): { u: number; v: number } | null {
  const [dx, dz] = [x - MIDDLE[0], z - MIDDLE[2]]
  if (Math.abs(dx) > HALF[0] + 3 || Math.abs(dz) > HALF[2] + 2 || y > CASE.y1 + 5) return null
  return { u: Math.max(-13, Math.min(12, -dx * SCALE.u)), v: Math.max(-8, Math.min(9.6, dz * SCALE.v)) }
}

const pad: Actor<Pad> = {
  // Its picture is what one sees of the mountain from the whole north.
  id: PAD, at: MIDDLE, wakes: 330, seen: 330,
  begin: () => ({ up: 0, from: 0, since: -1000, clicked: -1000, quick: -1e6, dark: 0, now: 0, trash: { does: 'open', since: 0, items: 3412 }, cone: -1e6 }),
  step(me, s) {
    me.now = s.tick
    const [x, , z] = s.ride.at
    const { y, v } = padAt(me, s.tick)
    const [dx, dz] = [x - MIDDLE[0], z - MIDDLE[2]]
    const here = Math.abs(dx) < HALF[0] && Math.abs(dz) < HALF[2]
    // A click is a jump that comes down; whoever has the bug that he cannot jump squeaks.
    const by = s.bugs.includes('jumpGone') ? 'squeak' : 'land'
    // Wherever the arrow goes with him it clicks with him: before the edge of the pad it hopped over "Empty Trash" and pressed nothing (a player, 2026-12-31).
    const arrow = shown(s.ride.at), down = arrow && s.moments.some((m) => m.kind === by && m.tick === s.tick)
    if (s.night && s.night > 0.6) me.dark = s.tick + 2
    if (down && s.tick - me.clicked > 10) {
      me.clicked = s.tick
      const on = Math.abs(dx - UP.x) < UP.r + 0.55 && Math.abs(dz - UP.z) < UP.r + 0.55
      say(s, 'click', on ? 3 : 1, s.ride.at, on ? 1 : 0.4)
      if (!clicks(me, s, arrow.u, arrow.v) && on && !v && me.up < CLICKS) Object.assign(me, { up: me.up + 1, from: y, since: s.tick })
    }
    goesOn(me, s)
    // Nobody on it, and nobody up there: down it comes.
    if (!here && me.up && !v && Math.hypot(x, z + 70) > 40) Object.assign(me, { up: 0, from: y, since: s.tick })
  },
  body(me) {
    const { y, v } = padAt(me, me.now)
    return [{ shape: 'box', f: turned([MIDDLE[0], MIDDLE[1] + y, MIDDLE[2]], 0), half: HALF, floor: 'cloth', v: [0, v, 0] }]
  },
  draw(me, sink: Sink, s: State, shot) {
    const { y } = padAt(me, me.now)
    if (Math.hypot(shot.at[0] - MIDDLE[0], shot.at[2] - MIDDLE[2]) > FAR) {
      if (shot.at[2] < CASE.z0 && shot.see(GLASS.o)) afar(sink, me.trash, Math.round(y / STEP) / CLICKS, s.tick < me.dark)
      return
    }
    const o: V3 = [MIDDLE[0], MIDDLE[1] + y, MIDDLE[2]]
    block(sink, turned(o, 0), HALF, hex(0x2c5fc9), 0.2, STUFF.gloss)
    const top = o[1] + HALF[1]
    box(sink, turned([o[0], top + 0.01, o[2]], 0), [HALF[0] - 0.7, 0.01, HALF[2] - 0.7], hex(0x3d79e6), STUFF.gloss)
    // The place that says up, sewn on.
    const press = Math.max(0, 1 - (s.tick - me.clicked) / 12) * 0.1
    const c = turned([o[0] + UP.x, top + 0.06 - press, o[2] + UP.z], 0)
    box(sink, c, [UP.r, 0.05, UP.r], hex(0xfff5d7), STUFF.paper)
    const h = c.o[1] + 0.06
    sink.room(3)
    for (const [a, b] of [[-0.85, -0.55], [0.85, -0.55], [0, 0.85]] as const) sink.corner(c.o[0] + a, h, c.o[2] + b, 0, 1, 0, hex(0x302035), 3)
    // A cable that lies about, from its near edge into the mountain.
    if (y > 0.4) for (const x of [-9, 9])
      box(sink, turned([x, (MIDDLE[1] + o[1]) / 2 - 0.2, o[2] + 5], 0),
        [0.35, (o[1] - MIDDLE[1]) / 2, 0.35], hex(0x9ab0c9), STUFF.metal)
    // Who is behind the monitor does not see what is on it.
    if (shot.at[2] < CASE.z0 + 4) picture(sink, s, y / (STEP * CLICKS), shown(s.ride.at), s.tick < me.dark, me.trash)
    falling(sink, me, s)
  },
}

/** What lies there on the glass: the buttons of the window. True if it was one of them. */
function clicks(me: Pad, s: State, u: number, v: number): boolean {
  const t = me.trash
  const at = (k: { u: number; v: number }, a: number, b: number): boolean => Math.abs(u - k.u) < a && Math.abs(v - k.v) < b
  const to = (does: Trash['does']): true => (Object.assign(t, { does, since: s.tick }), true)
  if (t.does === 'asks') return at(ASK.yes, 3.2, 1.8) ? to('empties') : at(ASK.no, 3.2, 1.8) ? to('open') : true
  if (t.does !== 'open') return true
  if (at(ASK.empty, 5.6, 1.4)) return to('asks')
  return v > 7.4 && at(ASK.shut, 1.6, 2) ? to('shut') : false
}
/** The bar fills, and one thing is gone: the cone on the monitor. Four seconds later it comes out of the sky again. */
function goesOn(me: Pad, s: State): void {
  const t = me.trash, age = s.tick - t.since
  if (t.does === 'shut' && age > 60) Object.assign(t, { does: 'open', since: s.tick })
  if (t.does === 'empties' && age === 80) {
    t.items--
    me.cone = s.tick
    say(s, 'pop', 2, CONE)
  }
  if (t.does === 'empties' && age > 170) Object.assign(t, { does: 'open', since: s.tick })
  if (s.tick - me.cone === BACK - 70) say(s, 'tonk', 2, HITS, 0.5)
  if (s.tick - me.cone === BACK) {
    t.items++
    say(s, 'plop', 1, CONE)
  }
}
const CONE: V3 = [-14.6, CASE.y1 + 0.3, -70.1], HITS = bear(196, 22.4, 47), BACK = 310
let part: Sink | null = null
function falling(sink: Sink, me: Pad, s: State): void {
  const age = s.tick - me.cone
  if (age >= 0 && age < BACK - 130) return
  if (!part) cone((part = new Sink()))
  // Out of the clouds, onto the rim, and from there to where it stood.
  const [a, b] = [age - (BACK - 130), age - (BACK - 70)]
  const arc = (p: V3, q: V3, u: number, high: number): V3 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u + high * u * (1 - u), p[2] + (q[2] - p[2]) * u]
  const o = age < 0 || age >= BACK ? CONE : b < 0 ? arc([-60, 150, 60], HITS, a / 60, 30) : arc(HITS, CONE, b / 70, 34)
  const wild = age < 0 || age >= BACK ? 0 : 1
  stamp(sink, part, turned(o, 0.4 + wild * age * 0.1, wild * age * 0.17), 1.7)
}

export function pads(site: Site): void {
  site.actor(pad)
  // He, the whole pad and the whole glass: that is the joke.
  site.lens({ id: PAD, at: [0, 24, -79.5], half: [15, 22, 11], blend: 1, eye(s, shape): Eye | null {
    const me = padOf(s)
    const [x, y] = s.ride.at
    if (!me || y < 6) return null
    const at = padAt(me, s.tick).y
    // In a narrow window the face lies over the arrow of the pad: then all of it goes up and to the left.
    if (shape < 1.2) return { at: [x * 0.2, 20 + at, -114], aim: [x * 0.1 - 2.5, 11.5 + at * 0.93, -74], up: [0, 1, 0], wide: 1.08 }
    return { at: [x * 0.35, 18.5 + at, -112.5], aim: [x * 0.2, 14.5 + at * 0.93, -72], up: [0, 1, 0], wide: 0.96 }
  } })
}
