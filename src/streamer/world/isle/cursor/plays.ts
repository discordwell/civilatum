import { clamp, lerp } from '../../../deadwatch/ending/mesh'
import { stepBody } from '../../ride/body'
import { towerHigh } from '../../ride/hats'
import { say } from '../../ride/moments'
import { carried } from '../../solid/cuts'
import type { State, V3, World } from '../../types'
import { sideOf } from './aloft'
import { ease } from './arrow'
import { aboard, boxOf, carry, cutOf, drop, erase, mark, putBack, setDown, HIGH } from './boxes'
import { go, press } from './hand'
import { openMenu } from './menu'
import { click } from './rings'
import { freeze } from './glass'
import { isOn } from './ringroad'
import { RUNS, scroll } from './scroll'
import { beside, CURSOR, DOWN, grounded, secs, type Cursor, type Play } from './state'
import { feels } from './feels'
import { gripOf, HANGS, letGo, nearest, take, TREE } from './things'

// What it does, from the first sign to the end. A play is a list of cues by the clock: `cue(1.5)` is the one tick, a second and a half after it began. Everybody sees what will
// be, a second and a half before it is. Whoever steers the arrow calls `start`; what it does then it does by itself.

export type PlayKind = 'click' | 'quick' | 'delete' | 'drag' | 'drop' | 'menu' | 'scroll' | 'bow' | 'seek' | 'fetch' | 'sulk'
interface Call { me: Cursor; p: Play; s: State; w: World; t: number; cue(sec: number): boolean }

/** From the sign to the blow, in seconds. */
export const NOTICE = { click: 1.5, box: 1.6, drop: 1.35, menu: 0.75 }
const DRAWS = 0.5

/** A click at `at`, `n` times. */
export const clickAt = (at: V3, n = 1): Omit<Play, 'since'> => ({ kind: 'click', at, yaw: 0, n })
/** A box round `at` is marked and cut out for `n` seconds. */
export const deleteAt = (at: V3, yaw: number, half: readonly [number, number], n = 12): Omit<Play, 'since'> => ({ kind: 'delete', at, yaw, n, spots: [[half[0], 0, half[1]]] })
/** A box round `at` is marked, lifted with all that is on it, and set down round `to`, for `n` seconds. */
export const dragTo = (at: V3, yaw: number, half: readonly [number, number], to: V3, turn: number, n = 12): Omit<Play, 'since'> => ({ kind: 'drag', at, yaw, n, m: turn, spots: [[half[0], 0, half[1]], to] })
/** It takes the nearest tree, or something else it has at hand, and lets it fall on `at`. */
export const dropAt = (at: V3, yaw: number, kind = TREE): Omit<Play, 'since'> => ({ kind: 'drop', at, yaw, n: kind })

/** Its other side clicks at `at`: a menu falls down there, for whoever comes along `yaw`. */
export const menuAt = (at: V3, yaw: number): Omit<Play, 'since'> => ({ kind: 'menu', at, yaw, n: 0 })
/** It pulls the page away under him, the way he goes: on the ring road round that. */
export function scrolls(s: State): Omit<Play, 'since'> {
  const on = isOn(s)
  return { kind: 'scroll', at: s.ride.at, yaw: s.ride.yaw, n: on?.s ?? 0, m: on?.way }
}

/** In passing: the box is there in a moment, and goes `due` seconds later by itself. */
export const quickAt = (at: V3, yaw: number, half: readonly [number, number], due = 1.6, n = 9): Omit<Play, 'since'> => ({ kind: 'quick', at, yaw, n, m: due, spots: [[half[0], 0, half[1]]] })

/** It comes, bows to him twice, and that is all: he has got away from it. */
export const bows = (at: V3, yaw: number): Omit<Play, 'since'> => ({ kind: 'bow', at, yaw, n: 0 })

/** Where is he? It looks up the road, it looks down the road; there he is. */
export const seeks = (at: V3): Omit<Play, 'since'> => ({ kind: 'seek', at, yaw: 0, n: 0 })
/** He is marked, he alone, and lifted, and set down there, his nose along `yaw`: as somebody sets a cup back that was left standing. */
export const fetches = (at: V3, yaw: number): Omit<Play, 'since'> => ({ kind: 'fetch', at, yaw, n: 0 })
/** Then not. It shrugs, and is an hourglass, and wants to be left alone (glass.ts). */
export const sulks = (at: V3): Omit<Play, 'since'> => ({ kind: 'sulk', at, yaw: 0, n: 0 })

