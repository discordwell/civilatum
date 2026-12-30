import type { FC } from 'react'
import { cross, dot, mix3, sub } from '../../../deadwatch/ending/mesh'
import { climbOf, CLIMBS } from '../../places/heap/gate'
import { RING, TERRACE } from '../../places/heap/shape'
import { refereeOf } from '../../places/heap/way/acts'
import { faceOf } from '../../places/heap/way/cloud'
import { beside, locate, type Here } from '../../places/heap/way/route'
import { clamp } from '../../ride/tuning'
import type { Shot, State, V3, World } from '../../types'
import type { Rules } from './rules'

/** So near he sees it for himself, metres; and where on the way up it leads whoever is not on that yet: at the foot, or before the ramp whoever is on the terrace already. */
const THERE = 20, FOOT = 14, WAY = 288, BEND = 34, RAMP = 262
/** So far beside the way he still counts as on it; and as long as something throws him, for then he is out over the edge. */
const NEAR = 10, THROWN = 45
/** How much of the picture it keeps clear at each side; and under it stands his face. */
const EDGE = { x: 0.06, top: 0.1, low: 0.46 }
/** Both ways up end at the ring: it hangs over that, and nothing that is written on it is covered. */
const TOP: V3 = [RING.at[0], RING.at[1] + RING.hole + RING.high, RING.at[2]]

/** A bend ahead of him along the way, and from there over to the ring. */
function ahead(on: Here): V3 {
  const d = on.d + BEND
  const u = clamp((d - RAMP) / (WAY - RAMP))
  return mix3(beside(Math.min(d, WAY), 0, 4.5), TOP, u * u * (3 - 2 * u))
}
/** Half as wide as it is and half as high, and how far over its point its middle is, in its own letters. */
const TAG = { x: 2.9, y: 0.95, up: 1.6 }
/** Beside the face of the small storm, and not on it: that is where the joke is. */
function clear(x: number, y: number, s: State, shot: Shot): number {
  const face = faceOf(s), p = face && shot.see(face.at)
  if (!p) return x
  const em = clamp(shot.w * 0.018, 12, 19)
  const r = (face.r * shot.h) / (2 * Math.tan(shot.wide / 2) * p.far)
  const off = (y - TAG.up * em - p.y) / (r + TAG.y * em)
  if (Math.abs(off) >= 1) return x
  // To its right, where the sky is; else it hopped from one side of it to the other as the road winds.
  const by = (r + TAG.x * em) * Math.sqrt(1 - off * off)
  return x > p.x + by || x < p.x - 1.7 * by ? x : p.x + by
}

/** Where it all goes: a tag over the goal with the way there, at the edge of the picture while that is not in it. "No arrow, no flag in sight": five newcomers had rolled about and
 * asked what the goal is (2026-12-29). */
export const Goal: FC<{ r: Rules; s: State; w: World; shot: Shot }> = ({ r, s, shot }) => {
  if (s.auto || r.pause || r.end || r.won || r.flag || s.inside || s.held === 'sky' || climbOf(s) || (r.open && !r.open.out)) return null
  // Straight at it leads round the wrong side of the mountain: first to where the way up begins, and then a bend ahead of him along that.
  const p = s.ride.at
  const near = locate(p, s.fall || refereeOf(s)?.off ? THROWN : NEAR), on = near && near.d > FOOT - 8 ? near : null
  const first = p[1] > TERRACE.y - 1.5 && Math.hypot(p[0], p[2]) < TERRACE.r + 2 ? RAMP : FOOT
  const to = on ? ahead(on) : beside(first, 0, 4.5)
  const left = on ? WAY - on.d : Math.hypot(...sub(to, p)) + WAY - first
  if (left < THERE) return null
  const at = shot.see(to)
  // The ring is so near that its top is out of the picture: there is nothing left to point at, and what is written on it is to be read.
  if (left < BEND && at && at.y < 0) return null
  const [low, high] = [EDGE.x * shot.w, (1 - EDGE.x) * shot.w]
  // Behind his back it stands at the side to which he has to turn.
  const aside = dot(sub(to, shot.at), cross(sub(shot.aim, shot.at), shot.up))
  const y = at ? clamp(at.y, EDGE.top * shot.h, EDGE.low * shot.h) : EDGE.low * 0.7 * shot.h
  const x = at ? clamp(clear(clamp(at.x, low, high), y, s, shot), low, high) : aside < 0 ? low : high
  const points = !at || at.x < low || at.x > high ? (x === low ? 'left' : 'right') : 'down'
  // In 1.0 the climb is still to come behind it.
  const far = left + (r.beta ? 0 : CLIMBS)
  return <div className="isle-goal" data-points={points} style={{ left: x, top: y }}>
    <svg viewBox="0 0 20 20" aria-hidden>
      {r.beta
        ? <><path d="M5 18V2.5" /><path d="M5 3l12 3.4L5 11z" fill="#1dc471" /></>
        : <><path d="M3 17h14l-2-5H5z" fill="#c9bfd0" /><circle cx="10" cy="8" r="5" fill="#1dc471" /></>}
    </svg>
    {Math.round(far / 5) * 5} m
  </div>
}
