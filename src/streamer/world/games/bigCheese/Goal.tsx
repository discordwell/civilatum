import type { FC } from 'react'
import { cross, dot, sub } from '../../../deadwatch/ending/mesh'
import { climbOf } from '../../places/heap/gate'
import { beside, locate } from '../../places/heap/way/route'
import type { Shot, State, V3, World } from '../../types'
import { FLAG, type Rules } from './rules'

/** So near he sees it for himself, metres; and where on the way up it leads whoever is not on that yet. */
const THERE = 16, FOOT = 14, WAY = 288, BEND = 34
/** How much of the picture it keeps clear at each side; and under it stands his face. */
const EDGE = { x: 0.06, top: 0.1, low: 0.46 }

/** Where it all goes: a tag over the goal with the way there, at the edge of the picture while that is not in it. "No arrow, no flag in sight": five newcomers had rolled about and
 * asked what the goal is (2026-12-29). */
export const Goal: FC<{ r: Rules; s: State; w: World; shot: Shot }> = ({ r, s, w, shot }) => {
  if (s.auto || r.pause || r.end || r.won || r.flag || s.inside || s.held === 'sky' || climbOf(s) || (r.open && !r.open.out)) return null
  const top: V3 | undefined = r.beta ? [FLAG[0], FLAG[1] + 5.2, FLAG[2]] : w.spots['heap.top']?.at
  if (!top) return null
  // Straight at it leads round the wrong side of the mountain: first to where the way up begins, and then a bend ahead of him along that.
  const near = locate(s.ride.at, 10), on = near && near.d > FOOT - 8 ? near : null
  const to = !on ? beside(FOOT, 0, 4.5) : on.d + BEND > WAY ? top : beside(on.d + BEND, 0, 4.5)
  const far = on ? WAY - on.d : Math.hypot(...sub(to, s.ride.at)) + WAY - FOOT
  if (far < THERE) return null
  const p = shot.see(to)
  const [left, right, high, low] = [EDGE.x * shot.w, (1 - EDGE.x) * shot.w, EDGE.top * shot.h, EDGE.low * shot.h]
  // Behind his back it stands at the side to which he has to turn.
  const aside = dot(sub(to, shot.at), cross(sub(shot.aim, shot.at), shot.up))
  const x = p ? Math.max(left, Math.min(right, p.x)) : aside < 0 ? left : right
  const y = p ? Math.max(high, Math.min(low, p.y)) : low * 0.7
  const points = !p || p.x < left || p.x > right ? (x === left ? 'left' : 'right') : 'down'
  return <div className="isle-goal" data-points={points} style={{ left: x, top: y }}>
    <svg viewBox="0 0 20 20" aria-hidden>
      {r.beta
        ? <><path d="M5 18V2.5" /><path d="M5 3l12 3.4L5 11z" fill="#1dc471" /></>
        : <><path d="M3 17h14l-2-5H5z" fill="#c9bfd0" /><circle cx="10" cy="8" r="5" fill="#1dc471" /></>}
    </svg>
    {Math.round(far / 5) * 5} m
  </div>
}
