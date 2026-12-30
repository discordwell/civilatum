// Who else is on the road: the Hendersons, whom the storm eats and who are in front of one again; and five telephone poles the
// lightning is after.
import { along, atIn, tube, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, puff, sides, white } from '../../../roll/props/kit'
import { oldCar } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { piece } from '../../cast/paint'
import { skin } from '../../../roll/props/family'
import { bolt } from '../../places/exit/storm'
import { pole } from '../../places/exit/wires'
import { say } from '../../ride'
import { caravan, mrHenderson, mrsHenderson } from '../../things'
import type { Actor, Body, State } from '../../types'
import { goOf } from './drive'
import { roundOf } from './goods'
import type { Trip } from './state'
import { STOP } from './desert'
import { clamp, ease } from '../../../roll/math'
import { at as wayAt, beside, FROM, GAP, LONG } from './way'

const DT = 1 / 60
const trip = (s: State) => s.game as Trip | null
const lies = (way: number, off: number, up = 0): Frame => {
  const a = wayAt(way - 1.5), b = wayAt(way + 1.5)
  return turned(beside(way, off, up), wayAt(way).yaw, 0, Math.asin(Math.max(-0.5, Math.min(0.5, (b.y - a.y) / 3))))
}

// ---- the Hendersons

/** Where one comes upon them, the first time, the second and the third. */
const MEETS = [215, STOP + 112, FROM.nothing + 128] as const
/** How fast they go, m/s: before the hairpins there is a view. */
const SPEEDS = [9, 2, 9] as const
/** Whoever runs into them from behind shoves them along: for so many ticks they go this much faster than he does, and nobody sticks to a caravan. */
const SHOVED = { ticks: 80, more: 4, least: 12 }
const LANE = 2.7
/** Before the canyon they stop beside the road and look at it. Nobody saw them jump, and at the end their chairs are out already (`there`). */
const LOOKS = { way: GAP.from - 26, from: 46, off: 5.6 }
/** How far from the middle of the road they drive. */
const offOf = (me: Holiday): number => LANE * me.sense + (me.sense > 0 ? LOOKS.off * ease(clamp((me.way - LOOKS.way + LOOKS.from) / (LOOKS.from - 14))) : 0)
/** So far before the car they are, as one comes to them: on the way home one counts from the other end, and they come towards one. */
const gapTo = (me: Holiday, r: Trip): number => (roundOf(r.level).home ? LONG - r.way - me.way : me.way - r.way)
interface Holiday { sense: number; run: number; way: number; v: number; seen: boolean; wave: number; turn: number; eaten: number; /** How fast they are shoved, and until when. */ shoved?: { v: number; till: number } }
const van = piece((s, f) => caravan.pose(s, f))

