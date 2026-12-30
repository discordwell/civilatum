import { clamp } from '../../../deadwatch/ending/mesh'
import { climbOf } from '../../places/heap/gate'
import { say } from '../../ride/moments'
import type { Input, Sounds, State, World } from '../../types'
import { HALT } from '../eyes'
import { justThere } from '../lift'
import { drop as unmark, mark, putBack } from './boxes'
import { feels } from './feels'
import { go, press } from './hand'
import { clickAt, dragTo, dropAt, quickAt, scrolls, start, stop } from './plays'
import { busyAt, gap, isOn, onRing, shutAt } from './ringroad'
import { DOWN, secs, type Chase, type Cursor } from './state'
import { CAR, PIANO, TREE } from './things'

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
    if (ahead > 12) start(me, s, { ...quickAt(onRing(w, c, ahead, side).at, onRing(w, c, ahead, 0).yaw, [3.4, 3.1], 1.5, 7) })
  }
  return c.k >= n && !me.play && c.got - c.from > 25 + (n - 1) * apart
}
/** All of the road: jump it, or round it over the grass. */
const across: Act = ({ me, c, s, w, t, cue }) => {
  if (cue(0)) {
    const p = onRing(w, c, 27, 0)
    start(me, s, quickAt(p.at, p.yaw, [2.6, 6.2], 1.6, 7))
  }
  return t > 0.6 && c.got - c.from > 31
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
    const [kind, side] = RAIN[c.k % RAIN.length]!, p = onRing(w, c, 28, side)
    start(me, s, { ...dropAt(p.at, p.yaw + (kind === PIANO ? Math.PI : kind === CAR ? 1.1 : 0), kind), id: `q${me.n++}` })
    c.k++
  }
  return c.k >= n && !me.play
}
/** A box falls on him, and takes him along, over the road that it has taken away before him. */
const lift: Act = ({ me, c, s, w, cue }) => {
  if (cue(0)) {
    const v = clamp(s.ride.v, 3, 9), p = onRing(w, c, v * 2.4 + 1, 0), q = onRing(w, c, v * 2.4 + 48, 0)
    start(me, s, dragTo(p.at, p.yaw, [6.5, 6], q.at, q.yaw - p.yaw, 6))
  }
  return !me.play && !cue(0)
}
/** Not into the ox who sleeps on the road, nor into the one who stands there with his arms out. */
const pull: Act = ({ me, c, s, w, cue }) => {
  if (busyAt(c, 4, 75)) return true
  if (cue(0)) {
    const p = onRing(w, c, 18, 3)
    start(me, s, scrolls(p.at, p.yaw))
  }
  return !me.play && !cue(0)
}