export function start(me: Cursor, s: State, p: Omit<Play, 'since'>): void {
  // From the next tick on.
  me.play = { ...p, since: s.tick + 1, id: p.id ?? `b${me.n++}` }
}
/** False when it is over. */
export function stepPlay(me: Cursor, s: State, w: World): boolean {
  const p = me.play
  if (!p) return false
  const t = secs(s, p.since)
  const on = PLAYS[p.kind as PlayKind]({ me, p, s, w, t, cue: (sec) => s.tick === p.since + Math.round(sec * 60) })
  if (!on) me.play = null
  return on
}
const up = ([x, y, z]: V3, by: number): V3 => [x, y + by, z]
/** Done: out of the way of whoever comes along, ahead of him and beside the road, where he sees it and it hides nothing. */
function clear(me: Cursor, s: State, w: World): void {
  const { at, yaw, v } = s.ride
  go(me, s, up(beside(w, at, yaw, 21 + Math.max(0, v), 8), 5.4), 0, 0.3)
}
/** A corner of the box: -1 or 1 along and across. */
function corner(p: Play, along: number, across: number): V3 {
  const [a, , b] = p.spots![0]!, [c, n] = [Math.cos(p.yaw), Math.sin(p.yaw)], [u, v] = [a * along, b * across]
  return [p.at[0] + u * c + v * n, p.at[1], p.at[2] - u * n + v * c]
}

/** Blue it grows, from the far left corner to the near right one, and then one has so long. */
function marks({ me, p, s, w, t, cue }: Call): void {
  const from = corner(p, 1, -1), to = corner(p, -1, 1)
  if (cue(0)) go(me, s, up(grounded(w, from), 0.35), DOWN)
  if (cue(0.35)) press(me, s, true)
  if (t < 0.35 || t > 0.35 + DRAWS + 0.02) return
  const u = ease((t - 0.35) / DRAWS)
  const at: V3 = [lerp(from[0], to[0], u), 0, lerp(from[2], to[2], u)]
  const [half] = p.spots!, k = Math.max(0.05, u)
  me.move = null
  me.at = up(grounded(w, [at[0], p.at[1], at[2]]), 0.35)
  // Its middle is half way between where it began and where the point is now.
  const mid: V3 = [(from[0] + at[0]) / 2, p.at[1], (from[2] + at[2]) / 2]
  if (!mark(me, s, w, p.id!, { at: mid, yaw: p.yaw, half: [half![0] * k, half![2] * k] })) return void (me.play = null)
  if (s.tick % 5 === 0 && u < 1) say(s, 'tick', 1, me.at, 0.5 + u * 0.5)
  if (u >= 1) {
    const b = boxOf(me, p.id!)!
    if (b.is === 'grows') {
      Object.assign(b, { is: 'marked', tick: s.tick })
      me.holds = false
      say(s, 'marked', 2, p.at)
    }
  }
}
const MARKED = 0.35 + DRAWS