export const hendersons: Actor<Holiday> = {
  id: 'lastExit.hendersons', at: [0, 0, 0], wakes: 3000,
  begin: () => ({ sense: 1, run: 0, way: MEETS[0], v: 0, seen: false, wave: -999, turn: 0, eaten: 0 }),
  step(me, s) {
    const r = trip(s)
    if (!r || me.run > 2 || r.phase === 'pack') return
    const { against, home } = roundOf(r.level), gap = gapTo(me, r)
    // In the later rounds they come the other way.
    me.sense = against ? -1 : 1
    // While one stands at the filling station they do not get any farther either.
    // Whoever has got past them has got past them: at the end of the road they had driven right before the eye, over the canyon and through the car.
    const rests = me.sense > 0 && (me.way > LOOKS.way || (!home && me.run === 2 && gap < -8))
    const goes = me.shoved && s.tick < me.shoved.till ? me.shoved.v : rests ? 0 : SPEEDS[Math.min(2, me.run)]! * me.sense
    if (gap < 80 || me.sense < 0 || rests) me.v += ((gap < 170 && r.phase !== 'wait' ? goes : 0) - me.v) * (goes > me.v || (rests && !me.shoved) ? 0.12 : 0.03)
    me.way += me.v * DT
    me.turn += (me.v / 0.67) * DT
    const here = wayAt(me.way)
    if (!me.seen && gap < (me.sense < 0 || home ? 80 : 56) && gap > 0 && r.phase === 'drive') {
      me.seen = true
      say(s, 'hendersons', 1, beside(me.way, LANE))
    }
    // The storm goes over them. On the way home it has other worries.
    if (home || r.storm.x < here.x + 5 || !me.seen) return
    if (!me.eaten) {
      me.eaten = s.tick
      say(s, 'hendersons.gone', 2, beside(me.way, LANE))
    }
    if (s.tick - me.eaten < 70) return
    me.run++
    Object.assign(me, { way: MEETS[Math.min(2, me.run)], v: 0, seen: false, eaten: 0, wave: -999 })
  },
  body(me): readonly Body[] {
    if (me.run > 2 || me.eaten) return []
    const out: Body[] = []
    for (const [d, half] of [[2.9, [2.9, 1.4, 1.45]], [-4.2, [2.5, 1.45, 1.2]]] as const) {
      const f = lies(me.way + d * me.sense, offOf(me), half[1]), v: V3 = [f.x[0] * me.v, f.x[1] * me.v, f.x[2] * me.v]
      out.push({ shape: 'box', f, half, floor: 'metal', v })
    }
    return out
  },
  hit(me, _i, _hard, s) {
    const r = trip(s)
    if (!r || me.sense < 0 || gapTo(me, r) < 4) return
    // On the way home it is they who have to go back: they had shoved him along for 18 seconds.
    me.shoved = { v: Math.max(SHOVED.least, goOf(s) + SHOVED.more) * (roundOf(r.level).home ? -1 : 1), till: s.tick + SHOVED.ticks }
  },
  hears: 40,
  heard(me, s) {
    if (me.run > 2 || me.eaten) return
    me.wave = s.tick
    say(s, 'hendersons.wave', 1, beside(me.way, LANE))
  },
  draw(me, s, st) {
    if (me.run > 2) return
    const round = me.sense < 0 ? Math.PI : 0
    const f = at(lies(me.way + 2.9 * me.sense, offOf(me)), [0, 0, 0], round), g = at(lies(me.way - 4.2 * me.sense, offOf(me)), [0, 0, 0], round), rock = Math.sin(st.tick * 0.09) * 0.02
    oldCar(s, f, { live: lives(st, me, me.run), turn: me.way / 0.67 })
    van(s, at(g, [0, 0, 0], 0, rock))
    // Two arms out of two windows, and both wave the same.
    const since = (st.tick - me.wave) / 60, up = since < 2.4 ? 1 : 0.12
    for (const k of sides) {
      const swing = up * (0.95 + 0.3 * Math.sin(since * 11))
      const a = atIn(f, [0.5, 1.95, 1.42 * k]), b = atIn(f, [0.45, 1.95 + swing * 0.7, (1.95 - swing * 0.1) * k]), c = atIn(f, [0.42 + Math.sin(since * 11) * 0.16 * up, 2 + swing * 1.35, 2.15 * k])
      tube(s, along([a, b, c], () => 0.11, f.x), { c: skin, segs: 6 })
      puff(s, { ...f, o: c }, [0.17, 0.2, 0.13], skin, 7)
    }
  },
}

/** So far before the car they are, on the way both go; null while they are not on the road, or come towards it. */
export function ahead(r: Trip, s: State): number | null {
  const me = s.cast[hendersons.id] as Holiday | undefined
  return !me || me.run > 2 || me.eaten || me.sense < 0 || roundOf(r.level).home ? null : me.way - r.way
}

