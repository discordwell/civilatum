import { clamp, ease, mix, wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import type { Car, State, V3, World } from '../../types'
import { gap, pointAt, yawAt } from './course'
import { SHORT, trackFor, type Track } from './cups'
import type { Rally } from './state'

// Nobody is ever lost: off a cliff, into the pond, under the missing bridge, against a wall or the wrong way round, and the
// car hops back on to the road by itself and stands right.

const WAITS = {
  /** Ticks afloat, under the bridge, beside the track, the wrong way; and with a key down and not getting on. */
  wet: 130, under: 100, off: 130, wrong: 240, stuck: 170,
  /** And of the hop itself. */
  hop: 46,
}

const WHY = ['wet', 'under', 'off', 'stuck', 'wrong']

export function stepCare(r: Rally, s: State, w: World): void {
  const t = trackFor(w), c = s.ride
  if (c.kind !== 'car') return
  if (r.hop) return hop(r, s, c)
  if (!r.go || r.done || s.held) return
  if (s.fall) {
    r.waits = { fell: 1 }
    return
  }
  const off = Math.abs(r.off), half = t.half[Math.floor((r.s * t.n) / t.long) % t.n]
  const over = r.s > t.lip - 3 && r.s < t.land + 4
  if (off < half && !c.air && !over && s.tick > r.plank + 30 && c.at[1] > pointAt(t, r.s)[1] - 2) r.good = r.s

  // Backwards is forwards for whoever can only go backwards.
  const round = s.bugs.includes('reverseOnly') ? Math.PI : 0, facing = wrap(c.yaw + round - yawAt(t, r.s))
  const count = (key: keyof typeof WAITS, yes: boolean) => {
    const n = (r.waits[key] = yes ? (r.waits[key] ?? 0) + 1 : 0)
    return n > WAITS[key]
  }
  // Fetched by his car he sits in it as it happens to stand: back on the road, and the right way round.
  if (r.waits.fell && (Math.abs(facing) > 1 || off > half)) return back(r, s, c, t, off > half + 9 ? r.good : r.s, 'thrown')
  delete r.waits.fell
  // Turned round, it counts on while he stands and thinks: with every stop it had begun again, and a newcomer drove 33 s towards the start (2026-12-29).
  const wrong = Math.abs(facing) > 2 && off < half + 6
  r.waits.wrong = wrong ? (r.waits.wrong ?? 0) + (c.v * (round ? -1 : 1) > 2 ? 1 : 0.4) : 0
  // He gets on if he rolls on the road, or is well further round than he was. Behind the tyres one can back off and try again
  // as often as one likes and does not: the ticks he tries add up.
  if ((off < half && Math.hypot(c.v, c.side) > 2.5) || !(r.gone < r.from + 8)) Object.assign(r, { from: r.gone, waits: { ...r.waits, stuck: 0 } })
  // A hop on the spot is one more try; a tree that has thrown him is not.
  const tries = c.air < 60 && (r.raw.drive || (off > half && (r.raw.lean || r.raw.jump)))
  const lost = [
    count('wet', !!c.bug.wet),
    count('under', over && c.at[1] < pointAt(t, t.land)[1] - 4),
    count('off', off > half + 9 && s.tick > r.plank + 60),
    (r.waits.stuck = (r.waits.stuck ?? 0) + (tries ? 1 : 0)) > WAITS.stuck,
    r.waits.wrong > WAITS.wrong,
  ]
  r.wrong = r.waits.wrong > 40
  if (!lost.includes(true)) return
  r.waits = {}
  r.wrong = false
  // Past the gap, if that is what he fell into; else where he last was on the road.
  // or at the end of the jetty, if he has fallen through it.
  const to = over ? t.land + 7 : s.tick < r.plank + 400 ? SHORT.to - t.less - 3 : lost[4] ? r.s : r.good
  back(r, s, c, t, to, WHY[lost.indexOf(true)])
}

function back(r: Rally, s: State, c: Car, t: Track, at: number, why: string) {
  const [x, y, z] = pointAt(t, at)
  r.hop = { tick: s.tick, from: { at: c.at, yaw: c.yaw }, to: { at: [x, y + 0.05, z], yaw: yawAt(t, at) + (s.bugs.includes('reverseOnly') ? Math.PI : 0) } }
  r.gone += gap(t, r.s, at)
  Object.assign(r, { s: at, off: 0, from: r.gone })
  s.held = 'rally.hop'
  r.helped = (r.helped ?? 0) + 1
  say(s, 'hopBack', 2, c.at, 1, 'whoosh')
  r.back = why
}

function hop(r: Rally, s: State, c: Car) {
  const { tick, from, to } = r.hop!, u = clamp((s.tick - tick) / WAITS.hop)
  const k = ease(u), high = 3 + Math.max(0, to.at[1] - from.at[1]) * 0.35 + Math.hypot(to.at[0] - from.at[0], to.at[2] - from.at[2]) * 0.12
  const at = from.at.map((v, i) => mix(v, to.at[i], i === 1 ? 1 - (1 - u) ** 2 : k) + (i === 1 ? 4 * u * (1 - u) * high : 0)) as unknown as V3
  Object.assign(c, { at, yaw: from.yaw + wrap(to.yaw - from.yaw) * k, pitch: 0, roll: c.roll * 0.85, v: 0, side: 0, vy: 0, spin: [0, 0, 0], air: 5, drift: 0, push: 0, over: 0, steer: 0 })
  if (u < 1) return
  r.hop = null
  s.held = null
  Object.assign(c, { v: 7, air: 0, vy: 0 })
}
