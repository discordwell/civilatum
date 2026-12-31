import { clamp } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { heightAt } from '../../solid'
import { MOST_CUTS, type State, type V3, type World } from '../../types'
import { carry, cutOf, drop, erase, mark, putBack, setDown } from '../cursor/boxes'
import { tipOf, type Deck } from '../cursor/deck'
import { click } from '../cursor/rings'
import { flat, type Cursor } from '../cursor/state'
import { atButton, DIP, hopsOff } from './flight'
import type { Finale } from './state'
import { points } from './turn'

// What he does with the pointer once it is his. A tap of Space clicks: the ground heaves, and whoever stands there answers. Held, it draws a box from there to where he goes; let
// go, and all that is in it goes with him. The next tap sets it down, wherever that is, in the sea too; or lets it fall into the folder out there, and it is gone for a while.

/** Ticks Space is down until it is more than a click; how fast a box grows by itself, metres a second, and how far; and half of its side at most. */
const DONE = 1e9, HOLDS = 15, GROWS = { fast: 9, to: 5 }, MOST = 10
/** What it carries hangs so high over the ground at least, so far under it, and so far before its tip. */
const HANGS = 3, UNDER = 4.5, FORE = 6
/** So many pieces stay where he has put them. Each needs a hole there as well. */
const STAYS = 3
/** Whoever stands so near the point where it has clicked has heard it. */
const HEARS = 9
/** The folder in the sea: where it stands, which way it opens, and how near is over it; seconds until what it has swallowed is back. */
export const FOLDER = { at: [-262, 0, 262] as V3, yaw: Math.PI / 4, near: 32, back: 60 }

export function hand(me: Finale, c: Cursor, s: State, w: World, d: Deck, at: V3): void {
  const { jump } = s.input, down = jump && !me.held, up = !jump && me.held, has = me.has
  me.held = jump
  points(me, s, atButton(me, d) ? 'button' : null)
  if (has?.is === 'carries') {
    carries(me, c, s, w, d)
    if (!down) return
    puts(me, c, s, w)
    // This press has done what it was for: else the next box began under it at once.
    me.hold = DONE
    return
  }
  if (down) me.hold = s.tick
  const long = s.tick - me.hold
  if (jump && long >= HOLDS && !me.on) {
    if (!me.has) {
      room(me, c, s)
      me.has = { id: `p${me.n++}`, from: at, yaw: me.fly.yaw, off: [0, 0, 0], is: 'draws' }
      say(s, 'tk', 1, at)
    }
    draws(me, c, s, w, at, long)
  }
  if (up) {
    if (me.has) lifts(me, s, at)
    else if (long >= 0 && long < 40) me.press = s.tick
  }
  if (s.tick === me.press + Math.round(DIP.down * 60)) clicks(me, c, s, w, at)
  if (me.twice !== undefined && s.tick >= me.twice) {
    me.twice = undefined
    me.clicks = 2
    say(s, 'tk', 2, at, 1)
    hopsOff(me, s)
  }
}

function clicks(me: Finale, c: Cursor, s: State, w: World, at: V3): void {
  if (me.on) {
    // One press is a double click: whoever had pressed once and saw nothing come of it flew away again, for a minute (2026-12-31).
    me.clicks++
    say(s, 'tk', 2, at, 1)
    me.twice ??= s.tick + 11
    return
  }
  click(c, s, at)
  for (const a of w.actors) {
    const him = s.cast[a.id]
    if (him === undefined || !a.heard || a.id === 'cursor' || a.id === 'scrollbar' || a.id === 'finale') continue
    const where = a.where ? [a.where(him, w)] : (a.body?.(him) ?? []).map((b) => b.f.o)
    if ((where.length ? where : [a.at]).some((p) => flat(p, at) < HEARS)) a.heard(him, s, w)
  }
}

/** So many boxes are free that one can be taken and set down. */
function room(me: Finale, c: Cursor, s: State): void {
  while (me.set.length && (me.set.length >= STAYS || (s.cuts?.length ?? 0) > MOST_CUTS - 2)) gone(c, s, me.set.shift()!)
}
/** Back to where it was, it and what was there for it. */
function gone(c: Cursor, s: State, id: string): void {
  drop(c, s, `${id}h`)
  putBack(c, s, id)
}

