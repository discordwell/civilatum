import { brought, justThere, liftsOf } from '../lift'
import { HALT } from '../eyes'
import { turnOf, waitsFor } from '../first/state'
import { clearAhead } from '../first/toys'
import { climbOf } from '../../places/heap/gate'
import { finaleOf } from '../finale/state'
import { onALine } from '../lines/rules'
import { storyOf } from '../story/story'
import { roofed } from '../../ride/narrow'
import type { State, V3, World } from '../../types'
import { hunt, stepChase } from './chase'
import { go, press } from './hand'
import { bows, clickAt, deleteAt, dragTo, dropAt, menuAt, scrolls, start } from './plays'
import { stepRamp } from './ramp'
import { isOn, onRing } from './ringroad'
import { AWAY, begins, beside, CURSOR, DOWN, flat, secs, type Cursor } from './state'
import { CARAVAN, OX, PIANO, TREE } from './things'

// When it comes, and what it thinks of. From his second hat on it comes by where he is, does one thing, looks at him, and goes. From his fifth on it is after him.

/** Ticks: in the first of a run it never comes; then every so often, and half as long again. */
const FIRST = 60 * 60, EVERY = 60 * 115
const HATS = { comes: 2, hunts: 5 }

/** The game that is played wants it about. */
export function awake(s: State): void {
  ;((s.cast[CURSOR] ??= begins()) as Cursor).on = true
}

/** Not now: it has something else to do for a while. */
export function waits(s: State): void {
  const me = s.cast[CURSOR] as Cursor | undefined
  if (me?.on && !me.chase) me.next = Math.max(me.next, s.tick + 60 * 20)
}

/** Nobody has him in his hands, he talks to nobody, and he is out in the open on his cheese. */
export function atEase(s: State, w: World): boolean {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || s.inside || r.air || r.wet > 0.05 || onALine(s)) return false
  // There is only one of it: as long as its window is up there it is there (isle/story). Both begin in the tick in which nobody wants him, and it can be the same one.
  if (storyOf(s)?.show) return false
  if (['heap', 'under', 'plate', 'runner'].includes(s.place ?? '') || climbOf(s) || justThere(w, s, HALT) || r.at[1] < 1 || r.at[1] > 60) return false
  return !Object.entries(w.spots).some(([name, p]) => name.endsWith('.machine') && flat(p.at, r.at) < 15)
}

const KINDS = ['click', 'delete', 'drop', 'menu', 'drag', 'scroll'] as const
type Kind = (typeof KINDS)[number]
const DROPS = [TREE, PIANO, OX, CARAVAN]

/** What it does comes from above, and whoever falls through a hole is looked at from above: so far from a roof it keeps. In the car wash one had only seen its roof (2026-12-30). */
const OPEN = 6
/** Where he will be in so many metres: along the ring road if he is on it, else straight on. Null where that is no place for it: water, a slope, a wall, under a roof. */
function ahead(s: State, w: World, far: number, aside = 0): { at: V3; yaw: number } | null {
  const on = isOn(s, 4.6)
  const p = on ? onRing(w, on, far, aside) : { at: beside(w, s.ride.at, s.ride.yaw, far, aside), yaw: s.ride.yaw }
  const g = w.solid.under(p.at[0], p.at[1] + 1, p.at[2])
  if (!g || g.y < 0.9 || g.n[1] < 0.93 || Math.abs(g.y - s.ride.at[1]) > 2.5 + far * 0.12 || roofed(w, p.at, OPEN)) return null
  return p
}
/** Level enough, so many metres to all sides, and nothing solid stands there. */
function level(w: World, { at, yaw }: { at: V3; yaw: number }, a: number, b: number, most: number): boolean {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]].every(([u, v]) => {
    const p = beside(w, at, yaw, a * u!, b * v!)
    return Math.abs(p[1] - at[1]) < most && p[1] > 0.6
  })
}
/** Begins it, if there is a place for it here. */
export function does(me: Cursor, s: State, w: World, kind: Kind): boolean {
  const n = me.did.length, v = s.ride.v
  if (v < 2.5) return false
  const at = ahead(s, w, v * 2.1 + 3), next = ahead(s, w, v * 2.9 + 4)
  if (!at || !next) return false
  if (kind === 'click') start(me, s, clickAt(at.at, n > 5 ? 2 : 1))
  else if (kind === 'delete') {
    if (!level(w, next, 5, 6, 1.6)) return false
    start(me, s, deleteAt(next.at, next.yaw, [4.4, 5.6]))
  } else if (kind === 'drop') {
    const under = ahead(s, w, v * 3.2 + 6)
    if (!under) return false
    start(me, s, dropAt(under.at, under.yaw + Math.PI, DROPS[me.did.filter((d) => d === 'drop').length % DROPS.length]))
  } else if (kind === 'menu') {
    if (!level(w, { ...next, at: beside(w, next.at, next.yaw, 4.5, 0) }, 5, 4, 0.8)) return false
    start(me, s, menuAt(next.at, next.yaw))
  } else if (kind === 'drag') {
    const to = ahead(s, w, v * 2.9 + 52)
    if (!to || !level(w, at, 6, 6, 1.4) || !level(w, to, 6, 6, 1.4)) return false
    start(me, s, dragTo(at.at, at.yaw, [6, 6], to.at, to.yaw - at.yaw, 9))
  } else {
    if (![12, 24, 36, 48].every((d) => ahead(s, w, d))) return false
    start(me, s, scrolls(s))
  }
  me.did = [...me.did, kind].slice(-24)
  return true
}
/** First each thing once, in this order; then whatever it has not done for longest but one or two. */
function choice(me: Cursor, s: State): Kind[] {
  const fresh = KINDS.filter((k) => !me.did.includes(k))
  if (fresh.length) return fresh
  const old = [...KINDS].sort((a, b) => me.did.lastIndexOf(a) - me.did.lastIndexOf(b)).slice(0, 4)
  const first = (s.tick >> 5) % 3
  return [...old.slice(first), ...old.slice(0, first)]
}

