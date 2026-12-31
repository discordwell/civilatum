import { clamp, mix3 } from '../../../deadwatch/ending/mesh'
import { climbOf } from '../../places/heap/gate'
import { standsNear } from '../../ride/crowns'
import { say } from '../../ride/moments'
import type { Input, Sounds, State, V3, World } from '../../types'
import { wrap } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import { HALT } from '../eyes'
import { justThere } from '../lift'
import { drop as unmark, mark, putBack } from './boxes'
import { feels } from './feels'
import { go, press } from './hand'
import { clickAt, dragTo, dropAt, fetches, quickAt, scrolls, seeks, start, stop, sulks } from './plays'
import { busyAt, firmAt, gap, isOn, onRing, shutAt } from './ringroad'
import { beside, DOWN, flat, grounded, secs, type Chase, type Cursor } from './state'
import { CAR, PIANO, TREE } from './things'
import { inCrown, sideOf, SWINGS } from './view'

// It is after him. Half way round the ring road, a little more than a minute, act after act, faster and faster, with places where one breathes; each act waits until he rides. Nobody is
// caught who rides well, and nobody is stuck who does not: who goes through comes out of the sky a little further on, and it goes on there. At the end stands a folder.

interface Call { me: Cursor; c: Chase; s: State; w: World; t: number; free: boolean; cue(sec: number): boolean }
/** True when it is over. */
type Act = (c: Call) => boolean

const click = (n: number, ahead: number): Act => ({ me, c, s, w, cue }) => {
  if (cue(0)) start(me, s, clickAt(onRing(w, c, ahead, 0).at, n))
  return !me.play && !cue(0)
}
/** Half the road, now this side, now the other. */
const slalom = (n: number, apart: number, every: number): Act => ({ me, c, s, w, t }) => {
  if (c.k < n && t >= c.k * every && !me.play) {
    // Where they lie does not depend on how fast he is.
    const ahead = 25 + c.k * apart - (c.got - c.from), side = c.k % 2 ? 3.55 : -3.55
    c.k++
    if (ahead > 12 && firmAt(w, c, ahead - 4, ahead + 4)) start(me, s, { ...quickAt(onRing(w, c, ahead, side).at, onRing(w, c, ahead, 0).yaw, [3.4, 3.1], 1.5, 7) })
  }
  return c.k >= n && !me.play && c.got - c.from > 25 + (n - 1) * apart
}
/** All of the road: jump it, or round it over the grass. */
const across: Act = ({ me, c, s, w, t, cue }) => {
  if (cue(0)) {
    c.k = 27
    while (c.k < 60 && !firmAt(w, c, c.k - 4, c.k + 4)) c.k += 3
    const p = onRing(w, c, c.k, 0)
    start(me, s, quickAt(p.at, p.yaw, [2.6, 6.2], 1.6, 7))
  }
  return t > 0.6 && c.got - c.from > c.k + 4
}
/** It waits, and looks at him: he can breathe. */
const breath = (long: number): Act => ({ me, c, s, w, t, cue }) => {
  if (cue(0) || (s.tick - c.tick) % 50 === 0) {
    const p = onRing(w, c, 24, 7.5)
    go(me, s, [p.at[0], p.at[1] + 4.6, p.at[2]], 0, 0.22)
  }
  return t > long
}
const RAIN = [[TREE, -2.4], [PIANO, 2.6], [CAR, -2.2], [TREE, 2.2]] as const
const rain = (n: number): Act => ({ me, c, s, w }) => {
  if (!me.play && c.k < n) {
    // Not on the bridge: two of them leave no way past.
    let far = 28
    while (far < 80 && !firmAt(w, c, far - 4, far + 4)) far += 3
    const [kind, side] = RAIN[c.k % RAIN.length]!, p = onRing(w, c, far, side)
    start(me, s, { ...dropAt(p.at, p.yaw + (kind === PIANO ? Math.PI : kind === CAR ? 1.1 : 0), kind), id: `q${me.n++}` })
    c.k++
  }
  return c.k >= n && !me.play
}
/** A box falls on him, and takes him along, over the road that it has taken away before him. */
const lift: Act = ({ me, c, s, w, cue }) => {
  if (cue(0)) {
    const near = clamp(s.ride.v, 3, 9) * 2.4 + 1
    let far = near + 47
    while (far < 110 && (!firmAt(w, c, far - 7, far + 9) || shutAt(c, far - 7, far + 9) || busyAt(c, far - 7, far + 12))) far += 3
    const p = onRing(w, c, near, 0), q = onRing(w, c, far, 0)
    start(me, s, dragTo(p.at, p.yaw, [6.5, 6], q.at, q.yaw - p.yaw, 6))
  }
  return !me.play && !cue(0)
}
/** Not into the ox who sleeps on the road, nor into the one who stands there with his arms out. */
const pull: Act = ({ me, c, s, cue }) => {
  if (cue(0)) {
    if (busyAt(c, 4, 75)) return true
    start(me, s, scrolls(s))
    return false
  }
  // It lets go in time; what comes next begins when its hands are free.
  if (busyAt(c, 0, 22)) me.scroll = null
  return !me.play
}

