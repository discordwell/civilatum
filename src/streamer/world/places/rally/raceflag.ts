import { cross } from '../../../deadwatch/ending/mesh'
import { line, mul, sized, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../cast/paint'
import { lives } from '../../cast/craft/alive'
import { waddle } from '../../cast/duckling'
import { byHim, flat, floorAt, runs } from '../../isle/first/feet'
import { lying, type Runner } from '../../isle/first/state'
import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import { write } from '../../signs'
import { STUFF, type Actor, type Shot, type State, type World } from '../../types'
import { FINISH } from './gate'
import { plankAt, PLANKS } from './jetty'
import { trackAt, trackNear, wideAt } from './line'
import { racersOf } from './racers'

// Whoever leaves the track in a race, or rides round it the wrong way, had been told nothing: fourteen seconds against the traffic (a stranger, 2026-12-31). Now a duck comes running with a flag, stays just
// before him, and the arrow on its flag points the way until he is back.

interface Flag extends Runner {
  /** Ticks he has been lost, and has been right again; which way it is, as he looks. */
  lost: number
  right: number
  to: number
  /** Where it goes when all is well again: out of his way, or he rolled by and its flag hung before his face (a stranger, 2026-12-31). */
  aside?: V3
  /** He is over the line: since when it runs before him with the chequered flag. The board stands in one place, and whoever came in turned round, past the post, never saw it (a stranger, 2026-12-31). */
  ends?: number
}
/** Ticks after which it comes, and after which it is content; how far before him it stays, and metres at which it is left behind. */
const COMES = 45, CONTENT = 50, LEADS = 7.4, GONE = 45, ENDS = 210
/** So far round to his right, at least and at most: he is in the left third of the picture, and whoever is on the other side of him is hidden by him (2026-12-31). */
const ROUND = [0.12, 0.42] as const
const SIZE = 1.15

/** Where he has to go, if he is lost in a race; null when all is well. The jetty is a short cut and no mistake. */
function lost(s: State, w: World): V3 | null {
  const race = racersOf(s)?.race, r = s.ride
  if (!race || r.kind !== 'wheel' || s.held || r.air || !(race.is === 'on' || (race.is === 'after' && !race.came))) return null
  const here = trackNear(r.at[0], r.at[2], r.at[1]), at = trackAt(here.s, here.side)
  const beside = Math.abs(here.side) > wideAt(here.s) / 2 + 1.6 || Math.abs(at.at[1] - r.at[1]) > 3
  if (!beside) return Math.cos(r.yaw - at.yaw) < -0.3 && r.v > 0.8 ? trackAt(here.s + 14).at : null
  for (let i = -6; i < PLANKS + 8; i += 3) if (flat(plankAt(i), r.at) < 5) return null
  const p = trackAt(race.was + 9).at, y = w.solid.under(p[0], p[1] + 2, p[2])?.y
  return [p[0], y ?? p[1], p[2]]
}

export const raceflag: Actor<Flag> = {
  id: 'rally.flag', at: FINISH.o, wakes: 330, seen: 330, sudden: true,
  begin: () => ({ ...lying(FINISH.o), does: 'gone', lost: 0, right: 0, to: 0 }),
  step(me, s, w) {
    const goal = s.fall ? null : lost(s, w), r = s.ride
    me.lost = goal ? me.lost + 1 : s.fall ? me.lost : 0
    me.right = goal || s.fall ? 0 : me.right + 1
    if (goal) me.to = wrap(Math.atan2(r.at[2] - goal[2], goal[0] - r.at[0]) - r.yaw)
    const race = racersOf(s)?.race, home = race?.is === 'after' && race.came ? s.tick - race.came : -1
    if (home < 0) me.ends = 0
    else if (home < 20 && !me.ends) {
      me.ends = s.tick
      if (me.does === 'lies') me.does = 'runs'
    }
    const ends = !!me.ends && home < ENDS
    if (me.does === 'gone') {
      if (me.lost < COMES && !(ends && home < 60)) return
      // In from the right edge of the picture; from behind him it ran past the lens, and its flag hung before him (a stranger, 2026-12-31). Where there is no ground, from ahead.
      const p = [byHim(s, 3, 10), byHim(s, 9, 6), byHim(s, 12, 1)].find((q) => floorAt(w, q, 6) !== null), y = p && floorAt(w, p, 6)
      if (!p || y == null) return
      Object.assign(me, { ...lying([p[0], y, p[2]], r.yaw), does: 'runs', v: r.v + 3, since: s.tick })
      return say(s, 'race-flag', 2, me.at, 1)
    }
    const far = flat(me.at, r.at)
    if (far > GONE) return void (me.does = 'gone')
    if (me.does === 'runs' && me.right > CONTENT && !ends) {
      me.does = 'lies'
      me.since = s.tick
      me.aside = byHim(s, 11, 7.5)
      say(s, 'race-right', 2, me.at, 1)
    }
    if (me.does === 'lies') {
      if (me.lost > COMES) me.does = 'runs'
      const to = me.aside ?? me.at, off = flat(me.at, to)
      return void runs(me, to, off < 0.5 ? 0 : Math.min(13, 5 + off * 2), w, 0.55)
    }
    const q = r.yaw + clamp(ends ? 0 : me.to, -ROUND[1], -ROUND[0]), leads = goal ? Math.min(LEADS, flat(goal, r.at) + 2) : LEADS
    const to: V3 = [r.at[0] + Math.cos(q) * leads, r.at[1], r.at[2] - Math.sin(q) * leads], off = flat(me.at, to)
    runs(me, to, off < 0.4 ? 0 : Math.min(17, Math.abs(r.v) + off * 2.6), w, 0.55)
    if (off < 1.2) me.yaw = wrap(me.yaw + wrap(Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) - me.yaw) * 0.3)
    if ((s.tick - me.since) % 70 === 69) say(s, 'quack', 1, me.at, 0.9, 'racer')
  },
  draw(me, sink, s, shot) {
    if (me.does === 'gone') return
    const hops = me.does === 'lies' && me.v < 1 ? Math.abs(Math.sin((s.tick - me.since) * 0.16)) * 0.55 * clamp(1 - (s.tick - me.since - 150) / 40) : 0
    const f = sized(turned([me.at[0], me.at[1] + hops, me.at[2]], me.yaw), SIZE)
    waddle(sink, f, { step: me.hop, call: Number((s.tick - me.since) % 70 > 55), live: lives(s, me, 77) }, false)
    flag(sink, me, s, shot, hops)
  },
}