export function stepMind(me: Cursor, s: State, w: World): void {
  if (me.chase) {
    if (!stepChase(me, s, w)) me.next = s.tick + EVERY
    return
  }
  // It is his (isle/finale): it does nothing by itself any more, but for whoever has asked to be hunted again.
  const his = !!finaleOf(s)?.own
  if (!his && stepRamp(me, s, w)) return void (me.rest = s.tick)
  if (me.play) return void (me.rest = s.tick)
  if (me.here === 1) return lingers(me, s, w)
  // Somebody new sees it once before that, when his turn has come for it (isle/first).
  if (waitsFor(s, 'arrow')) {
    if (s.tick % 6 || !turnOf(s, 'arrow') || !clearAhead(s, 6)) return
    me.next = Math.min(me.next || s.tick, s.tick)
  } else if (s.found.length < HATS.comes || s.tick < FIRST || (his && !me.again)) return
  if (!me.next) me.next = s.tick + 60 * 8
  // Every few ticks is often enough to look whether this is the moment.
  if (s.tick < me.next || s.tick % 12 || me.boxes.length || me.things.length || me.menu || !atEase(s, w)) return
  if (me.won && s.tick % 60 === 0) askedAgain(me, s, w)
  if (s.found.length >= HATS.hunts && (!me.won || me.again) && !s.auto && me.did.length && isOn(s, 4.4) && s.ride.v > 4 && hunt(me, s)) return
  // It has been beaten: every other time it only pays its respects.
  if (me.won && me.did.at(-1) !== 'bow') {
    const p = ahead(s, w, 17 + s.ride.v, 5)
    if (!p) return
    start(me, s, bows(p.at, p.yaw))
    me.did = [...me.did, 'bow'].slice(-24)
    return
  }
  for (const kind of choice(me, s)) if (does(me, s, w, kind)) return
}
/** Six he has brought where they wanted to go: then it has heard of him again. */
function askedAgain(me: Cursor, s: State, w: World): void {
  const home = liftsOf(w).filter((l) => brought(s, l.lift.id)).length
  if (home >= SIX && me.home < SIX) me.again = true
  me.home = home
}
const SIX = 6
const LOOKS = 1, EACH = 0.42
/** Ticks of lying still after which a thing sleeps (ride/loose.ts). */
const RESTS = 16
/** Where something belongs that lies about near him, and not under him: the nearest. */
function fallen(s: State, w: World): V3 | null {
  let [best, far]: [V3 | null, number] = [null, 30]
  for (const l of s.loose) {
    const home = w.loose[l.i]!.at, d = flat(home, s.ride.at)
    if (l.held || l.quiet < RESTS || d < 6 || d >= far || flat(l.at, home) + Math.abs(l.at[1] - home[1]) < 0.2 || Math.abs(home[1] - s.ride.at[1]) > 6) continue
    ;[best, far] = [home, d]
  }
  return best
}
/** It stands about for a moment, where he sees it, and looks; and then it is gone. */
function lingers(me: Cursor, s: State, w: World): void {
  const t = secs(s, me.rest)
  if (s.tick === me.rest + 1 && !s.fall && !s.held) {
    const p = beside(w, s.ride.at, s.ride.yaw, 19 + s.ride.v, 7)
    go(me, s, [p[0], p[1] + 5.4, p[2]], 0, 0.28)
  }
  // What lies about it cannot leave alone: three things at most it sets where they belong, one after the other.
  const n = Math.floor((t - LOOKS) / EACH)
  if (n >= 0 && n < 3 && !me.move && s.tick - me.press > 14) {
    const l = fallen(s, w)
    if (l) {
      if (flat(me.at, l) > 0.5) go(me, s, [l[0], l[1] + 0.5, l[2]], DOWN, 0.18)
      else {
        s.loose = s.loose.filter((x) => !(x.quiet >= RESTS && flat(w.loose[x.i]!.at, l) < 0.1))
        press(me, s)
      }
      return
    }
  }
  if (t > (n < 3 && fallen(s, w) ? LOOKS + 3 * EACH : 1.9) && !me.move) {
    if (me.at[1] > 100) {
      me.here = 0
      me.at = AWAY
      me.next = s.tick + EVERY + ((s.tick * 7) % (EVERY / 2))
    } else go(me, s, [me.at[0], me.at[1] + 130, me.at[2]], 0, 0.6)
  }
}
