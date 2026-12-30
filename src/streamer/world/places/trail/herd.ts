import { turned } from '../../../deadwatch/ending/mesh'
import { duckling } from '../../isle/duckling'
import { find } from '../../isle/finds'
import { say, throwHim } from '../../ride'
import type { Actor, Body, Site, State, V3 } from '../../types'
import { at } from './bake'
import { groove } from '../../isle/lines/soft'
import { breathes, flings, quiet, rises, type GetsUp } from './line'
import { OX, ox } from './oxen'
import { gangway, gangwaySolid, trough, TROUGH } from './river'
import { clamp, dampen, smooth, wrap } from './sums'

// Eight oxen side by side at the trough. One can roll over their backs, from the first to the last. Each sinks a little under
// him, and lifts his head to see who that is. The last one has pancakes on his horns, and does not dare to move. Whoever slips down
// between them and the trough cannot get out there: the one he lies before tosses him over his back, onto the grass.

const N = 8, X = -193, Z = 112, GAP = 2.4
/** Where along him the round pieces of a back are: from his rump to his neck it is as wide as he looks. */
const WIDE = [-1.3, -0.25, 0.8] as const
/** Half the lane over a back, and how round it is. */
const ROUND = 1.35
const WATER = { x: X - GAP * 3.5, z: 115.6 }

interface Drinker {
  sink: number
  sinkV: number
  /** A step ahead, for being bumped. */
  ahead: number
  look: number
  nod: number
  /** The tick until which he wants to know who that was. */
  asks: number
  /** He stands the wrong way round. */
  round: boolean
  /** He breathes in, so that somebody on his back goes up with him: for the line (line.ts). */
  up?: number
}
interface HerdMe {
  oxen: Drinker[]
  alert: number
  out: number
  since: number
  away: number
  high: number
  y: number
  /** Ticks he has lain down there between them; who tossed him, and when. */
  low: number
  tosser: number
  tossed: number
  /** The first one has had enough of somebody on his back. */
  gets?: GetsUp
}

const T = { every: 1200, out: 360, low: 34, toss: 40 }
/** How far the one who steps out has backed off, in metres. */
const backOf = (me: HerdMe, t: number, i: number): number => {
  if (me.out !== i) return 0
  const u = (t - me.since) / T.out
  return u < 0 || u > 1 ? 0 : 4.6 * smooth(u / 0.24) * smooth((1 - u) / 0.24)
}
const frameOf = (me: HerdMe, t: number, i: number) => {
  const o = me.oxen[i]!
  return turned([X - i * GAP, me.y - o.sink + (o.up ?? 0), Z + o.ahead - backOf(me, t, i)], (o.round ? 1 : -1) * Math.PI / 2)
}

function toss(me: HerdMe, s: State): void {
  const { at: [x, y, z], air } = s.ride
  const down = !s.fall && !air && x < X + 4 && x > X - N * GAP + 0.6 && z > Z - 1.6 && z < WATER.z - 0.8 && y < me.y + 1.2
  me.low = down ? me.low + 1 : 0
  if (me.low < T.low) return
  me.low = 0
  me.tosser = clamp(Math.round((X - x) / GAP), 0, N - 1)
  me.tossed = s.tick
  // Up over their backs, and down six metres behind them.
  throwHim(s, [-0.8, 11.4, (Z - 6.5 - z) / 1.57], true)
  say(s, 'moo', 1, [x, me.y + 3, Z + 2], me.tosser / N, 'back')
  say(s, 'boing', 3, s.ride.at, 0.7)
}