/** Metres of road it takes in one bite, how many it can have open, and how far behind him it stays if he only rides. */
const BITE = 6.4, OPEN = 5, BEHIND = 6.2
/** From where he is, as he rides for the folder: how far ahead it strikes, and how far to his right. */
const STABS = [[5.5, 7.4], [10, -6.6]] as const
/** The road goes, right behind him: tk, tk, tk. */
function eats(me: Cursor, c: Chase, s: State, w: World, free: boolean): void {
  if (!free) {
    // Where he comes down again it is behind him again.
    c.front = Math.min(c.front, c.got - BEHIND - 6)
    return
  }
  // It is as fast as he is, and never slower than a mouse that trots.
  const want = Math.max(5.6, Math.min(9.5, s.ride.v)) + clamp((c.got - c.front - BEHIND) * 0.5, -1.4, 5)
  c.front = Math.min(c.front + want / 60, c.got + 0.5)
  const n = Math.floor(c.front / BITE)
  if (n <= c.k) return
  c.k = n
  const at = n * BITE - c.got
  // It strikes where one sees it: from before him that is where the road goes, right behind him; from behind him it strikes at him, now to his right and now to his left, and misses.
  const [far, side] = !c.folder ? [at + 1, n % 2 ? 3.6 : -3.6] : n % 2 ? STABS[0] : STABS[1]
  // Never past the folder: it does not know yet what that is for.
  const p = onRing(w, c, at, 0), id = `e${n}`, tap = [...grounded(w, onRing(w, c, c.folder ? Math.min(far, c.folder.got - c.got - 4) : far, side).at)] as [number, number, number]
  // Where nothing can be taken away, on a bridge or beside somebody who sleeps there, it strikes all the same: it had stayed away for nine seconds (2026-12-30).
  const takes = !shutAt(c, at - 8, at + 8) && firmAt(w, c, at - 4, at + 4) && mark(me, s, w, id, { at: p.at, yaw: p.yaw, half: [BITE / 2 + 0.24, 6.6] })
  if (!takes && !c.folder) return
  const wet = waterAt(w, tap[0], tap[2])
  if (!takes && wet !== null && wet > tap[1]) {
    tap[1] = wet
    say(s, 'splash', 2, tap)
  }
  go(me, s, [tap[0], tap[1] + 0.3, tap[2]], DOWN, 0.1, 2.2)
  me.press = s.tick + 6
  say(s, takes ? 'bites' : 'misses', 2, takes ? p.at : tap, clamp((n % 8) / 8))
  if (!takes) return
  Object.assign(me.boxes.find((b) => b.id === id)!, { is: 'marked', tick: s.tick, due: { tick: s.tick + 26, seconds: 30 } })
  // The first of them are mended behind it.
  const open = me.boxes.filter((b) => b.id.startsWith('e') && b.is === 'gone')
  if (open.length > OPEN) putBack(me, s, open[0]!.id)
}
const eaten: Act = ({ me, c, s, w, t, free, cue }) => {
  if (cue(0)) {
    c.front = c.got - BEHIND - 5
    c.k = Math.floor(c.front / BITE)
  }
  eats(me, c, s, w, free)
  const on = c.got - c.from
  // Not into somebody he cannot see from there: then it has to be enough, and in time for him to go round. And sooner, if there is room for the folder now and will not be for a while.
  return on > 68 || (on > 30 && busyAt(c, 2, 32)) || (on > 34 && s.tick % 6 === 0 && fits(w, c, FOLDER) && ![6, 12, 18].some((more) => fits(w, c, FOLDER + more))) || t > 17
}
/** The folder: so far ahead, and the road still goes behind him. */
const FOLDER = 29
/** There is room for it so far ahead; and behind it he has to have room to look at it. */
const fits = (w: World, c: Chase, far: number): boolean => !busyAt(c, far - 8, far + 14) && !shutAt(c, far - 10, far + 10) && firmAt(w, c, far - 6, far + 26)
/** Seconds from the tick in which its flap falls: that is down; it runs into it; it pulls, once, twice, and with all it has; it gives up; the folder opens; and that was it. */
export const FOLDS = { flap: 0.22, hits: 0.46, pulls: [1.45, 1.95, 2.45], droops: 3, opens: 3.45, done: 5.4 } as const
/** Half the way through it, and from how far before it on he is in it; and so often it comes up again before him who has ridden past it. */
const DOOR = { half: 4.4, deep: 2.2 }, AGAINS = 2
/** So far behind the folder he is when it strikes: its point stops a hand behind his back. Then he stands, all but, and looks at it. */
const NEARLY = 7.4, GAPES = 1.1, WAITS = 90
const folder: Act = ({ me, c, s, w, free, cue }) => {
  if (cue(0)) {
    let far = FOLDER
    while (far < 110 && !fits(w, c, far)) far += 4
    const p = onRing(w, c, far, 0)
    c.folder = { at: p.at, yaw: p.yaw, got: c.got + far, in: 0, shut: 0, open: 0, from: besideIt(w, s, p) }
    say(s, 'unfolds', 3, p.at)
  }
  const f = c.folder!
  // One out of a run that was saved before there was such a place.
  f.from ??= [ONIT[0], 3, ONIT[1]]
  if (!f.shut) {
    if (c.front < f.got - 9) eats(me, c, s, w, free)
    if (!f.in && c.got > f.got - DOOR.deep) {
      if (Math.abs(isOn(s, 30)?.side ?? 0) < DOOR.half) {
        f.in = s.tick
        // One sees it through the door, right behind him.
        const p = onRing(w, c, f.got - c.got - 9, -10.5 * Math.sign(f.from[2]))
        go(me, s, [p.at[0], p.at[1] + 5.6, p.at[2]], 0.3, 0.2)
      } else if (c.missed < AGAINS && c.got > f.got + 3) {
        // Past it he went: there it is again, further on.
        say(s, 'plop', 1, f.at)
        c.missed++
        c.tick = s.tick + 1
        return false
      }
    }
    const out = c.got - f.got
    if (out < 2.4 || (out + Math.max(0, s.ride.v) * FOLDS.hits < NEARLY && s.tick - f.in < WAITS)) return false
    // In he is; the flap falls; and it comes on at full speed.
    f.shut = s.tick
    for (const b of [...me.boxes]) if (b.is === 'marked' || b.is === 'grows') unmark(me, s, b.id)
    say(s, 'shuts', 3, f.at)
    return false
  }
  const k = secs(s, f.shut), at = (sec: number): boolean => s.tick === f.shut + Math.round(sec * 60)
  if (at(FOLDS.hits)) {
    me.shy = s.tick
    // How far it can come: never as far as him.
    f.near = Math.max(1.5, c.got - f.got - 1.5)
    say(s, 'splat', 5, f.at, 1)
  }
  // He turns round to it, and nearly stands; and when it has given up he looks at whoever looks.
  if (f.in && k >= FOLDS.hits && k < FOLDS.opens && s.ride.kind === 'wheel' && !s.fall && !s.held) {
    s.ride.v = Math.min(s.ride.v, GAPES + 7 * Math.max(0, 1 - (k - FOLDS.hits) / 0.4))
    s.ride.help = Math.max(s.ride.help, 2)
    feels(me, s, k < FOLDS.droops ? 'gape' : 'look', 0.1, pointOf(f))
  }
  for (const [i, sec] of FOLDS.pulls.entries()) if (at(sec)) say(s, 'tugs', 2, f.at, (i + 1) / FOLDS.pulls.length)
  if (at(FOLDS.droops)) say(s, 'givesUp', 2, f.at)
  if (at(FOLDS.opens - 0.9)) for (const b of [...me.boxes]) if (b.is === 'gone' && !b.thing) putBack(me, s, b.id)
  if (at(FOLDS.opens)) {
    f.open = s.tick
    say(s, 'opens', 2, f.at)
    say(s, 'escaped', 5, s.ride.at, 1)
    feels(me, s, 'cheer', 1.3)
    me.won++
    me.again = false
    // Out it slips, just as it lay there, and up over the road.
    me.at = pointOf(f)
    me.over = f.from[2] < 0 ? 1.3 : -2.09
    go(me, s, [(f.at[0] + me.at[0]) / 2, f.at[1] + 8.6, (f.at[2] + me.at[2]) / 2], 0, 0.45)
  }
  // Back behind him it goes the short way round.
  if (at(FOLDS.done - SWINGS)) c.side = f.from[2] < 0 ? -1 : 1
  return k > FOLDS.done
}
/** Where its point is while it is stuck. */
function pointOf({ at, yaw, near = 5 }: NonNullable<Chase['folder']>): V3 {
  const far = Math.min(5, near)
  return [at[0] + Math.cos(yaw) * far, at[1] + 2.3, at[2] - Math.sin(yaw) * far]
}
/** From where one sees it best: beside the road, he before the folder and what comes through its flap between the two. Ahead of it, up, and to its right, in metres. */
function besideIt(w: World, s: State, { at, yaw }: { at: V3; yaw: number }): V3 {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)], put = (ahead: number, up: number, right: number): V3 => [at[0] + c * ahead + n * right, at[1] + up, at[2] - n * ahead + c * right]
  // Whatever stands beside the road, and whoever: none of it before what one is to see.
  const things = standsNear(w, s, at, 26).map((t) => ({ ...t, r: Math.min(t.r, 4) })), folk = w.actors.map((a) => a.at).filter((p) => flat(p, at) < 26)
  const clear = (p: V3, eye: V3): boolean => !w.solid.ray(p, eye, false, true) && [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].every((u) => {
    const q = mix3(p, eye, u)
    return !things.some((t) => inCrown(t, q, u === 1 ? 1.2 : 0.2)) && !folk.some((o) => flat(o, q) < 1.6)
  })
  const [ahead, right] = SEEN.find(([ahead, right]) => {
    const eye = put(ahead, 3, right), ground = w.solid.under(eye[0], eye[1] + 6, eye[2])?.y ?? -Infinity
    return ground < eye[1] - 1.2 && [put(-1, 1.6, 0), put(-1, 5.5, 0), put(3, 3, 0), put(7, 1.5, 0), put(9, 4.5, 0)].every((p) => clear(p, eye))
  }) ?? ONIT
  return [ahead, 3, right]
}
/** His left first: there he is to the left of the picture, and to the right of it may be a streamer's face. And where everything is full, from the road itself. */
const SEEN = ([[8, 11.8], [9.6, 10.2], [8, 9.2], [11.5, 7.6]] as const).flatMap(([ahead, right]) => [[ahead, -right], [ahead, right]] as const).sort((a, b) => Number(Math.abs(b[1]) > 8) - Number(Math.abs(a[1]) > 8) || a[1] - b[1])
const ONIT = [12.5, -4.4] as const

