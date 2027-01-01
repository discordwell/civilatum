import { dice, mul } from '../../../deadwatch/ending/mesh'
import type { State, World } from '../../types'
import { heard, rolls, scrapes } from './ground'
import { cold, melts, type Runs } from './melts'
import { sheds } from './sheds'
import { thrown, type Thrown } from './thrown'
import { crown, drips, parts, shaken, splashes } from './water'
import { between, levelAt, stepAt, type Step } from './way'

export { Row, type Thrown } from './thrown'

// What answers him on the alp: water.ts what water does, ground.ts what the ground gives back (on the island that is fx/gives.ts). It lives beside the state like the eye, and is the same however many pictures somebody draws.

const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)
/** Seconds in the water until it runs off him everywhere, and until two thirds of that have run off; ticks out of it after which he shakes his ears, and for how long. */
const SOAKS = 0.35, RUNS_OFF = 0.9
const SHAKES = { after: 26, long: 26 } as const
/** Whoever has not drawn for longer than this begins anew: it would all be over anyhow. */
const LONG = 90

interface Alive { thrown: Thrown; last: Step; seen: number; /** How wet he is, and when he came out of it. */ soaked: number; out: number; was: number; runs: Runs }
const kept = new WeakMap<State, Alive>()
/** What flies now, for whoever paints it. */
export const thrownOf = (s: State): Thrown | undefined => kept.get(s)?.thrown
/** How warm his cheese is as long as it runs, 0 to 1. */
export const warmOf = (s: State): number => { const runs = kept.get(s)?.runs; return runs?.left ? runs.warm : 0 }
/** How far he has got with shaking his ears, 0 to 1; or null. */
export function shaking(s: State): number | null {
  const me = kept.get(s), age = me?.out ? s.tick - me.out - SHAKES.after : -1
  return me && me.was > 0.5 && age >= 0 && age < SHAKES.long ? age / SHAKES.long : null
}

function tick(w: World, s: State, me: Alive, p: Step): void {
  const { thrown: t, last } = me
  let n = p.tick * 131 + s.seed * 17
  const next = (): number => dice(++n)
  parts(t, w, p, last, next)
  const wet = p.deep > 0.06 || s.ride.kind === 'wheel' && s.ride.wet > 0.3
  if (wet) Object.assign(me, { soaked: Math.min(1, me.soaked + 1 / 60 / SOAKS), out: 0 })
  else {
    if (me.soaked > 0.1 && !me.out) Object.assign(me, { out: p.tick, was: me.soaked })
    drips(t, w, p, last, me.soaked, next)
    me.soaked *= Math.exp(-1 / 60 / RUNS_OFF)
    const shakes = me.out && me.was > 0.5 ? (p.tick - me.out - SHAKES.after) / SHAKES.long : -1
    if (p.rides && shakes >= 0 && shakes < 1) shaken(t, w, p, Math.sin(Math.PI * clamp(shakes)), next)
  }
  rolls(t, w, s, p, next)
  melts(t, w, s, p, me.runs, next)
  if (s.fall) scrapes(t, w, s, p, next)
  me.last = p
}
export function throwsOn(w: World, s: State): void {
  const was = kept.get(s), gone = was ? s.tick - was.last.tick : -1
  if (gone === 0) return
  const p = stepAt(w, s, gone > 0 && gone <= LONG ? was!.last : undefined)
  if (!was || gone < 0 || gone > LONG || Math.hypot(p.at[0] - was.last.at[0], p.at[2] - was.last.at[2]) > 1.2 * gone + 4) return void kept.set(s, { thrown: thrown(), last: p, seen: s.tick, soaked: 0, out: 0, was: 0, runs: cold() })
  for (const q of between(w, was.last, p)) tick(w, s, was, q)
  let own = s.tick * 53 + s.seed * 7
  sheds(was.thrown, w, s, p, was.seen, () => dice(++own))
  for (const [i, m] of s.moments.entries()) if (m.tick > was.seen) {
    // Which of those of its tick it is: that is the same whenever somebody looks.
    let n = m.tick * 977 + (i - s.moments.findIndex((o) => o.tick === m.tick)) * 41 + s.seed
    const next = (): number => dice(++n)
    if (!splashes(m)) {
      heard(was.thrown, w, s, p, m, next)
      continue
    }
    const level = levelAt(w, m.at)
    crown(was.thrown, m.tick, [m.at[0], Number.isFinite(level) ? level : m.at[1], m.at[2]], mul(p.ahead, 0.45 * p.v), clamp(m.power), next)
  }
  was.seen = s.tick
}