const herdOf = (y: number): Actor<HerdMe & { t: number }> => ({
  id: 'trail.herd', at: [WATER.x, y, Z], wakes: 130, seen: 260,
  begin: () => ({ gets: { up: 0, way: quiet() }, oxen: Array.from({ length: N }, () => ({ sink: 0, sinkV: 0, ahead: 0, look: 0, nod: 0, asks: 0, round: false, up: 0 })), alert: -1e6, out: -1, since: 0, away: 0, high: 0, y, t: 0,
    low: 0, tosser: -1, tossed: -1e6 }),
  step(me, s) {
    me.t = s.tick
    const r = s.ride.at
    const far = Math.hypot(r[0] - WATER.x, r[2] - Z)
    // Whoever comes back finds one of them the other way round.
    if (far > 62) me.away++
    else {
      if (me.away > 600) me.oxen.forEach((o, i) => { o.round = i === 1 + ((s.tick >> 5) % (N - 2)) })
      me.away = 0
    }
    const deep = breathes(s)
    flings(me.gets ??= { up: 0, way: quiet() }, s, y)
    if (s.tick % T.every === 0 && !deep) {
      const i = 1 + ((s.tick / T.every * 5 + s.seed) % (N - 2))
      if (Math.abs(r[0] - (X - i * GAP)) > 3 || Math.abs(r[2] - Z) > 5) [me.out, me.since] = [i, s.tick]
    }
    me.oxen.forEach((o, i) => {
      const x = X - i * GAP
      const up = r[1] - (y + OX.back)
      const on = !s.fall && s.ride.air === 0 && Math.abs(r[0] - x) < GAP / 2 && Math.abs(r[2] - Z) < 2 && up > -1 && up < 0.6
      o.sinkV += ((on ? 0.25 : 0) - o.sink) * 2.2 - o.sinkV * 0.22
      o.sink = clamp(o.sink + o.sinkV / 60 * 6, -0.1, 0.42)
      o.ahead = dampen(o.ahead, 0, 0.02)
      const lifts = i ? null : rises(me.gets!, s.tick)
      o.up = lifts ?? dampen(o.up ?? 0, deep ? 0.24 * Math.sin(s.tick * 0.038 + i * 2.1) : 0, 0.06)
      if (on) {
        if (o.asks < s.tick - 90) say(s, 'moo', 1, [x, y + 3, Z + 2], i / N, 'back')
        o.asks = s.tick + 70
      }
      const alarm = s.tick - me.alert < 120
      const asks = s.tick < o.asks || alarm
      const f = frameOf(me, s.tick, i)
      const d: V3 = [r[0] - f.o[0], 0, r[2] - f.o[2]]
      const left = Math.atan2(-(d[0] * f.z[0] + d[2] * f.z[2]), d[0] * f.x[0] + d[2] * f.x[2])
      o.look = dampen(o.look, asks ? clamp(Math.abs(left) > 2.6 ? Math.sign(o.look || left) * 1.5 : left, -1.5, 1.5) : 0, 0.14)
      o.nod = dampen(o.nod, asks ? 0.35 : 0, 0.14)
    })
    // Their backs are hollow in the middle: that is where they have been sat on.
    if (deep && !s.fall && !s.ride.air && r[1] > y + OX.back - 0.75 && Math.abs(r[2] - Z) < 2 && r[0] < X + 1.4 && r[0] > X - N * GAP) groove(s, [0, 0, 1], r[2] - Z)
    toss(me, s)
    // The one with the pancakes holds them higher when somebody stands beside him.
    const last = X - (N - 1) * GAP
    me.high = dampen(me.high, r[1] < y + 1.6 && Math.hypot(r[0] - last, r[2] - Z) < 9 ? 1 : 0, 0.1)
  },
  body(me) {
    // First where the pancakes are, a little to the side nobody can stand on: one has to come over the backs. Then three for each back.
    const out: Body[] = [{ shape: 'ball', f: at(frameOf(me, me.t, N - 1), [1.55, 3.2 + me.high * 0.45, -0.32]), half: [0.01, 0.01, 0.01], floor: 'cloth' }]
    // He goes over them, and not through them.
    if (me.t - me.tossed < T.toss) return out
    for (let i = 0; i < N; i++) {
      const f = frameOf(me, me.t, i)
      for (const x of WIDE) out.push({ shape: 'ball', f: at(f, [x, OX.back - ROUND, 0]), half: [ROUND, ROUND, ROUND], floor: 'cloth' })
    }
    return out
  },
  hit(me, i, hard, s) {
    const k = Math.floor((i - 1) / WIDE.length)
    const o = me.oxen[k]
    if (!o || s.ride.at[1] > y + 1.7) return
    o.ahead = Math.min(1, o.ahead + 0.55)
    o.asks = s.tick + 90
    if (hard > 1) say(s, 'moo', 1, s.ride.at, k / N, 'back')
  },
  heard(me, s) { me.alert = s.tick },
  draw(me, sink, s, shot) {
    const t = s.tick / 60
    const alarm = s.tick - me.alert < 120
    me.oxen.forEach((o, i) => {
      const f = frameOf(me, s.tick, i)
      const e = Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2])
      const back = backOf(me, s.tick, i)
      const u = (s.tick - me.since) / T.out
      const walks = me.out === i && back > 0.02 && back < 4.55
      const coat = (i * 3 + 1) % 7
      const up = i === me.tosser ? (s.tick - me.tossed) / T.toss : 1
      if (up < 1) return ox(sink, f, { coat, nod: 0.95 * Math.sin(Math.sqrt(up) * Math.PI), lids: 0, ears: 1, tail: Math.sin(up * 20) * 0.6 }, e > 36)
      if (i === N - 1) {
        // Only his eyes move.
        return ox(sink, f, { coat, nod: 0.12 + me.high * 0.4, look: 0, gaze: [Math.sin(t * 0.9) * 0.7, 1], lids: 0.05, ears: 0.4 + me.high * 0.5, tail: Math.sin(t * 2) * 0.1 }, e > 36)
      }
      // They drink one after the other: a wave goes along the trough.
      const turn = (((t * 0.55 - i * 0.16) % 1) + 1) % 1
      const down = o.round ? 0 : smooth(turn / 0.16) * smooth((0.7 - turn) / 0.14)
      const eats = me.out === i && u > 0.24 && u < 0.76
      const graze = alarm || s.tick < o.asks ? 0 : eats ? 1 : walks ? 0 : down
      ox(sink, f, { coat, look: o.look, nod: o.nod, graze, chew: graze > 0.5 ? 0.5 - 0.5 * Math.cos(t * 11 + i) : 0.5 - 0.5 * Math.cos(t * 4 + i * 1.3), lids: alarm ? 0 : s.tick < o.asks ? 0.12 : 0.4,
        ears: alarm || s.tick < o.asks ? 1 : 0, step: walks ? t * -9 : 0, stride: walks ? 0.8 : 0, tail: Math.sin(t * 1.9 + i * 1.1) * 0.55, daisy: eats && u > 0.5 }, e > 36)
    })
  },
})

