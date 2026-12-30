import { say } from '../../ride/moments'
import { knock } from '../../ride/wheel'
import type { State } from '../../types'
import { TALL } from '../../cast/figures/flamingo'
import type { Bird } from './flock'

// Each of them stands on two wires. Whoever runs into one bends it down before him, squeak, and behind him it comes up again and
// swings. Only those in the row fall over, and only the wild ones fly. The twenty round the toilet brush take it for a sign: from the
// one he has touched, both ways round, they bow to it, one after the other, up the scale.

/** It has been pushed over that way, from this tick to that. */
export interface Push { id: string; yaw: number; since: number; last: number }
/** The bow that goes round the brush: from which of them, and since when. */
export interface Bow { from: number; tick: number }
export interface Pushed { pushes: Push[]; bow: Bow | null }

export const CIRCLE = 20
const T = { /** Ticks until it is down, and radians. */ down: 5, far: 1.25, /** Then it swings so fast, and so long. */ swings: 13, calms: 2.3, over: 150, /** From one that bows to the next, and how long it stays down. */ next: 5, bows: 16 }
const SCALE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96] as const

/** How far over it is, 1 for all the way, when it was held down from `since` to `last`. */
function swing(since: number, last: number, tick: number): number {
  if (tick < since) return 0
  const held = Math.min(1, (Math.min(tick, last) - since + 1) / T.down)
  const t = Math.max(0, tick - last) / 60
  return held * held * (3 - 2 * held) * Math.cos(t * T.swings) * Math.exp(-t * T.calms)
}
/** How many places it is from the one where the bow began, the shorter way round. */
const apart = (a: number, b: number): number => Math.min(Math.abs(a - b), CIRCLE - Math.abs(a - b))

/** Whom does he touch now? */
export function push(me: Pushed, birds: readonly Bird[], s: State): void {
  me.pushes = me.pushes.filter((p) => s.tick - p.last < T.over)
  if (me.bow && s.tick - me.bow.tick > (CIRCLE / 2) * T.next + T.over) me.bow = null
  const r = s.ride
  if (me.bow) for (const b of birds) {
    const k = b.ring === undefined ? 0 : apart(b.ring, me.bow.from)
    if (k && s.tick === me.bow.tick + k * T.next) say(s, 'plastic', 1, b.at, 0.6, String(SCALE[k]))
  }
  if (s.held || s.fall || s.rail) return
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  for (const b of birds) {
    if (!b.id) continue
    const [dx, dz] = [b.at[0] - r.at[0], b.at[2] - r.at[2]]
    const [ahead, right] = [dx * c + dz * n, dz * c - dx * n]
    if (Math.abs(ahead) > 0.85 + 0.4 * b.size || Math.abs(right) > 0.3 + 0.35 * b.size || r.at[1] > b.at[1] + b.size * TALL * 0.85 || r.at[1] < b.at[1] - 2.6) continue
    const mine = me.pushes.find((p) => p.id === b.id)
    if (mine && s.tick - mine.last < 12) {
      mine.last = s.tick
      continue
    }
    if (Math.abs(r.v) < 0.6) continue
    me.pushes = [...me.pushes.filter((p) => p !== mine), { id: b.id, yaw: r.yaw + (r.v < 0 ? Math.PI : 0) - Math.sign(right) * Math.min(0.5, Math.abs(right)), since: s.tick, last: s.tick }]
    say(s, b.cry ?? 'squeak', 2, b.at, b.size, 'flamingo')
    if (b.ring !== undefined) me.bow ??= { from: b.ring, tick: s.tick }
    // On a boat he has enough to do.
    if (r.kind === 'wheel' && !b.light) knock(s, r, right > 0 ? -0.35 : 0.35, 0.96)
  }
}

/** As it stands just now. */
export function bent(me: Pushed, b: Bird, tick: number): Bird {
  const p = b.id === undefined ? undefined : me.pushes.find((q) => q.id === b.id)
  if (p) {
    const u = swing(p.since, p.last, tick) * T.far, off = p.yaw - b.yaw
    return { ...b, tip: (b.tip ?? 0) + u * Math.cos(off), roll: (b.roll ?? 0) - u * Math.sin(off) }
  }
  if (b.ring === undefined || !me.bow) return b
  const since = me.bow.tick + apart(b.ring, me.bow.from) * T.next
  return { ...b, tip: (b.tip ?? 0) + swing(since, since + T.bows, tick) * 0.95 }
}