const PLAYS: Record<PlayKind, (c: Call) => boolean> = {
  click({ me, p, s, cue, t }) {
    if (cue(0)) go(me, s, up(p.at, 2.6), DOWN)
    if (cue(0.75)) go(me, s, up(p.at, 5.2), DOWN, NOTICE.click - 0.82)
    for (let i = 0; i < p.n; i++) {
      const at = NOTICE.click + i * 0.62
      if (cue(at - 0.06)) go(me, s, up(p.at, 0.25), DOWN, 0.06)
      if (cue(at)) click(me, s, p.at)
      if (i < p.n - 1 && cue(at + 0.16)) go(me, s, up(p.at, 5), DOWN, 0.36)
    }
    // It does not stay in his way, nor before the eye.
    if (cue(NOTICE.click + (p.n - 1) * 0.62 + 0.35)) go(me, s, up(p.at, 8), DOWN, 0.35)
    return t < NOTICE.click + (p.n - 1) * 0.62 + 0.9
  },
  quick({ me, p, s, w, t, cue }) {
    const from = corner(p, 1, -1), to = corner(p, -1, 1), [half] = p.spots!
    if (cue(0)) go(me, s, up(grounded(w, from), 0.35), DOWN, 0.13)
    if (cue(0.14)) press(me, s, true)
    if (t < 0.14) return true
    const u = clamp((t - 0.14) / 0.24)
    me.move = null
    me.at = up(grounded(w, [lerp(from[0], to[0], u), p.at[1], lerp(from[2], to[2], u)]), 0.35)
    const mid: V3 = [(from[0] * (2 - u) + to[0] * u) / 2, p.at[1], (from[2] * (2 - u) + to[2] * u) / 2], k = Math.max(0.05, u)
    if (!mark(me, s, w, p.id!, { at: mid, yaw: p.yaw, half: [half![0] * k, half![2] * k] })) return false
    if (u < 1) return true
    Object.assign(boxOf(me, p.id!)!, { is: 'marked', tick: s.tick, due: { tick: s.tick + Math.round(p.m! * 60), seconds: p.n } })
    me.holds = false
    say(s, 'marked', 2, p.at)
    return false
  },
  delete(c) {
    const { me, p, s, w, t, cue } = c, cut = MARKED + NOTICE.box
    marks(c)
    // It has let go; it goes up; it says so.
    const tap = grounded(w, corner(p, 0.92, 1))
    if (cue(MARKED + 0.4)) go(me, s, up(tap, 2.6), DOWN, 0.3)
    if (cue(cut - 0.4)) go(me, s, up(tap, 4.6), DOWN, 0.32)
    if (cue(cut - 0.08)) go(me, s, up(tap, 0.35), DOWN, 0.07)
    if (cue(cut)) {
      press(me, s)
      erase(me, s, w, p.id!, p.n)
    }
    if (cue(cut + 0.5)) clear(me, s, w)
    return t < cut + 1
  },
  drag(c) {
    const { me, p, s, w, t, cue } = c, [half, to] = p.spots!, id = p.id!
    marks(c)
    if (cue(MARKED + 0.4)) go(me, s, up(grounded(w, corner(p, 1, 1)), 0.5), DOWN, 0.3)
    const from = MARKED + NOTICE.box, [lifts, goes, sets] = [0.9, 1.9, 0.75]
    if (cue(from)) press(me, s, true)
    if (t < from) return true
    const k = t - from, over = 11
    if (k > lifts + goes + sets + 0.05) {
      if (cue(from + lifts + goes + sets + 0.1)) {
        me.holds = false
        setDown(me, s, w, id, p.n)
        const hole = boxOf(me, `${id}h`)
        // The hole under it lasts as long as it does, and goes with it (boxes.ts).
        if (hole) hole.till = s.tick + 1e6
        clear(me, s, w)
      }
      return k < lifts + goes + sets + 0.8
    }
    const [a, b, d] = [ease(k / lifts), ease((k - lifts) / goes), ease((k - lifts - goes) / sets)]
    const rise = to![1] - p.at[1]
    const by: V3 = [(to![0] - p.at[0]) * b, over * a + (rise - over) * d, (to![2] - p.at[2]) * b]
    carry(me, s, w, id, by, p.m! * b)
    if (cue(from + 0.02)) {
      say(s, 'lifts', 3, p.at)
      if (aboard(s, id)) p.seen = sideOf(w, p)
    }
    // Left, right, and at whoever has got him into this.
    if (p.seen && cue(from + 0.35)) feels(me, s, 'where', 1.7)
    // From here on one looks where he goes again.
    if (cue(from + lifts + goes + 0.3)) delete p.seen
    // Where it will be put is marked as soon as it is in the air, and makes room for it when it comes.
    const cut = cutOf(s, id), there = `${id}h`
    if (cut && !boxOf(me, there)) mark(me, s, w, there, { at: [to![0], to![1], to![2]], yaw: p.yaw + p.m!, half: [half![0] - 0.03, half![2] - 0.03] })
    if (cut && k > lifts + goes && boxOf(me, there)?.is === 'grows') erase(me, s, w, there, 1e4)
    if (cut) me.at = up(carried(cut, up(corner(p, 1, 1), 0)), 0.5)
    return true
  },
  drop({ me, p, s, w, t, cue }) {
    const ground = p.at
    const quick = p.kind === 'drop' && p.id!.startsWith('q')
    if (cue(0)) {
      const from = p.n === TREE ? nearest(w, s, ground) : null
      p.spots = [from ? from.at : [ground[0], ground[1] + 40, ground[2]]]
      p.m = from ? 1 : 0
      if (from) go(me, s, up(from.at, 4.4 * from.size), 0)
      else me.here = 1
    }
    const [grabs, there] = [p.m ? 0.55 : 0.02, p.m ? 1.25 : 0.5]
    if (cue(p.m ? 0.4 : 0.01)) press(me, s, true)
    if (cue(grabs)) {
      const from = p.n === TREE ? nearest(w, s, p.spots![0]!, 3, 0) : null
      const d = take(me, s, w, p.n, from)
      if (!d) return false
      if (!p.m) me.at = [p.at[0], p.at[1] + 60, p.at[2]]
      go(me, s, up(ground, HANGS + gripOf(d)), 0, there - grabs - 0.05, p.m ? 3 : 0)
    }
    const d = me.things.find((x) => x.is === 'held')
    if (d) d.at = up(me.at, -gripOf(d))
    if (d && p.m === 0) d.yaw = p.yaw
    if (cue(there + NOTICE.drop) && d) {
      me.holds = false
      letGo(s, w, d)
    }
    if (cue(there + NOTICE.drop + 0.9)) clear(me, s, w)
    return t < there + NOTICE.drop + (quick ? 0.2 : 1.3)
  },
  menu({ me, p, s, w, t, cue }) {
    if (cue(0)) go(me, s, up(p.at, 3.4), DOWN)
    if (cue(0.35)) p.m = 1 // it turns its other side out
    if (cue(NOTICE.menu - 0.07)) go(me, s, up(p.at, 0.4), DOWN, 0.06)
    if (cue(NOTICE.menu)) {
      press(me, s)
      openMenu(me, s, w, p.at, p.yaw)
    }
    if (cue(NOTICE.menu + 0.3)) go(me, s, up(beside(w, p.at, p.yaw, 4, 8), 6), 0, 0.3)
    return t < NOTICE.menu + 3
  },
  bow({ me, p, s, t, cue }) {
    if (cue(0)) go(me, s, up(p.at, 5.2), 0, 0.3)
    for (const k of [0.8, 1.6]) {
      if (cue(k)) go(me, s, up(p.at, 2.6), 0.95, 0.24)
      if (cue(k + 0.4)) go(me, s, up(p.at, 5.2), 0, 0.22)
    }
    return t < 2.3
  },
  scroll({ me, p, s, w, t, cue }) {
    const r = s.ride
    if (cue(0)) {
      // From where it was; out of the sky it comes in from the edge of the picture (draw.ts).
      if (me.here) p.spots = [me.at]
      me.here = 1
      me.over = 0
      scroll(me, s)
      say(s, 'menu', 2, r.at)
    }
    // Somebody gets off, and it lets go.
    if (t > 0 && t < RUNS && !me.scroll) {
      me.holds = false
      clear(me, s, w)
      return false
    }
    if (cue(0.35)) press(me, s, true)
    if (cue(RUNS + 0.12)) clear(me, s, w)
    if (t > RUNS + 0.1) {
      me.holds = false
      return t < RUNS + 0.7
    }
    // What it holds is at the edge of the picture: there it is, for whoever hears it.
    me.move = null
    me.at = [r.at[0] + Math.cos(r.yaw) * 6 + Math.sin(r.yaw) * 10, r.at[1] + 5, r.at[2] - Math.sin(r.yaw) * 6 + Math.cos(r.yaw) * 10]
    return true
  },
  seek({ me, p, s, w, t, cue }) {
    const { at, yaw, v } = s.ride
    if (cue(0)) go(me, s, up(p.at, 5.6), 0, 0.26)
    if (cue(0.42)) go(me, s, me.at, 0.75, 0.14)
    if (cue(0.86)) go(me, s, me.at, -0.7, 0.18)
    if (cue(1.3)) {
      go(me, s, up(me.at, 1.2), 0, 0.1)
      me.shy = s.tick
      say(s, 'startled', 2, me.at)
    }
    if (cue(1.75)) go(me, s, up(beside(w, at, yaw, 9 + Math.max(0, v), 4.2), 5), 0.45, 0.2)
    // Well?
    if (cue(2.05) || cue(2.25)) press(me, s)
    return t < 2.5
  },
  fetch({ me, p, s, t, cue }) {
    const r = s.ride, [takes, lifts, long, sets] = [0.25, 0.3, 0.5, 0.45]
    // At its side, as one drags something: so all of it is in the picture, and he too.
    const holds = (): V3 => [r.at[0] + Math.sin(r.yaw) * 1.5, r.at[1] + 2.6, r.at[2] + Math.cos(r.yaw) * 1.5]
    if (cue(0)) go(me, s, holds(), 0, takes)
    if (t < takes) return true
    if (!p.spots) {
      if (r.kind !== 'wheel' || s.fall || s.held || s.rail) return false
      p.spots = [r.at, [r.lean, 0, 0]]
      p.m = r.yaw
      s.held = CURSOR
      press(me, s, true)
      say(s, 'marked', 2, r.at)
    }
    // In its hands his keys do nothing: with W down he had gone on pushing, and leant out of his box with all that is on his head (2026-12-30).
    s.input = { ...s.input, drive: 0, lean: 0, jump: false }
    const from = p.spots![0]!, goes = clamp(Math.hypot(p.at[0] - from[0], p.at[2] - from[2]) / 42, 0.8, 1.6), high = Math.max(from[1], p.at[1]) + 9
    const k = t - takes - lifts, [a, b, d] = [ease(k / long), ease((k - long) / goes), ease((k - long - goes) / sets)]
    if (cue(takes + lifts)) {
      say(s, 'lifts', 2, r.at)
      feels(me, s, 'where', 1.6)
    }
    r.at = [lerp(from[0], p.at[0], b), lerp(lerp(from[1], high, a), p.at[1], d), lerp(from[2], p.at[2], b)]
    // As it marks him it sets him straight, he and all that is on his head.
    const is = ease((t - takes) / lifts)
    Object.assign(r, { v: 0, side: 0, vy: 0, air: 0, yaw: p.m! + (p.yaw - p.m!) * b, lean: lerp(p.spots![1]?.[0] ?? 0, Math.sin(s.tick / 9) * 0.08 * (1 - d), is), leanV: 0, crouch: 0, wait: null, trouble: 0, danger: 0 })
    if (r.kind === 'wheel') stepBody(r, NONE, 1, 0)
    for (const at of [...s.sway, ...s.swayV]) for (const i of [0, 1] as const) at[i] *= 0.9
    me.move = null
    me.at = holds()
    if (k < long + goes + sets) return true
    // And off with him: a push, so that he does not stand about there.
    s.held = null
    me.holds = false
    Object.assign(r, { v: 3.2, help: 60 })
    s.safe = { at: p.at, yaw: p.yaw }
    say(s, 'tk', 1, r.at)
    return false
  },
  sulk({ me, p, s, w, t, cue }) {
    if (cue(0)) go(me, s, up(p.at, 5.4), 0, 0.26)
    if (cue(0.45)) go(me, s, me.at, 0.5, 0.2)
    if (cue(0.85)) go(me, s, me.at, -0.45, 0.24)
    if (cue(1.25)) go(me, s, up(p.at, 3.2), 0, 0.3)
    if (cue(1.4)) say(s, 'givesUp', 3, me.at)
    if (t < 1.7) return true
    freeze(me, s, w, true)
    return false
  },
}

const NONE = { drive: 0, lean: 0, jump: false, squeak: false }
/** From his feet to over his hats, when he alone is marked. */
export const aloneHigh = (s: State): number => 4.2 + towerHigh(s)

/** Whatever it is about, it stops; nothing is left in its hand. */
export function stop(me: Cursor, s: State): void {
  const p = me.play
  me.play = null
  me.holds = false
  if (!p) return
  if (p.kind === 'fetch' && s.held === CURSOR) s.held = null
  const b = p.id ? boxOf(me, p.id) : undefined
  if (b && (b.is === 'grows' || b.is === 'marked')) drop(me, s, b.id)
  else if (b?.is === 'carried') {
    drop(me, s, `${b.id}h`)
    putBack(me, s, b.id)
  }
  for (const d of me.things) if (d.is === 'held') Object.assign(d, { is: 'falls', tick: s.tick, v: 0, y: d.at[1] - 1 })
}
export { clamp, HIGH }