const POLE: RGB = [0.9, 0.72, 0.47], CLOTH: RGB = [1, 0.376, 0.094], WHITE: RGB = [1, 0.98, 0.92], BLACK: RGB = [0.14, 0.12, 0.18]
/** Half as wide as its cloth is, and as high; and how high its middle is. */
const [WIDE, HIGH, UP] = [1.12, 0.84, 3.35]

/** It is turned to whoever looks, or nobody could read it: on it an arrow, straight on, to a side, or round and back. */
function flag(s: Sink, me: Flag, st: State, shot: Shot, hops: number): void {
  const t = st.tick / 60, sway = Math.sin(t * 5) * 0.12
  const z = unit([shot.at[0] - me.at[0], 0, shot.at[2] - me.at[2]]), x = unit(cross([0, 1, 0], z)), y: V3 = unit([x[0] * sway, 1, x[2] * sway])
  // In its wing, upright, and the cloth flies off it over its head.
  const foot: V3 = [me.at[0] - x[0] * 0.82, me.at[1] + 0.7 + hops, me.at[2] - x[2] * 0.82]
  const o = [0, 1, 2].map((k) => foot[k]! + y[k]! * (UP - 0.7) + x[k]! * WIDE) as unknown as V3
  line(s, turned([0, 0, 0], 0), foot, [o[0] + y[0] * HIGH - x[0] * WIDE, o[1] + y[1] * HIGH, o[2] + y[2] * HIGH - x[2] * WIDE], 0.05, POLE, 6, STUFF.wood)
  const over = !!me.ends
  // It flaps, a little: what is on it goes along.
  const wave = (u: number): number => 0.1 * Math.sin(u * 2.4 - t * 9) * (u + 1) * 0.5
  const at = (u: number, v: number, over = 0): V3 => { const k = wave(u) + over; return [0, 1, 2].map((a) => o[a]! + x[a]! * u * WIDE + y[a]! * v * HIGH + z[a]! * k) as unknown as V3 }
  const n = 6
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 - 1, ((i + 1) / n) * 2 - 1]
    if (over) for (let j = 0; j < 4; j++) s.quad(at(a, j / 2 - 1), at(b, j / 2 - 1), at(b, j / 2 - 0.5), at(a, j / 2 - 0.5), z, (i + j) % 2 ? WHITE : BLACK, STUFF.flat)
    else s.quad(at(a, -1), at(b, -1), at(b, 1), at(a, 1), z, CLOTH, STUFF.flat)
    s.quad(at(a, 1, -0.03), at(b, 1, -0.03), at(b, -1, -0.03), at(a, -1, -0.03), mul(z, -1), CLOTH, STUFF.cloth)
  }
  // Which way that is in the picture: 0 straight on, to the left above it.
  const ahead = unit(sub(st.ride.at, shot.at)), way = st.ride.yaw + me.to, turn = wrap(way - Math.atan2(-ahead[2], ahead[0]))
  const put = (p: readonly [number, number][]): void => { for (let i = 1; i + 1 < p.length; i += 2) if (p[i + 2]) s.quad(at(...p[i - 1]!, 0.03), at(...p[i]!, 0.03), at(...p[i + 2]!, 0.03), at(...p[i + 1]!, 0.03), z, WHITE, STUFF.flat) }
  if (over) return
  const k = HIGH / WIDE
  if (me.does === 'lies') return void write(s, { o: at(0, 0, 0.05), x, y, z }, '✓', { high: 1.15, fat: 1.2, colour: WHITE, seed: 5, middle: true, stuff: STUFF.flat })
  if (Math.abs(turn) < 2.2) {
    const [c, m] = [Math.cos(turn), Math.sin(turn)], p = (a: number, b: number): [number, number] => [(a * c - b * m) * k, a * m + b * c]
    const tri = (a: [number, number], b: [number, number], c0: [number, number]): void => s.quad(at(...a, 0.03), at(...b, 0.03), at(...c0, 0.03), at(...a, 0.03), z, WHITE, STUFF.flat)
    put([p(-0.17, -0.72), p(0.17, -0.72), p(-0.17, 0.1), p(0.17, 0.1)])
    tri(p(-0.52, 0.06), p(0.52, 0.06), p(0, 0.76))
    return
  }
  // Round: up on one side, over, and down on the other with a head.
  const w = Math.sign(turn) || 1, ring: [number, number][] = [[w * 0.62 * k, -0.7], [w * 0.3 * k, -0.7]]
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; ring.push([w * Math.cos(a) * 0.62 * k, 0.12 + Math.sin(a) * 0.6], [w * Math.cos(a) * 0.3 * k, 0.12 + Math.sin(a) * 0.28]) }
  ring.push([-w * 0.62 * k, -0.1], [-w * 0.3 * k, -0.1])
  put(ring)
  s.quad(at(-w * 0.86 * k, -0.08, 0.03), at(-w * 0.06 * k, -0.08, 0.03), at(-w * 0.46 * k, -0.74, 0.03), at(-w * 0.86 * k, -0.08, 0.03), z, WHITE, STUFF.flat)
}
