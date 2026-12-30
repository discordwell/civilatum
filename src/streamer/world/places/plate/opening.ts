import { add, clamp, mix3, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { wakes } from '../../isle/first'
import type { Eye, Input, Shot, State, World } from '../../types'
import { board, page, sheet, word } from './card'
import { framed } from './framed'
import { TOP } from './ground'
import { bring, lettersOf, place, slot, TITLE, type Stand, type Title } from './letters'
import { NORTH, TITLE as AT } from './plan'
import { ROW } from './title'

// How Big Cheese begins: nothing lies over the picture. The title stands in his way, as tall as a house, BIG drops on top of it and
// nearly goes, and he looks up at it. Any key, and he goes. A game on the island keeps an Opening and calls these.

export interface Opening {
  /** The tick of the first key, 0 while the title is still being looked at. */
  woke: number
  /** He has gone forwards; he has steered. */
  went: boolean
  steered: boolean
  /** The tick at which he came through the folder. */
  out: number
  /** The beta's sheet of cardboard, which leans on the last letter: how far it has fallen, and how fast. */
  beta: number | null
  betaV: number
}
const DROPS = 26
/** So fast he is with the first key, in m/s. */
const SETS_OFF = 6
/** Ticks from one look round to the next. */
const ROUND = 250
/** Seconds: the glide behind him; who waits so long sees BIG go by itself; the look round at the folder. */
const GLIDE = 1.35, IDLE = 12, WIDE = 2.4, KEYS = 14

const stand: Stand = { at: [AT.x, TOP, AT.z], look: NORTH + Math.PI }

export function begin(s: State, w: World, beta = false): Opening {
  const row = ROW.map((_, k) => k)
  s.cast[TITLE] = { row, fly: [], hit: 0, again: 0, self: false, big: DROPS, way: [0, 0, -1] } satisfies Title
  // BIG is still up there.
  for (const [k, i] of lettersOf(w).entries()) if (ROW[k].up) {
    const { at, q } = slot(stand, k)
    place(s, i, add(at, [0, 1, 0], 30), q, true)
  }
  return { woke: 0, went: false, steered: false, out: 0, beta: beta ? 0 : null, betaV: 0 }
}

const wake = (o: Opening, s: State): void => {
  if (o.woke) return
  o.woke = Math.max(1, s.tick)
  s.act = { kind: 'look', tick: s.tick }
  // Off he goes, whichever key it was.
  if (s.ride.kind === 'wheel') s.ride.v = Math.max(s.ride.v, SETS_OFF)
  wakes(s)
}
/** A key goes down, whichever: Shift and its like are none. */
export function key(o: Opening, name: string, s: State): void {
  if (!/^(?:Alt|AltGraph|Control|Meta|Shift|CapsLock|Tab|Escape|Dead|Unidentified|F\d+)$/.test(name)) wake(o, s)
}

export function step(o: Opening, s: State, input: Input): void {
  if (input.drive || input.lean || input.jump || input.squeak) wake(o, s)
  if ((input.drive ?? 0) > 0) o.went = true
  if (input.lean) o.steered = true
  // As long as nobody touches him he looks round at whoever is there, every few seconds: well?
  if (!o.woke && !s.act && s.tick % ROUND === ROUND - 190) s.act = { kind: 'look', tick: s.tick }
  if (s.act?.kind === 'look' && s.tick - s.act.tick > (o.woke ? 45 : 140)) s.act = null
  const t = s.cast[TITLE] as Title | undefined
  if (!o.woke && t && !t.big && !t.fly.length && !t.self && s.tick % (60 * IDLE * 2) === 60 * IDLE) {
    // Nobody comes. BIG leans forward to see where they are.
    bring(s, t, stand, [AT.x + 6, TOP, AT.z], [0, 0, 1], 6, (k) => !!ROW[k].up)
    t.self = true
  }
  // The eye is eight metres behind him: it has to be through the folder too.
  if (!o.out && o.woke && s.ride.at[2] < 165 && s.ride.at[2] > 120 && Math.abs(s.ride.at[0]) < 14) o.out = s.tick
  if (o.beta !== null && t?.hit && !t.self) {
    o.betaV += (0.3 + Math.sin(o.beta) * 5) / 60
    o.beta = Math.min(1.25, o.beta + o.betaV / 60)
  }
}

/** Low behind him: he is large in the left third with his back to us and his cheek to the title, a worn brick lies near the lens, over BIG stands the mountain. */
const FIRST = { at: [3.4, TOP + 1.6, 268.4] as V3, wide: 0.86 }
const first = (tick: number, shape: number): Eye => {
  const t = tick / 60
  const at: V3 = [FIRST.at[0] + 0.25 * Math.sin(t * 0.32), FIRST.at[1] + 0.12 * Math.sin(t * 0.47), FIRST.at[2]]
  return framed({ at, aim: [at[0] + 0.8, at[1] + 1.05, at[2] - 22.4], up: [0, 1, 0], wide: FIRST.wide }, shape)
}
const ease = (u: number): number => u * u * (3 - 2 * u)

export function eye(o: Opening, s: State, own: Eye, shape: number): Eye | null {
  if (!o.woke) return first(s.tick, shape)
  const u = (s.tick - o.woke) / 60 / GLIDE
  if (u < 1) {
    const a = first(o.woke, shape)
    const k = ease(u)
    // The points one looks at are equally far off, so that it turns evenly.
    const far = (e: Eye): V3 => {
      const d = [0, 1, 2].map((i) => e.aim[i]! - e.at[i]!)
      const l = Math.hypot(...d)
      return [0, 1, 2].map((i) => e.at[i]! + (d[i]! / l) * 24) as unknown as V3
    }
    return { at: mix3(a.at, own.at, k), aim: mix3(far(a), far(own), k), up: own.up, wide: a.wide + (own.wide - a.wide) * k }
  }
  // Through the folder, and there it all lies.
  const t = o.out ? (s.tick - o.out) / 60 : -1
  if (t < 0 || t > WIDE + 1.2) return null
  const k = ease(clamp(t / 0.7)) * (1 - ease(clamp((t - WIDE) / 1.2)))
  return { at: add(own.at, [0, 1, 0], 3 * k), aim: add(own.aim, [0, 1, 0], 1 * k), up: own.up, wide: own.wide + (1.05 - own.wide) * k }
}

let part: Sink | null = null
/** What the beta leans on its title. */
export function draw(o: Opening, sink: Sink): void {
  if (o.beta === null) return
  if (!part) {
    part = new Sink()
    const f = turned([0, 0, 0], 0)
    board(part, f, sheet(6.2, 3, 7))
    word(part, page(f, [0.13, 1.45, 0]), 'BETA', 2, undefined, 5.6)
  }
  const last = slot(stand, 5).at
  stamp(sink, part, turned([last[0] + 1.4, TOP, last[2] + 1.55 + o.beta * 0.4], stand.look + 0.14, 0, 0.27 + o.beta))
}

/** Which keys to show now, for whoever does nothing. */
export const asks = (o: Opening, s: State): 'any' | 'W' | 'AD' | null =>
  !o.woke ? (s.tick > 105 ? 'any' : null) : !o.went ? 'W' : !o.steered && s.tick - o.woke > KEYS * 60 && s.tick - o.woke < (KEYS + 9) * 60 && !s.fall ? 'AD' : null
export const shown = (shot: Shot, s: State): { x: number; y: number } | null => {
  const p = shot.see([s.ride.at[0], s.ride.at[1] - 0.2, s.ride.at[2]])
  return p && { x: p.x, y: Math.min(p.y, shot.h * 0.9) }
}