/** It falls over him from behind: first its shadow. */
const OVER = 1.5
const over: Act = ({ me, c, s, w, t, cue }) => {
  if (cue(0)) {
    me.here = 1
    say(s, 'hunts', 4, s.ride.at)
  }
  // It gets dark round him.
  if (cue(OVER * 0.45)) feels(me, s, 'lookUp', 1.1)
  const u = clamp(t / OVER), p = onRing(w, c, -16 + 42 * u * u, 1.2)
  me.move = null
  me.at = [p.at[0], p.at[1] + 11 - 8 * u * u * u, p.at[2]]
  me.over = DOWN * clamp((u - 0.55) / 0.3)
  if (cue(OVER)) go(me, s, [p.at[0], p.at[1] + 0.3, p.at[2]], DOWN, 0.08)
  if (cue(OVER + 0.1)) press(me, s)
  return t > OVER + 0.55
}

export const ACTS: readonly (readonly [name: string, act: Act])[] = [
  ['over', over], ['click', click(1, 19)], ['twice', click(2, 20)], ['slalom', slalom(4, 15, 0.9)], ['breath', breath(1.1)], ['rain', rain(3)], ['across', across], ['lift', lift],
  ['slalom', slalom(3, 14, 0.75)], ['across', across], ['pull', pull], ['eaten', eaten], ['folder', folder],
]
/** The second round of holes: whoever has had a hard time of it gets on without them. */
const AGAIN = new Set([8, 9]), LATE = 48
export const actOf = (c: Chase): string => ACTS[c.i]?.[0] ?? ''

