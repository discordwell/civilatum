import { onTrack } from '../ball'
import type { State, V3, World } from '../../../types'
import { ACTS, actAt, JOY, refereeOf, steersNot, STORM, type Referee, type Spill } from './acts'
import { bounceOf, centre, N, onCanvas } from './bounce'
import { HOLES } from './high'
import { ends, onPlank } from './planks'
import { beside, type Here, locate, ROUTE, yawOf } from './route'

// What he has reached stays his. A fall costs him the few metres before him, and never the way up to there; and whoever falls again and again at one spot is helped a little more each
// time: the second time the push is weaker (acts.ts, `hard`, `rights`), the third time his two keys stand in the picture (WayKeys.tsx), and the fifth time the arrow lifts him over it
// (isle/first/comers/scruff.ts) and looks as if nothing had been.

/** One spot: so many metres along the way, and falls of the last so many ticks. */
const SPOT = 12, SOON = 90 * 60
/** From this fall at one spot on his keys are there; and at this one he is lifted over it. */
export const SHOWS = 3, LIFTS = 5
/** Whoever does not steer at all has gone over the edge so often, up where nobody gets past with W alone. */
const NEVER = 3

export const near = (s: State, { spills }: Referee, d: number): readonly Spill[] => spills.filter((p) => Math.abs(p.d - d) <= SPOT && s.tick - p.tick <= SOON)
/** He has fallen, `d` metres along the way. */
export function spills(me: Referee, s: State, d: number): void {
  me.spills = [...me.spills.filter((p) => s.tick - p.tick <= SOON), { d, tick: s.tick }].slice(-12)
}

export interface Seat { d: number; at: V3; yaw: number }
const facing = (d: number): number => yawOf(onTrack(ROUTE, d + 3).go)
const seat = (d: number, at: V3 = beside(d)): Seat => ({ d, at, yaw: facing(d) })
/** So long before an act begins he sits down again, or behind it; and so far before where he fell. */
const BEFORE = 2.4, BEHIND = 1, COSTS = 5
/** Out on the ramp he does not begin right before a gap, nor in it. */
const clearOf = (d: number): number => HOLES.reduce((at, [a, b]) => (at > a - 1.8 && at < b + 1 ? a - 1.8 : at), d)

export const beforeAct = (k: number): Seat => seat(ACTS[k]!.from - BEFORE)
export const behindAct = (k: number): Seat => seat(ACTS[k]!.to + BEHIND)
/** Where he goes on whom act `k` has thrown off, `d` metres along the way: on the plank and on the canvas he had got to. */
export function goesOn(s: State, k: number, d: number): Seat {
  const { id, from } = ACTS[k]!, first = from - BEFORE
  if (id === 'planks') {
    const at = ends().slice(0, -1).filter((e) => e < d).at(-1)
    return at === undefined ? seat(first) : seat(at + 1.2, onPlank(at + 1.2, 0))
  }
  if (id === 'bounce') {
    const i = bounceOf(s)?.i ?? -1
    return i < 0 || i >= N || Math.abs(centre(i) - d) > 10 ? seat(first) : seat(centre(i), onCanvas(centre(i), 0))
  }
  return seat(id === 'ramp' ? clearOf(Math.max(first, d - COSTS)) : Math.max(first, d - COSTS))
}
/** Behind the spot at which he has fallen so often. */
function past(d: number): Seat {
  const k = actAt(d), { id, to } = ACTS[k] ?? { id: '', to: Infinity }, on = d + 8
  if (id === 'planks') {
    const at = ends().slice(1, -1).find((e) => e > d + 2)
    return at === undefined ? behindAct(k) : seat(at + 1.2, onPlank(at + 1.2, 0))
  }
  return id === 'bounce' || on > to - 2 ? seat(to + BEHIND) : seat(id === 'ramp' ? clearOf(on) : on)
}
/** The arrow is to lift him over what is here: to there. `waits`: he has never steered, and it holds him until he does. */
export function asks(s: State): { to: Seat; waits: boolean } | null {
  const me = refereeOf(s), last = me?.spills.at(-1)
  if (!me || !last || s.tick - last.tick > SOON || (locate(s.ride.at, 8)?.d ?? 0) > last.d + SPOT) return null
  const waits = me.act >= STORM && steersNot(s, me) && (me.alone ?? 0) >= NEVER
  return waits || near(s, me, last.d).length >= LIFTS ? { to: past(last.d), waits } : null
}
/** It has. */
export const lifted = (s: State): void => {
  const me = refereeOf(s)
  if (me) Object.assign(me, { spills: [], again: 0, alone: 0, rose: s.tick })
}

/** Where somebody comes down who wants off: below where he was, in the meadow at the mountain's foot; so far from its middle. In the rubble half way down there was a beam or a sheet before his face. */
const MEADOW = [93, 97, 101, 90] as const
export function offIt(w: World, here: Here): Seat {
  const { at: [x, y, z], go } = here, out = Math.atan2(-go[0], -go[2]), [c, n] = [Math.cos(out), -Math.sin(out)]
  for (const r of MEADOW) {
    // Straight out until he is so far from the middle.
    const b = x * c + z * n, far = -b + Math.sqrt(Math.max(0, b * b - x * x - z * z + r * r))
    const p: V3 = [x + c * far, y, z + n * far], g = w.solid.under(p[0], y + 1, p[2])
    if (g && g.n[1] > 0.9 && g.y > 2 && g.y < 11 && !w.solid.touch([p[0], g.y + 1.6, p[2]], 1.2).length) return { d: here.d, at: [p[0], g.y, p[2]], yaw: out }
  }
  return seat(JOY.kerb)
}
