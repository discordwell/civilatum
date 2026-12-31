import type { Rules } from '../../games/bigCheese/rules'
import { cursorOf, hunt } from '../../isle/cursor'
import { climbs } from '../../places/heap/way/hands'
import { along } from '../../places/ring/road'
import type { Input, State } from '../../types'
import { cardboard } from './cardboard'
import { add, eye, goes, him, mix, through, upright, type Key } from './eyes'
import { sub } from '../../../deadwatch/ending/mesh'
import { flamingos } from './flamingos'
import { leaps } from './hands'
import { home, pointer } from './pointer'
import { road } from './road'
import { table } from './table'
import type { Directed, Run, Take } from './told'

// The whole of it for whoever has never heard of it, from one morning to the next. A beat is 25 ticks and a bar a hundred: every cut is on one. The camera is always on his right, so that
// he goes the same way through all of them.

/** One key held down on the page of the game: that is all of the first four. */
const W = (_s: State, i: number): Input => (i < 80 ? {} : { drive: 1 })
const page = (long: number, meets: Run['meets'], now?: number): Run => ({
  play: 'cheese', at: 'page', long, meets, seed: 1, keys: () => W,
  set: (s) => { if (now !== undefined) (s.game as Rules).day!.now = now },
})
const chased = along(300)
const runs: Directed['runs'] = {
  // Before the first key he rolls by himself, looks round at you, and does not see his own title.
  title: { ...page(300, [['title', 188]]), keys: () => () => ({}) }, page: page(880, [['save', 347], ['lift-on', 742]]),
  // Out of the gate, and there she waits, sees him, and comes running.
  gran: {
    at: [1.2, 184, 90], hats: ['box'], long: 330, seed: 1, meets: [['lift-on', 117]], keys: () => () => ({ drive: 1 }),
    set(s) {
      ;(s.game as Rules).day!.now = 0.6
      Object.assign(s.ride, { v: 5 })
    },
  },
  hunted: {
    at: [chased.x, chased.z, (chased.yaw * 180) / Math.PI, 40], hats: ['box'], long: 900, seed: 2, meets: [['erased', 633], ['jump', 668], ['erased', 687], ['jump', 816]], keys: () => leaps,
    set(s) {
      ;(s.game as Rules).day!.now = 0.6
      Object.assign(s.ride, { v: 7 })
      s.saves = 99
      hunt(cursorOf(s)!, s)
    },
  },
  climb: { at: 'heap.foot', hats: ['box', 'party', 'duck'], kept: { beta: false, way: 184, seen: ['plate'], brought: [], day: { now: 0.955, been: ['trail', 'rally'] } }, long: 420, seed: 3, meets: [['boing', 154], ['boing', 225]], keys: () => (s) => climbs(s) ?? { drive: 1 } },
  beach: flamingos.runs.beach!, down: road.runs.down!, off: cardboard.runs.off!, night: table.runs.night!, opens: pointer.runs.opens!, top: pointer.runs.top!,
}

/** With him, by these keys: their `t` are ticks of the run. */
const with_ = (run: string, from: number, to: number, keys: readonly Omit<Key, 'wide'>[], wide = 0.9): Take => ({
  run, from, to, eye: (t, k, shape, w) => goes(w, k, t, through(keys.map((key) => ({ ...key, wide: upright(shape) ? wide * 1.08 : wide })), from + t)),
})
/** A stretch of a film of its own, seen as it is there, and a little longer if need be. */
const out = (of: Directed, run: string, from: number, to: number): Take => {
  const take = of.takes.find((t) => t.run === run && t.from <= from && t.to > from)
  if (!take) throw new Error(`minute: ${of.name} has no take of ${run} at ${from}.`)
  const { eye } = take
  return { run, from, to, ...(eye && { eye: (t, k, shape, w) => eye(from - take.from + t, k, shape, w) }) }
}

export const minute: Directed = {
  name: 'minute',
  runs,
  tune: { beat: 25, bar: 8, glad: [3, 13] },
  takes: [
    // As the page shows it: he looks at you. Upright it stands back, and nearer to straight behind him.
    { run: 'title', from: 86, to: 236, eye: (t, k, shape) => {
      const e = k.own[Math.floor(t)]!, h = him(k, t)
      return upright(shape) ? eye(add(e.at, sub(e.at, h), 0.5), [mix(h[0], e.aim[0], 0.5), e.aim[1] + 1, mix(h[2], e.aim[2], 0.42)], e.wide * 1.2) : { ...e, talk: 0 }
    } },
    with_('page', 262, 362, [{ t: 262, round: 72, far: 6.6, up: 0.3, over: 0.2 }, { t: 362, round: 50, far: 6, up: 0.3, over: 0.2 }], 1),
    // The first who wants something of him gets on, his arms out.
    with_('page', 728, 828, [{ t: 728, round: 78, far: 8.6, up: 1.3, over: 0.4 }, { t: 828, round: 42, far: 7.4, up: 1.2, over: 0.8 }]),
    out(road, 'down', 906, 1106),
    out(flamingos, 'beach', 80, 205),
    out(cardboard, 'off', 183, 258),
    with_('hunted', 630, 830, [{ t: 630, round: 152, far: 10.5, up: 3, ahead: 5, over: 0.2 }, { t: 700, round: 138, far: 10.5, up: 3, ahead: 4 }, { t: 770, round: 112, far: 10.5, up: 2.6, ahead: 2.4 }, { t: 830, round: 88, far: 10.5, up: 2, ahead: 1 }]),
    with_('gran', 43, 193, [{ t: 43, round: 32, far: 12, up: -1, over: 1.5 }, { t: 118, round: 26, far: 11, up: 0, over: 1.5 }, { t: 193, round: 45, far: 9.8, up: -0.4, over: 1.2 }]),
    out(table, 'night', 1766, 1866),
    with_('climb', 140, 290, [{ t: 140, round: 50, far: 11, up: 0.5 }, { t: 290, round: 120, far: 11, up: 2 }]),
    // The question, what he does about it, and the best picture last.
    out(pointer, 'opens', 96, 146),
    out(pointer, 'top', 2203, 2278),
    out(pointer, 'top', 3300, 3350),
    { run: 'top', from: 3492, to: 3617, eye: home },
  ],
}
