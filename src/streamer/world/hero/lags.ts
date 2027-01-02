import { add, dot, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import type { Frame, State, V3 } from '../types'

// The pile on his head leans later than he does (the alp only): each hat, and whoever sits up there, goes after the one below, a little too far, and would rather stand upright. So he may nod, look down or duck as fast as he likes: the
// foot of it goes along and its top comes after. It is always about to fall, and it never does, for none tips farther over on the one below than it can without letting go of it.
// It lives beside the state, as an eye does: only the picture knows of it.

/** So far at the most, in radians, and each comes to it softly (two art directors, 2027-01-02: "at most 12 degrees"; by night his hat had hung in the air before his helmet). */
export const TIPS = (11.6 * Math.PI) / 180
/** How hard the one below pulls, for a tick; how soon it is still; and how much of the way it goes back to upright: his hat itself, and whatever is higher up. */
const PULLS = 0.05, DAMPS = 0.13, UPRIGHT = [0.55, 0.16] as const
/** And it is never quite still: a slow sway goes up through it, each a little later than the one below, so far in radians, to the side and ahead. */
const WAVERS = { aside: 0.075, ahead: 0.03, every: 0.052, later: 0.85 } as const
/** What sets all of it going is his wheel: once a turn its tab slaps the ground, and as he lands. His head stays level whatever he does, so nothing had ever come up to them, and egg, snail and hedgehog stood over him as if nailed together (an art director, 2027-01-02). The lowest gets it, in radians, to one side and the next time to the
 * other, and it goes up through them by itself: each comes after the one below and swings a little farther. In so many ticks to and fro, and so many until little is left of it. */
const KNOCKS: Readonly<Record<string, number>> = { thunk: 0.3, land: 0.42 }
const ROCKS = { every: 32, fades: 26, over: 110 } as const
function knocked(s: State): number {
  let by = 0
  for (let k = s.moments.length - 1; k >= 0; k--) {
    const m = s.moments[k]!, t = s.tick - m.tick, hard = KNOCKS[m.kind]
    if (t > ROCKS.over) break
    if (!hard || m.what !== undefined) continue
    const turns = s.ride.kind === 'wheel' ? Math.round((s.ride.turn - (s.ride.v / s.ride.radius) * (t / 60)) / (2 * Math.PI)) : 0
    by += (turns % 2 ? 1 : -1) * hard * clamp(0.35 + m.power) * Math.sin((t / ROCKS.every) * 2 * Math.PI) * Math.exp(-t / ROCKS.fades)
  }
  return by
}
/** And it throws them up, one after the other from below upwards: so many metres at its hardest, each that much higher than the one below, so many ticks later than that one, and for so many. Round as they are one hardly sees them lean; what one sees is daylight between them. */
const HOPS: Readonly<Record<string, number>> = { thunk: 0.1, land: 0.17 }
const HOP = { more: 1.18, first: 1, later: 4.8, lasts: 15 } as const
/** So far off what it stands on is the `i`th from below now, in metres. */
export function hops(s: State, i: number): number {
  if (s.map !== 'alp' || s.fall) return 0
  let high = 0
  for (let k = s.moments.length - 1; k >= 0; k--) {
    const m = s.moments[k]!, t = s.tick - m.tick, hard = HOPS[m.kind], u = (t - HOP.first - HOP.later * i) / HOP.lasts
    if (t > 90) break
    if (hard && m.what === undefined && u > 0 && u < 1) high = Math.max(high, hard * clamp(0.4 + m.power) * HOP.more ** i * 4 * u * (1 - u))
  }
  return high
}
/** After so many ticks without a picture it stands where it belongs. */
const ANEW = 12

interface Lag { tick: number; y: V3; v: V3 }
const all = new WeakMap<State, Map<string, Lag>>()

/** Towards `to`, but no farther from `from` than that. */
function near(from: V3, to: V3): V3 {
  const along = dot(from, to), aside = sub(to, mul(from, along)), far = Math.hypot(...aside), a = Math.atan2(far, along)
  if (far < 1e-6) return from
  const by = TIPS * Math.tanh(a / TIPS)
  return add(mul(from, Math.cos(by)), aside, Math.sin(by) / far)
}
/** Which way is up for the one called `who` (a hat is `hat <id>`: one of them is called as a passenger is, snail), the `i`th from below, in this picture, where that is `below` for what it stands on, and it hangs over by itself by
 * `sway`, ahead and to the right, in the axes of his head. */
export function lags(s: State, who: string, i: number, below: V3, { x, z }: Frame, [ahead, right]: readonly [number, number]): V3 {
  let mine = all.get(s)
  if (!mine) all.set(s, (mine = new Map()))
  const up = s.fall ? 0 : UPRIGHT[i ? 1 : 0], wave = s.fall || !i ? 0 : 1, knock = s.fall || i ? 0 : knocked(s), at = s.tick * WAVERS.every - i * WAVERS.later
  const wish = unit(add(add(add(mul(below, 1 - up), [0, 1, 0], up), unit(x), ahead + wave * WAVERS.ahead * Math.sin(at * 1.37)), unit(z), right + wave * WAVERS.aside * Math.sin(at) + knock)), was = mine.get(who), gone = was ? s.tick - was.tick : -1
  if (!was || gone < 0 || gone > ANEW) {
    const y = near(below, wish)
    mine.set(who, { tick: s.tick, y, v: [0, 0, 0] })
    return y
  }
  for (let i = 0; i < gone; i++) {
    was.v = mul(add(was.v, sub(wish, was.y), PULLS), 1 - DAMPS)
    was.y = unit(add(was.y, was.v))
  }
  was.tick = s.tick
  // What it may not do it does not remember either, or it would hang there until it has come back.
  const y = near(below, was.y), lost = sub(y, was.y)
  was.y = add(was.y, lost, 0.5)
  return y
}