/** At the end of the road their chairs are out already. */
const SPOT = { way: LONG - 9, off: -10.5 }
export const there: Actor<{ wave: number }> = {
  id: 'lastExit.there', at: beside(SPOT.way, SPOT.off), wakes: 3000, seen: 260,
  begin: () => ({ wave: -999 }),
  step() {},
  heard(me, s) { me.wave = s.tick },
  draw(me, s, st) {
    const u = (st.tick - me.wave) / 60, wave = u < 2.4 ? 0.6 + 0.4 * Math.sin(u * 11) : 0
    const f = turned(beside(SPOT.way, SPOT.off), wayAt(LONG).yaw)
    van(s, f)
    mrHenderson.pose(s, at(f, [0.4, 0, 3.4], -0.25), { wave })
    mrsHenderson.pose(s, at(f, [-1.6, 0, 3.7], -0.1), { wave })
  },
}

// ---- the poles

/** Along the plain, and on which side: it falls over that half of the road, and the other half is free. */
const STRUCK: readonly (readonly [way: number, side: number])[] = [[FROM.nothing + 44, -1], [FROM.nothing + 96, 1], [FROM.nothing + 150, -1], [FROM.nothing + 198, 1], [FROM.nothing + 243, 1]]
const OFF = 9.9, HIGH = 9.6, MARK = 1.2, FALLS = 0.62
interface Struck { tick: number; /** It lies there: until then it stands beside the road and is in nobody's way. */ down: boolean; /** The bug treeTrampoline. */ springs?: boolean }
const pitchOf = (me: Struck, tick: number): number => {
  const t = (tick - me.tick) / 60 - MARK
  if (!me.tick || t < 0) return 0
  const u = Math.min(1, t / FALLS)
  // Down it goes, and bounces once.
  return (Math.PI / 2 - 0.04) * (u < 1 ? u ** 2.2 : 1 - 0.07 * Math.max(0, Math.sin((t - FALLS) * 14)) * Math.exp(-(t - FALLS) * 6))
}
const poleOf = ([way, side]: readonly [number, number]): Actor<Struck> => {
  const foot = beside(way, OFF * side), stands = (tilt: number): Frame => turned([foot[0], foot[1] - 0.25, foot[2]], wayAt(way).yaw, -tilt * side)
  return {
    id: `lastExit.pole${way}`, at: foot, wakes: 200, seen: 420,
    begin: () => ({ tick: 0, down: false }),
    step(me, s) {
      const r = trip(s)
      me.springs = s.bugs.includes('treeTrampoline')
      me.down ||= !!me.tick && s.tick - me.tick > (MARK + FALLS * 0.85) * 60
      if (!r || r.phase !== 'drive' || me.tick) return
      const gap = way - r.way, v = Math.max(8, s.ride.v)
      if (gap > 0 && gap < v * (MARK + FALLS + 0.55)) {
        me.tick = s.tick
        say(s, 'struck', 3, foot)
      }
    },
    body(me): readonly Body[] {
      if (!me.down) return []
      const f = stands(Math.PI / 2 - 0.04)
      return [{ shape: 'box', f: at(f, [0, HIGH / 2, 0]), half: [0.22, HIGH / 2, 0.22], floor: 'wood', bounce: me.springs ? 2.6 : 0 }]
    },
    draw(me, s, st) {
      const t = me.tick ? (st.tick - me.tick) / 60 : -1
      const white_ = t >= 0 && t < MARK ? (Math.floor(t * 12) % 2 ? 1 : 0.55) : t >= MARK ? Math.max(0, 0.6 - (t - MARK)) : 0
      pole(s, stands(pitchOf(me, st.tick)), HIGH, white_)
      if (t >= 0 && t < 0.34) bolt(s, [foot[0] - 14, 80, foot[2] - 6], [foot[0], foot[1] + HIGH, foot[2]], 1.1, Math.floor(t * 20))
      if (t >= 0 && t < MARK) puff(s, turned([foot[0], foot[1] + HIGH + 0.3, foot[2]], st.tick), [0.7, 0.5, 0.7], white, 7, 3)
    },
  }
}
export const struck = STRUCK.map(poleOf)