export function hunt(me: Cursor, s: State): boolean {
  const on = isOn(s)
  // Where there is no room for what comes first it waits.
  if (!on || shutAt(on, -4, 60) || busyAt(on, 0, 45)) return false
  stop(me, s)
  me.chase = { since: s.tick, s: on.s, way: on.way, got: 0, i: 0, tick: s.tick + 1, from: 0, k: 0, off: 0, caught: 0, fell: 0, went: s.tick, reached: 0, sought: 0, fetched: 0, missed: 0, front: 0, turned: 0, round: 0, side: 1, folder: null }
  return true
}
/** False when it is over. */
export function stepChase(me: Cursor, s: State, w: World): boolean {
  const c = me.chase!
  // At a machine and on the way up he is somewhere else.
  if (s.inside || climbOf(s)) return ends(me, s, null)
  const on = isOn(s, 26)
  if (on) {
    // On he has come, and never back.
    const by = gap(c.s, on.s) * c.way
    if (by > 0 && by < 60) {
      c.got += by
      c.s = on.s
    }
  }
  // Nor while somebody gets off.
  const free = !s.fall && !s.held && !!on && !justThere(w, s, HALT)
  if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) c.fell++
  // From before him only as long as he rides along the road: else nobody would know where he goes.
  // Once it is there it bears with more, or it would go to and fro with him.
  const along = free && actOf(c) === 'eaten' && s.tick >= c.tick && Math.abs(on!.side) < (c.turned ? 6.2 : 4.4) && on!.way === c.way && Math.cos(onRing(w, c, 0, 0).yaw - s.ride.yaw) > (c.turned ? 0.3 : 0.6)
  c.turned = along ? c.turned || s.tick : 0
  if (c.turned) feels(me, s, 'flee', 0.2)
  // The eye goes round him, and back again; while he lies there it waits, and looks him in the face. In the sky it has other things to see.
  if (s.held) c.round = 0
  else if (!s.fall) {
    if ((along && !c.round) || (!along && c.round === 1)) c.side = sideOf(s, w, !along)
    c.round = clamp(c.round + (along ? 1 : -1) / (60 * SWINGS))
  }
  // He has left the road, or stands and will not. It looks for him; it sets him back on it as one sets a cup back on its shelf, once; and then it has had enough of him.
  // Nor does he get on who only splashes about in the river under the road. Behind the folder he may stand and look at it.
  if (c.got > c.reached + 3 || c.folder?.in) Object.assign(c, { went: s.tick, reached: c.got })
  const stuck = s.tick - c.went > STUCK
  const lost = !c.folder?.in && (stuck || !on || Math.abs(on.side) > GRASS || (free && Math.abs(s.ride.v) < 1))
  c.off = lost ? c.off + 1 : Math.max(0, Math.min(c.off, MISSES) - 4)
  if (c.off > MISSES && !me.play && !s.fall && !s.held) {
    if (c.sought === c.fetched) {
      c.sought++
      start(me, s, seeks(shown(s, w, 23 + Math.max(0, s.ride.v) * 1.3)))
    } else if (!c.fetched && setsBack(me, c, s, w, stuck)) Object.assign(c, { fetched: 1, went: s.tick })
    else if (c.off > ENOUGH) return ends(me, s, w)
  }
  // Until he is there again it does nothing else.
  if (me.play?.kind === 'seek' || me.play?.kind === 'fetch' || (c.off > MISSES && !s.fall && !s.held)) {
    c.tick++
    return true
  }
  const act = ACTS[c.i]
  if (!act) return ends(me, s, null)
  // Nothing new begins while he lies there; what has begun goes on.
  if (s.tick <= c.tick && !free) {
    c.tick = s.tick + 20
    return true
  }
  if (s.tick < c.tick) return true
  // Where nothing can be taken away it waits, and watches him.
  if (s.tick === c.tick && c.i > 2 && c.i < ACTS.length - 1 && (shutAt(c, 2, 62) || (act[0] === 'eaten' && busyAt(c, 0, 62)) || (act[0] === 'lift' && !firmAt(w, c, 4, 32)))) {
    if (s.tick % 40 < 8) breath(1)({ me, c: { ...c }, s, w, t: 0, free, cue: () => true })
    c.tick = s.tick + 8
    return true
  }
  if (s.tick === c.tick) Object.assign(c, { from: c.got, k: act[0] === 'eaten' || act[0] === 'folder' ? c.k : 0 })
  const since = c.tick
  const over = act[1]({ me, c, s, w, t: secs(s, since), free, cue: (sec) => s.tick === since + Math.round(sec * 60) })
  if (over) {
    c.i++
    while (AGAIN.has(c.i) && secs(s, c.since) > LATE) c.i++
    // Less and less time between them.
    c.tick = s.tick + Math.max(1, act[0] === 'eaten' ? 1 : Math.round(26 - c.i * 2))
  }
  return true
}
/** So far off the middle of the road he is not on it any more; after so many ticks it misses him, and after so many it has had enough. */
const GRASS = 13, MISSES = 100, ENOUGH = 60 * 7
/** Ticks without his getting any further. */
const STUCK = 60 * 9
/** Where he sees it best, about so far ahead: on ground that is about as high as he is. */
function shown(s: State, w: World, far: number): V3 {
  const { at, yaw } = s.ride
  const all = ([[1, 5], [0.7, 5], [1, -6], [0.6, -5], [0.6, 8]] as const).map(([k, side]) => beside(w, at, yaw, far * k, side))
  return all.find((p) => Math.abs(p[1] - at[1]) < 2.2) ?? all.sort((a, b) => Math.abs(a[1] - at[1]) - Math.abs(b[1] - at[1]))[0]!
}
/** Back with him onto the road, his nose the way it goes. False where that makes no sense: he stands on the road already. */
function setsBack(me: Cursor, c: Chase, s: State, w: World, stuck: boolean): boolean {
  if ((isOn(s, 8) && !stuck) || s.ride.kind !== 'wheel' || s.rail) return false
  // Before the folder, and not on it, nor on somebody, nor where there is no road just now.
  let far = c.folder ? clamp(c.folder.got - c.got - 14, 0, 12) : 12
  while (far < 60 && (busyAt(c, far - 5, far + 14) || !firmAt(w, c, far - 2, far + 8) || s.cuts?.some((k) => k.gone && flat(k.at, onRing(w, c, far, 0).at) < 9))) far += 4
  const to = onRing(w, c, far, 0)
  start(me, s, fetches(to.at, s.ride.yaw + wrap(to.yaw - s.ride.yaw)))
  return true
}
/** `w`: it is he who was not to be had, and it takes that badly. */
function ends(me: Cursor, s: State, w: World | null): boolean {
  stop(me, s)
  if (w) start(me, s, sulks(shown(s, w, 15 + Math.max(0, s.ride.v))))
  for (const b of [...me.boxes]) if (b.is === 'marked' || b.is === 'grows') unmark(me, s, b.id)
    else if (b.is === 'gone') b.till = Math.min(b.till, s.tick + 60)
  me.chase = null
  me.rest = s.tick
  return false
}

