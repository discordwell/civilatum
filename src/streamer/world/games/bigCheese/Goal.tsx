import { useRef, type FC } from 'react'
import { cross, dot, mix3, sub } from '../../../deadwatch/ending/mesh'
import { wishAt } from '../../isle/lift'
import { headAt } from '../../places/heap/beetle'
import { climbOf, CLIMBS, TOP as BUTTON } from '../../places/heap/gate'
import { RING, TERRACE } from '../../places/heap/shape'
import { refereeOf } from '../../places/heap/way/acts'
import { faceOf } from '../../places/heap/way/cloud'
import { beside, locate, type Here } from '../../places/heap/way/route'
import { clamp } from '../../ride/tuning'
import type { Shot, State, V3, World } from '../../types'
import { hasTheStage } from '../../isle/cursor'
import { calledBack, inFinale } from '../../isle/finale'
import { homeOf } from '../../isle/home/out'
import { storyOf } from '../../isle/story'
import type { Rules } from './rules'

/** So near he sees it for himself, metres; and where on the way up it leads whoever is not on that yet: at the foot, or before the ramp whoever is on the terrace already. */
const THERE = 20, FOOT = 14, WAY = 288, BEND = 34, RAMP = 262
/** So near the way he is on it, and so far from it he is not any more; and as long as he falls he is where he was before, for then he is out over the edge. Without that the number went
 * up and down by 50 with every tumble on the road round the foot. */
const NEAR = { on: 6, off: 10, falls: 45 }
/** Behind his back it changes over to the other side only when that is the shorter way round by so much. */
const TURNS = 0.35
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
/** Half as wide as it is and half as high, how far over its point its middle is, and how far its upper edge without its border, in its own letters. */
const TAG = { x: 2.9, y: 0.95, up: 1.6, high: 2.3 }
const emOf = (shot: Shot): number => clamp(shot.w * 0.018, 12, 19)
/** Beside the face of the small storm, or of the beetle on top of his ball, or what his passenger thinks of, and not on it: that is where the joke is. */
function clear(x: number, y: number, face: { at: V3; r: number } | null, shot: Shot): number {
  const p = face && shot.see(face.at)
  if (!p) return x
  const em = emOf(shot)
  const r = (face.r * shot.h) / (2 * Math.tan(shot.wide / 2) * p.far)
  const off = (y - TAG.up * em - p.y) / (r + TAG.y * em)
  if (Math.abs(off) >= 1) return x
  // To its right, where the sky is; else it hopped from one side of it to the other as the road winds.
  const by = (r + TAG.x * em) * (1 - off ** 4) ** 0.25
  return x > p.x + by || x < p.x - 1.7 * by ? x : p.x + by
}

/** Where it all goes: a tag over the goal with the way there, at the edge of the picture while that is not in it. "No arrow, no flag in sight": five newcomers had rolled about and
 * asked what the goal is (2026-12-29). */
export const Goal: FC<{ r: Rules; s: State; w: World; shot: Shot }> = ({ r, s, w, shot }) => {
  const was = useRef({ on: false, side: 0 }).current
  if (s.auto || s.hang || s.place === 'under' || s.fall?.kind === 'drop' || r.pause || r.end || r.won || r.flag || s.inside || s.held === 'sky' || homeOf(s)?.sits || climbOf(s) || (inFinale(s) && !calledBack(s)) || (r.open && !r.open.out) || storyOf(s)?.show || hasTheStage(s)) return null
  // Straight at it leads round the wrong side of the mountain: first to where the way up begins, and then a bend ahead of him along that.
  const p = s.ride.at
  const falls = s.fall || refereeOf(s)?.off
  const near = locate(p, falls ? (was.on ? NEAR.falls : 0) : was.on ? NEAR.off : NEAR.on), on = near && near.d > FOOT - 8 ? near : null
  was.on = !!on
  const first = p[1] > TERRACE.y - 1.5 && Math.hypot(p[0], p[2]) < TERRACE.r + 2 ? RAMP : FOOT
  // On the arrow, and the button is what he is on his way to: straight at it, as soon as he has lost it (isle/finale).
  const back = calledBack(s)
  const to = back ? BUTTON : on ? ahead(on) : beside(first, 0, 4.5)
  const left = back ? Math.hypot(...sub(to, p)) : on ? WAY - on.d : Math.hypot(...sub(to, p)) + WAY - first
  if (left < THERE) return null
  const at = shot.see(to)
  // The ring is so near that its top is out of the picture: there is nothing left to point at, and what is written on it is to be read.
  if (left < BEND && at && at.y < 0) return null
  const [low, high] = [EDGE.x * shot.w, (1 - EDGE.x) * shot.w]
  // Behind his back it stands at the side to which he has to turn.
  const [away, right] = [sub(to, shot.at), cross(sub(shot.aim, shot.at), shot.up)]
  const aside = dot(away, right) / (Math.hypot(...away) * Math.hypot(...right) || 1)
  if (at) was.side = 0
  else if (!was.side || was.side * aside < -TURNS) was.side = Math.sign(aside) || 1
  const y = at ? clamp(at.y, Math.max(EDGE.top * shot.h, TAG.high * emOf(shot) + 7), EDGE.low * shot.h) : EDGE.low * 0.7 * shot.h
  const x = at ? clamp([faceOf(s), headAt(s, w), wishAt(w, s, shot)].reduce((x, face) => clear(x, y, face, shot), clamp(at.x, low, high)), low, high) : was.side < 0 ? low : high
  const points = !at || at.x < low || at.x > high ? (x === low ? 'left' : 'right') : 'down'
  // In 1.0 the climb is still to come behind it.
  const far = left + (r.beta || back ? 0 : CLIMBS)
  return <div className="isle-goal" data-points={points} style={{ left: x, top: y }}>
    <svg viewBox="0 0 20 20" aria-hidden>
      {r.beta
        ? <><path d="M5 18V2.5" /><path d="M5 3l12 3.4L5 11z" fill="#1dc471" /></>
        // The mountain with the light on its top, as whoever wants up there has it in its head too (places/plate/green.ts): over a button alone nobody knew what is so far away.
        : <><path d="M0.5 18.5L10 6l9.5 12.5z" fill="#9aa3bd" /><path d="M6.6 10.6L10 6l3.4 4.6-2.2-.9-1.2 1.7-1.3-1.7z" fill="#fff" strokeWidth="0.8" /><circle cx="10" cy="4.4" r="3.4" fill="#1dc471" /></>}
    </svg>
    {Math.round(far / 5) * 5} m
  </div>
}
