import type { State, Wheel, World } from '../types'
import { delight, dtOf } from './body'
import { flow, fresh } from './flow'
import { say } from './moments'
import { DT, G, JUMP, TWIRL, clamp } from './tuning'

// Space in the air: he kicks the cheese round under him, once all the way like a coin on its edge, and runs on nothing until it is back. Down on it
// again when it is all the way round, and it throws him on. Too late, and it lands across.

/** Seconds until he is on the ground, if he does nothing; at most `most`. */
export function untilDown(w: World, r: Wheel, most = 1): number {
  const step = 3 * DT, [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  let [x, y, z, vy] = [r.at[0], r.at[1], r.at[2], r.vy]
  for (let t = step; t < most; t += step) {
    vy -= G * (r.leapt ? (vy > 0 ? JUMP.rise : JUMP.sink) : 1) * step
    ;[x, y, z] = [x + c * r.v * step, y + vy * step, z + n * r.v * step]
    const on = vy < 0 ? w.solid.under(x, y + 1 - vy * step, z) : null
    if (on && on.y >= y) return t
  }
  return most
}

/** Pressed with time enough he does it at once. A quick tap later than that is his own risk, once he knows how to save himself. */
export function kicks(w: World, s: State, r: Wheel, tapped: boolean): boolean {
  if (r.twirl != null || r.soft || r.carried || r.wet > 0.1 || s.odd?.noJump) return false
  // Space held turns the propeller on his head (hats/works/): there it takes a tap.
  if (!tapped && s.top?.id === 'propeller') return false
  const left = untilDown(w, r)
  if (left < (tapped && fresh(s) < 1 ? TWIRL.dares : TWIRL.sure)) return false
  r.twirl = 0
  say(s, 'twirl', 1, r.at, clamp(left))
  return true
}

export function twirls(r: Wheel): void {
  if (r.twirl == null) return
  r.twirl += dtOf(r) / TWIRL.takes
  if (r.twirl < 1) return
  r.twirl = null
  r.twirls = (r.twirls ?? 0) + 1
}

/** He is down. Round it, and it was worth it; else says how far across it stands, 0 to 1. */
export function twirled(s: State, r: Wheel): number {
  const { twirl, twirls: n = 0 } = r
  r.twirl = r.twirls = undefined
  // Nearly round is round.
  const done = n + (twirl != null && twirl > TWIRL.nearly ? 1 : 0)
  if (done) {
    r.v += Math.sign(r.v) * TWIRL.gives * done * clamp((TWIRL.most - Math.abs(r.v)) / 4)
    flow(s, r)
    delight(r, 1)
    say(s, 'twirled', 3, r.at, clamp(done / 2))
  }
  if (twirl == null || twirl > TWIRL.nearly || twirl < 0.12) return 0
  say(s, 'across', 2, r.at, 1)
  return Math.sin(Math.PI * twirl) * 0.7 + 0.3
}