/** Metres of road it takes in one bite, how many it can have open, and how far behind him it stays if he only rides. */
const BITE = 6.4, OPEN = 5, BEHIND = 6.2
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
  if (shutAt(c, at - 8, at + 8)) return
  // It strikes beside him and in the picture, wherever one sees him from.
  const [ahead, right, left] = actOf(c) === 'folder' ? [BITE / 2 + 1.5, 7.6, -5.8] : [1, 3.6, -3.6]
  const p = onRing(w, c, at, 0), id = `e${n}`, tap = onRing(w, c, at + ahead, n % 2 ? right : left)
  if (!mark(me, s, w, id, { at: p.at, yaw: p.yaw, half: [BITE / 2 + 0.24, 6.6] })) return
  Object.assign(me.boxes.find((b) => b.id === id)!, { is: 'marked', tick: s.tick, due: { tick: s.tick + 26, seconds: 30 } })
  go(me, s, [tap.at[0], tap.at[1] + 0.3, tap.at[2]], DOWN, 0.1, 2.2)
  me.press = s.tick + 6
  say(s, 'bites', 2, p.at, clamp((n % 8) / 8))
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
  // Not into somebody he cannot see from there: then it has to be enough.
  return c.got - c.from > 68 || (c.got - c.from > 30 && busyAt(c, 2, 18)) || t > 17
}
/** Its point comes through the flap after so long. The folder: so far ahead, and the road still goes behind him. */
const HITS = 0.62
const FOLDER = 29, FLAP = 0.3, OPENS = 2.9, DONE = 4
const folder: Act = ({ me, c, s, w, free, cue }) => {
  if (cue(0)) {
    let far = FOLDER
    while (far < 70 && (busyAt(c, far - 8, far + 14) || shutAt(c, far - 10, far + 10))) far += 4
    const p = onRing(w, c, far, 0)
    c.folder = { at: p.at, yaw: p.yaw, got: c.got + far, shut: 0, open: 0 }
    say(s, 'unfolds', 3, p.at)
  }
  const f = c.folder!
  if (!f.shut) {
    if (c.front < f.got - 9) eats(me, c, s, w, free)
    if (c.got < f.got + 3.2) return false
    // In he is; the flap falls; and it comes on at full speed.
    f.shut = s.tick
    for (const b of [...me.boxes]) if (b.is === 'marked' || b.is === 'grows') unmark(me, s, b.id)
    const [cs, n] = [Math.cos(f.yaw), Math.sin(f.yaw)]
    me.move = null
    me.at = [f.at[0] - cs * 30, f.at[1] + 6, f.at[2] + n * 30]
    say(s, 'shuts', 3, f.at)
    return false
  }
  const k = secs(s, f.shut), at = (sec: number): boolean => s.tick === f.shut + Math.round(sec * 60)
  if (at(HITS)) {
    me.shy = s.tick
    say(s, 'splat', 5, f.at, 1)
  }
  if (at(OPENS - 0.9)) for (const b of [...me.boxes]) if (b.is === 'gone' && !b.thing) putBack(me, s, b.id)
  if (at(OPENS)) {
    f.open = s.tick
    say(s, 'opens', 2, f.at)
    say(s, 'escaped', 5, s.ride.at, 1)
    feels(me, s, 'cheer', 1.3)
    me.won++
    me.again = false
  }
  if (at(OPENS + 0.1)) {
    me.at = [f.at[0], f.at[1] + 3, f.at[2]]
    go(me, s, [f.at[0], f.at[1] + 7, f.at[2]], 0, 0.4)
  }
  return k > DONE
}
export const FOLDS = { flap: FLAP, opens: OPENS, hits: HITS, done: DONE }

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
  me.chase = { since: s.tick, s: on.s, way: on.way, got: 0, i: 0, tick: s.tick + 1, from: 0, k: 0, off: 0, caught: 0, fell: 0, front: 0, turned: 0, folder: null }
  return true
}
/** False when it is over. */
export function stepChase(me: Cursor, s: State, w: World): boolean {
  const c = me.chase!
  // At a machine and on the way up he is somewhere else.
  if (s.inside || climbOf(s)) return ends(me, s)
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
  const along = free && actOf(c) === 'eaten' && s.tick >= c.tick && Math.abs(on!.side) < 4.8 && on!.way === c.way && Math.cos(onRing(w, c, 0, 0).yaw - s.ride.yaw) > 0.5
  c.turned = along ? c.turned || s.tick : 0
  if (c.turned) feels(me, s, 'flee', 0.2)
  // He has left the road, or stands and will not: then it has lost him.
  c.off = !on || (free && Math.abs(s.ride.v) < 1) ? c.off + 1 : Math.max(0, c.off - 4)
  if (c.off > 60 * 9 && !me.play) return ends(me, s)
  const act = ACTS[c.i]
  if (!act) return ends(me, s)
  // Nothing new begins while he lies there; what has begun goes on.
  if (s.tick <= c.tick && !free) {
    c.tick = s.tick + 20
    return true
  }
  if (s.tick < c.tick) return true
  // Where nothing can be taken away it waits, and watches him.
  if (s.tick === c.tick && c.i > 2 && c.i < ACTS.length - 1 && (shutAt(c, 2, 62) || (act[0] === 'eaten' && busyAt(c, 0, 40)))) {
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
function ends(me: Cursor, s: State): boolean {
  stop(me, s)
  for (const b of [...me.boxes]) if (b.is === 'marked' || b.is === 'grows') unmark(me, s, b.id)
    else if (b.is === 'gone') b.till = Math.min(b.till, s.tick + 60)
  me.chase = null
  me.rest = s.tick
  return false
}

/** Seen from before him, right on the screen is left to him: the keys go by the screen, but for one that was down when the picture turned. */
const held = new WeakMap<State, number>()
/** How long such a key still means what it did, and how far from the middle of the road the keys take him there: he has other things to think of. */
const HOLDS = 0.7, ROAD = 2.4
export function chaseKeys(me: Cursor | undefined, s: State, i: Input): Input {
  const c = me?.chase
  if (!c?.turned) {
    held.set(s, Math.sign(i.lean ?? 0))
    return i
  }
  const was = held.get(s) ?? 0, now = Math.sign(i.lean ?? 0)
  const old = was !== 0 && was === now && secs(s, c.turned) < HOLDS
  if (!old) held.set(s, 0)
  const lean = (old ? 1 : -1) * (i.lean ?? 0), on = isOn(s, 26)
  return { ...i, lean: on && on.way === c.way && on.side * lean > 0 && Math.abs(on.side) > ROAD ? 0 : lean * 0.8 }
}
/** Another band plays, and it is in a hurry; and at the edge of nothing none does. */
export function chaseHears(me: Cursor | undefined, s: State): Sounds | null {
  if (me?.chase) return { band: 'surf', rush: clamp(me.chase.i / ACTS.length) }
  return me && s.tick - me.brink < 80 ? { hush: true } : null
}