export function herd(site: Site): void {
  const y = site.land(WATER.x, Z)
  site.actor(herdOf(y))
  site.draw((s) => trough(s, turned([WATER.x, y, WATER.z], Math.PI / 2), TROUGH.long), { solid: true, floor: 'wood' })
  // Up onto the first back: 8 m long, 19 degrees.
  const f = turned([X + 9, y + 0.05, Z], Math.PI, 0, 0.332)
  site.draw((s) => gangway(s, f, 8.1, 2.4))
  site.draw((s) => gangwaySolid(s, f, 8.1, 2.4), { solid: 'only', floor: 'wood' })
  find(site, 'pancakes', 0, 0, { on: 'trail.herd', at: [0, 0, 0] })

  // One of Mother's five swims up and down under all their noses.
  const deep = y + 0.6
  duckling(site, 'trail', WATER.x + 1, WATER.z, 0, {
    y: deep - site.land(WATER.x + 1, WATER.z),
    boards: (_me, s: State, _w, far) => far < 3.4 && s.ride.v < 10,
    step(me, s) {
      if (me.does !== 'waits') return
      const p = (s.tick / 60) * 0.12
      const x = WATER.x + Math.sin(p * 2) * 8.4
      const yaw = Math.cos(p * 2) > 0 ? 0 : Math.PI
      me.at = [x, deep - 0.12 + Math.sin(s.tick * 0.06) * 0.03, WATER.z]
      if (Math.hypot(s.ride.at[0] - x, s.ride.at[2] - WATER.z) > 30) me.yaw += wrap(yaw - me.yaw) * 0.08
    },
  })
  site.spot('duckling', WATER.x + 1, WATER.z, 0, deep)
}
