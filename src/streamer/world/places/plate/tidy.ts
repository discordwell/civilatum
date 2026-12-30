import { add, clamp, mix3, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { storyOf } from '../../isle/story/story'
import { cursorOf } from '../../isle/cursor/state'
import { say } from '../../ride/moments'
import { heart } from '../../ride/fall'
import { normal } from '../../ride/turns'
import type { Actor, Quat, State, World } from '../../types'
import { raise, type Flat } from './flat'
import { TOP } from './ground'
import { lettersOf, place, slot, TITLE, type Stand, type Title } from './letters'
import { ROW } from './title'
import { hourglass, marked, pointer } from './pointer'
import { clear } from './spot'

// The arrow lives here, and its idea is: tidy up. It fetches boxes back onto the wall, one after the other, puts the title up again and
// spells it as it thinks right, and sets the houses upright. When all is done it turns one box by two degrees, floats back, looks,
// and turns it back again. Whoever runs into it is in the way: it marks him, lifts him up, and sets him down somewhere else.

export const ARROW = 'plate.arrow'

interface Job { kind: 'box' | 'letter' | 'house'; i: number; to: V3; q: Quat; k: number; id?: string }
export interface Arrow {
  at: V3
  v: V3
  does: 'floats' | 'goes' | 'carries' | 'stops' | 'twists' | 'looks' | 'back' | 'glass' | 'marks' | 'lifts' | 'moves' | 'sets' | 'claps'
  since: number
  /** The tick of its last tk. */
  tk: number
  job: Job | null
  /** Where what it carries was. */
  from: V3
  fromQ: Quat
  /** Which box it fusses with. */
  fuss: number
  /** Where he shall go, whom it carries. */
  drop: V3
  was: V3
}

const T = { go: 0.42, carry: 0.5, rest: 0.24, stop: 1, twist: 0.7, look: 1.5, glass: 2, mark: 0.55, lift: 0.6, move: 1.05, set: 0.5 }
/** How the title is spelled the next times: the letters C H E E S E, B I G by their numbers. The fourth time it is right. */
const SPELLED = [[0, 1, 2, 4, 3, 5, 6, 7, 8], [0, 2, 1, 3, 4, 5, 6, 7, 8], [0, 1, 2, 3, 4, 5, 8, 7, 6], [0, 1, 2, 3, 4, 5, 6, 7, 8]]
const HOME: V3 = [18, TOP + 7, 232]

export interface Care {
  title: Stand
  /** The boxes of the wall, by their kind's number in World.loose. */
  isBox(w: World, i: number): boolean
  houses: readonly string[]
  middle: V3
}
const near = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const ease = (u: number): number => u * u * (3 - 2 * u)

/** What is to be done next, or null when everything is where it belongs. */
function next(s: State, w: World, c: Care, me: Arrow): Job | null {
  const he = s.ride.at
  const t = s.cast[TITLE] as Title | undefined
  // The title: when he has gone, or when nobody has touched it and it lies there all the same.
  const there = t?.stand ?? c.title
  if (t && !t.fly.length && !t.big && t.row.includes(-1) && (near(he, there.at) > 34 || s.tick - t.hit > 60 * 14 && near(he, there.at) > 16 || t.self && s.tick - t.hit > 60 * 4)) {
    const row = SPELLED[t.self ? 3 : t.again % 4]
    const lying = new Set(row.filter((l) => !t.row.includes(l)))
    // Wherever it stood, it goes home.
    if (lying.size === row.length) t.stand = undefined
    // What stands wrong already stays; the rest fills up the places in the order it shall be read.
    for (let k = 0; k < ROW.length; k++) if (t.row[k] < 0) {
      const want = lying.has(row[k]) ? row[k] : [...lying][0]
      const { at, q } = slot(c.title, k)
      return { kind: 'letter', i: lettersOf(w)[want], k, to: at, q }
    }
  }
  const boxes = s.loose.filter((l) => c.isBox(w, l.i) && !l.held && l.quiet >= 16).map((l) => ({ l, home: w.loose[l.i] }))
    .filter(({ l, home }) => Math.hypot(l.at[0] - home.at[0], l.at[1] - home.at[1], l.at[2] - home.at[2]) > 0.25 || Math.abs(l.q[3] * home.q[3] + l.q[0] * home.q[0] + l.q[1] * home.q[1] + l.q[2] * home.q[2]) < 0.99)
    .sort((a, b) => a.home.at[1] - b.home.at[1] || near(a.l.at, me.at) - near(b.l.at, me.at))
  if (boxes.length && near(he, boxes[0].home.at) > 9) return { kind: 'box', i: boxes[0].l.i, k: 0, to: boxes[0].home.at, q: boxes[0].home.q }
  for (const id of c.houses) {
    const f = s.cast[id] as Flat | undefined
    const a = w.actors.find((x) => x.id === id)
    if (f?.is === 2 && a && s.tick - f.since > 60 * 8 && near(he, a.at) > 12) return { kind: 'house', i: -1, k: 0, id, to: add(a.at, [0, 1, 0], 8), q: [0, 0, 0, 1] }
  }
  return null
}

const mixQ = (a: Quat, b: Quat, u: number): Quat => {
  const k = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1
  return normal([0, 1, 2, 3].map((n) => a[n]! * (1 - u) * k + b[n]! * u) as unknown as Quat)
}

export const arrow = (c: Care): Actor<Arrow> => ({
  id: ARROW, at: c.middle, wakes: 150, seen: 260,
  begin: () => ({ at: HOME, v: [0, 0, 0], does: 'floats', since: 0, tk: -99, job: null, from: HOME, fromQ: [0, 0, 0, 1], fuss: 0, drop: HOME, was: HOME }),
  step(me, s, w) {
    // It has been called to the mountain, and goes on here when it is back (isle/story). There is only one of it.
    if (storyOf(s)?.show) return void me.since++
    const t = (s.tick - me.since) / 60
    const go = (does: Arrow['does']): void => { Object.assign(me, { does, since: s.tick, was: me.at }) }
    const tk = (): void => {
      me.tk = s.tick
      say(s, 'tk', 1, me.at, 1)
    }
    // A hand moves it: off it shoots, and is a little too far, and comes back.
    const to = (p: V3, long: number): number => {
      const u = clamp(t / long)
      const k = 1 - (1 - ease(u)) ** 1.6
      const over = Math.sin(u * Math.PI) * 0.12
      me.at = [me.was[0] + (p[0] - me.was[0]) * k, me.was[1] + (p[1] - me.was[1]) * k + over * near(me.was, p) * 0.7, me.was[2] + (p[2] - me.was[2]) * k]
      return u
    }
    const float = (p: V3): void => {
      const b: V3 = [p[0] + Math.sin(s.tick / 47) * 0.6, p[1] + Math.sin(s.tick / 31) * 0.4, p[2] + Math.cos(s.tick / 53) * 0.6]
      me.at = mix3(me.at, b, 0.05)
    }
    const thing = (): { at: V3; q: Quat } => s.loose.find((l) => l.i === me.job!.i) ?? w.loose[me.job!.i]
    if (bothered(me, s) && !['glass', 'marks', 'lifts', 'moves', 'sets'].includes(me.does)) {
      letGo(me, s, w)
      go('marks')
      tk()
      return
    }
    switch (me.does) {
      case 'floats': {
        me.job = next(s, w, c, me)
        if (me.job) return go('goes')
        const box = fussed(w, c, me)
        if (t > 3.2 && box >= 0 && near(s.ride.at, c.middle) < 80) return go('twists')
        return float(add(box >= 0 ? w.loose[box].at : HOME, [2.5, 3.4, 3]))
      }
      case 'goes': {
        const job = me.job!
        const p = job.kind === 'house' ? lying(s, w, job) : add(thing().at, [0, 1, 0], job.kind === 'letter' ? 0.7 : 0.75)
        if (to(p, T.go * (near(me.was, p) > 20 ? 1.6 : 1)) < 1) return
        tk()
        if (job.kind === 'house') raise(s, job.id!)
        else [me.from, me.fromQ] = [thing().at, thing().q]
        return go('carries')
      }
      case 'carries': {
        const job = me.job!
        const long = job.kind === 'house' ? 1.5 : T.carry
        const u = clamp(t / long)
        const k = ease(u)
        const high = job.kind === 'house' ? 0 : 3 + near(me.from, job.to) * 0.12
        const o: V3 = add(mix3(me.from, job.to, k), [0, 1, 0], high * 4 * k * (1 - k))
        if (job.kind === 'house') {
          me.at = mix3(me.was, job.to, k)
          if (u < 1) return
        } else {
          me.at = add(o, [0, 1, 0], job.kind === 'letter' ? 2.4 : 0.75)
          place(s, job.i, o, mixQ(me.fromQ, job.q, k), true)
          // Somebody has knocked it all down again behind its back.
          if (job.kind === 'box' && u > 0.2 && s.loose.some((l) => l.quiet === 0 && !l.held && c.isBox(w, l.i))) return go('stops')
          if (u < 1) return
          put(me, s, w)
        }
        tk()
        me.job = next(s, w, c, me)
        return go(me.job ? 'goes' : 'floats')
      }
      case 'stops':
        // It holds the box. It looks. It puts the box exactly where it belongs, alone.
        if (t < T.stop) return
        if (t < T.stop + 0.5) {
          const o = mix3(me.was, add(me.job!.to, [0, 1, 0], 0.75), ease((t - T.stop) / 0.5))
          me.at = o
          return place(s, me.job!.i, add(o, [0, 1, 0], -0.75), me.job!.q, true)
        }
        put(me, s, w)
        tk()
        return go('looks')
      case 'twists':
      case 'back': {
        const i = fussed(w, c, me)
        const home = w.loose[i]
        if (to(add(home.at, [0, 1, 0], 0.75), T.twist) < 1) return
        // Two degrees, and two degrees back.
        if (me.does === 'twists') place(s, i, home.at, normal([home.q[0], home.q[1] + 0.03, home.q[2], home.q[3]]))
        else {
          s.loose = s.loose.filter((l) => l.i !== i)
          me.fuss++
        }
        tk()
        return go(me.does === 'twists' ? 'looks' : 'floats')
      }
      case 'looks': {
        const i = fussed(w, c, me)
        float(add(i >= 0 ? w.loose[i].at : me.was, [3, 4.5, 5]))
        if (t < T.look) return
        return go(i >= 0 && s.loose.some((l) => l.i === i) && !next(s, w, c, me) ? 'back' : 'floats')
      }
      case 'glass':
        if (t > T.glass) go('floats')
        return
      case 'claps':
        float(add(heart(s), [2.6, 4.2, 1]))
        if (s.tick % 9 === 0) tk()
        if (t > 4) go('floats')
        return
      case 'marks': {
        me.at = mix3(me.at, corner(s), 0.25)
        s.held = ARROW
        s.ride.v *= 0.8
        if (t < T.mark) return
        tk()
        me.drop = clear(w, s.ride.at, c.middle)
        return go('lifts')
      }
      default: carry(me, s, t, go, tk)
    }
  },
  where: (me) => me.at,
  heard(me, s) {
    if (storyOf(s)?.show || ['marks', 'lifts', 'moves', 'sets', 'glass', 'carries', 'stops'].includes(me.does)) return
    Object.assign(me, { does: 'glass', since: s.tick, was: me.at, job: null })
    say(s, 'tock', 2, me.at, 1)
  },
  draw(me, sink, s, shot) {
    // There is only one. Where it goes about the island, or stands at its window, it is not here.
    if (storyOf(s)?.show || cursorOf(s)?.here) return
    const t = (s.tick - me.since) / 60
    if (me.does === 'glass') return hourglass(sink, me.at, shot, t / T.glass)
    const press = Math.exp(-(s.tick - me.tk) * 0.28)
    pointer(sink, me.at, shot, { press, ground: TOP })
    if (['marks', 'lifts', 'moves', 'sets'].includes(me.does)) {
      const u = me.does === 'marks' ? ease(clamp(t / 0.3)) : 1
      const o = s.ride.at
      marked(sink, turned([o[0], o[1] + 1.75, o[2]], s.ride.yaw), [1.5 * u, 2.05 * u, 1.3 * u], s.tick / 60)
    }
  },
})

/** Up, over there, and down again. */
function carry(me: Arrow, s: State, t: number, go: (d: Arrow['does']) => void, tk: () => void): void {
  const r = s.ride
  s.held = ARROW
  Object.assign(r, { v: 0, side: 0, vy: 0, air: 0 })
  if (r.kind === 'wheel') Object.assign(r, { lean: Math.sin(s.tick / 9) * 0.12, leanV: 0, crouch: 0, wait: null, trouble: 0 })
  const high = me.drop[1] + 6
  if (me.does === 'lifts') {
    if (!t) me.from = r.at
    r.at = [me.from[0], me.from[1] + (high - me.from[1]) * ease(clamp(t / T.lift)), me.from[2]]
    if (t >= T.lift) go('moves')
  } else if (me.does === 'moves') {
    const u = ease(clamp(t / T.move))
    r.at = [me.from[0] + (me.drop[0] - me.from[0]) * u, high, me.from[2] + (me.drop[2] - me.from[2]) * u]
    if (t >= T.move) go('sets')
  } else {
    r.at = [me.drop[0], high + (me.drop[1] - high) * ease(clamp(t / T.set)), me.drop[2]]
    if (t >= T.set) {
      s.held = null
      if (r.kind === 'wheel') r.help = 60
      tk()
      go('floats')
    }
  }
  me.at = corner(s)
}
/** Where one takes hold of such a frame: at its corner, so that it does not hide him. */
function corner(s: State): V3 {
  const { at, yaw } = s.ride
  return [at[0] + Math.sin(yaw) * 1.5, at[1] + 3.7, at[2] + Math.cos(yaw) * 1.5]
}

/** He has run into it. */
function bothered(me: Arrow, s: State): boolean {
  return !s.held && !s.fall && !s.rail && Math.abs(s.ride.v) > 2 && me.at[1] - s.ride.at[1] < 4.2 && near(me.at, s.ride.at) < 1.7
}
function letGo(me: Arrow, s: State, w: World): void {
  if (me.job && me.does === 'carries' && me.job.kind !== 'house') {
    const l = s.loose.find((k) => k.i === me.job!.i)
    if (l) Object.assign(l, { held: false, quiet: 0 })
  }
  me.job = null
  void w
}
/** Down it goes, where it belongs. */
function put(me: Arrow, s: State, w: World): void {
  const job = me.job!
  if (job.kind === 'box') s.loose = s.loose.filter((l) => l.i !== job.i)
  else {
    place(s, job.i, job.to, job.q)
    const t = s.cast[TITLE] as Title
    t.row[job.k] = lettersOf(w).indexOf(job.i)
    if (!t.row.includes(-1)) {
      if (!t.self) t.again++
      t.self = false
    }
  }
  me.job = null
}
/** The top edge of a house that lies there. */
function lying(s: State, w: World, job: Job): V3 {
  const a = w.actors.find((x) => x.id === job.id)!
  const f = s.cast[job.id!] as Flat
  const b = a.body!(f)[0]
  return b ? add(b.f.o, b.f.y, b.half[1]) : job.to
}
const boxes = new WeakMap<World, number[]>()
/** The box it fusses with now: one of the top row, that stands where it should. */
function fussed(w: World, c: Care, me: Arrow): number {
  let all = boxes.get(w)
  if (!all) {
    const mine = w.loose.map((_, i) => i).filter((i) => c.isBox(w, i))
    const top = Math.max(...mine.map((i) => w.loose[i].at[1]))
    boxes.set(w, all = mine.filter((i) => w.loose[i].at[1] > top - 0.1))
  }
  return all.length ? all[(me.fuss * 3) % all.length] : -1
}
/** For the greatest of victories it claps, by clicking. */
export function clap(s: State): void {
  const me = s.cast[ARROW] as Arrow | undefined
  if (me && ['floats', 'looks', 'twists', 'goes'].includes(me.does)) Object.assign(me, { does: 'claps', since: s.tick, was: me.at, job: null })
}