/** Whether one sees him from before. */
export const facing = (c: Chase | null | undefined): boolean => !!c && c.round > 0.5
/** Seen from before him, right on the screen is left to him: the keys go by the screen, but for one that was down as the picture turned. */
const keys = new WeakMap<State, { front: boolean; was: number; old: number; since: number }>()
/** How long such a key still means what it did, and how far from the middle of the road the keys take him there: he has other things to think of. */
const HOLDS = 0.7, ROAD = 2.4
export function chaseKeys(me: Cursor | undefined, s: State, i: Input): Input {
  const front = facing(me?.chase), now = Math.sign(i.lean ?? 0)
  let k = keys.get(s)
  if (!k) keys.set(s, (k = { front, was: now, old: 0, since: s.tick }))
  if (k.front !== front) Object.assign(k, { front, old: k.was, since: s.tick })
  k.was = now
  if (now !== k.old || secs(s, k.since) > HOLDS) k.old = 0
  if (!front && !k.old) return i
  const lean = (front === !k.old ? -1 : 1) * (i.lean ?? 0), on = isOn(s, 26)
  return front && on && on.way === me!.chase!.way && on.side * lean > 0 && Math.abs(on.side) > ROAD ? { ...i, lean: 0 } : { ...i, lean: lean * (front ? 0.8 : 1) }
}
/** Another band plays, and it is in a hurry; and at the edge of nothing none does. */
export function chaseHears(me: Cursor | undefined, s: State): Sounds | null {
  if (me?.chase) return { band: 'surf', rush: clamp(me.chase.i / ACTS.length) }
  return me && s.tick - me.brink < 80 ? { hush: true } : null
}