function draws(me: Finale, c: Cursor, s: State, w: World, at: V3, long: number): void {
  const { id, from, yaw } = me.has!, [k, n] = [Math.cos(yaw), Math.sin(yaw)], [x, z] = [at[0] - from[0], at[2] - from[2]]
  const least = Math.min(GROWS.to, ((long - HOLDS) / 60) * GROWS.fast + 0.2), half = (v: number): number => clamp(Math.abs(v) / 2 + least, least, MOST)
  const [a, b] = [x * k - z * n, x * n + z * k], [p, q] = [half(a), half(b)]
  // From where he pressed to where he is, and a little more to all sides.
  const [u, v] = [Math.sign(a) * (p - least), Math.sign(b) * (q - least)], o: V3 = [from[0] + u * k + v * n, 0, from[2] - u * n + v * k]
  const y = Math.max(0.4, heightAt(w.land, o[0], o[2]) || 0)
  if (!mark(c, s, w, id, { at: [o[0], y, o[2]], yaw, half: [p, q], high: 11 })) return void (me.has = null)
  if (s.tick % 6 === 0 && Math.max(p, q) < MOST - 0.01) say(s, 'tick', 1, at, 0.6)
}
function lifts(me: Finale, s: State, at: V3): void {
  const has = me.has!, cut = cutOf(s, has.id)
  if (!cut) return void (me.has = null)
  has.is = 'carries'
  say(s, 'lifts', 3, at)
}
/** The ground there; on the sea it swims. */
const floorOf = (w: World, p: V3): number => Math.max(0.9, heightAt(w.land, p[0], p[2]) || 0)

function carries(me: Finale, c: Cursor, s: State, w: World, d: Deck): void {
  const { id } = me.has!, cut = cutOf(s, id)
  if (!cut) return void (me.has = null)
  // Before its tip and lower than that, where he sees it and over it; and it goes after it a little later.
  const tip = tipOf({ ...d, pitch: 0, roll: 0 }), [x, z] = [Math.cos(d.yaw), -Math.sin(d.yaw)], far = FORE + Math.max(cut.half[0], cut.half[2])
  const to: V3 = [tip[0] + x * far, 0, tip[2] + z * far], was = cut.moved?.by ?? [0, 0, 0], y = Math.max(floorOf(w, to) + HANGS, d.at[1] - UNDER) - cut.floor
  const by: V3 = [was[0] + (to[0] - cut.at[0] - was[0]) * 0.2, was[1] + (y - was[1]) * 0.12, was[2] + (to[2] - cut.at[2] - was[2]) * 0.2]
  carry(c, s, w, id, by, 0)
}
function puts(me: Finale, c: Cursor, s: State, w: World): void {
  const { id } = me.has!, cut = cutOf(s, id)!, by = cut.moved?.by ?? [0, 0, 0]
  me.has = null
  if (flat([cut.at[0] + by[0], 0, cut.at[2] + by[2]], FOLDER.at) < FOLDER.near) {
    // In it goes.
    erase(c, s, w, id, FOLDER.back)
    me.fed = s.tick
    say(s, 'gulp', 3, FOLDER.at, 1)
    return say(s, 'shuts', 4, FOLDER.at, 1)
  }
  const o: V3 = [cut.at[0] + by[0], 0, cut.at[2] + by[2]], y = floorOf(w, o)
  carry(c, s, w, id, [by[0], y - cut.floor, by[2]], 0)
  // The ground there makes room for it.
  if (heightAt(w.land, o[0], o[2]) > 0.5 && mark(c, s, w, `${id}h`, { at: [o[0], y, o[2]], yaw: cut.yaw, half: [cut.half[0] - 0.03, cut.half[2] - 0.03] })) erase(c, s, w, `${id}h`, 1e6)
  setDown(c, s, w, id, 1e6)
  me.set.push(id)
}
/** He has fallen off, or it is over: it lets go of whatever it has. */
export function lets(me: Finale, c: Cursor, s: State, w: World): void {
  if (!me.has) return
  if (me.has.is === 'carries') puts(me, c, s, w)
  else drop(c, s, me.has.id)
  me.has = null
}
