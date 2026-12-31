import { useRef, type FC } from 'react'
import { cross, dot, hex, mix3, sub, turned } from '../../../deadwatch/ending/mesh'
import { at, block, puff } from '../../../roll/props/kit'
import { firstOf } from '../../isle/first/state'
import { HALT } from '../../isle/eyes'
import { justThere, liftsOf, wishesAt, type LiftActor } from '../../isle/lift'
import { wishPicture } from '../../isle/pictures'
import { arrived, tag } from '../../isle/wish'
import { headAt } from '../../places/heap/beetle'
import { climbOf, CLIMBS, TOP as BUTTON } from '../../places/heap/gate'
import { RING, TERRACE } from '../../places/heap/shape'
import { refereeOf } from '../../places/heap/way/acts'
import { faceOf } from '../../places/heap/way/cloud'
import { beside, locate, type Here } from '../../places/heap/way/route'
import { clamp, wrap } from '../../ride/tuning'
import type { Shot, Sink, State, V3, World } from '../../types'
import { hasTheStage } from '../../isle/cursor'
import { calledBack, inFinale } from '../../isle/finale'
import { homeOf } from '../../isle/home/out'
import { storyOf, windowsIn } from '../../isle/story'
import type { Rules } from './rules'

/** So near he sees it for himself, metres; and where on the way up it leads whoever is not on that yet: at the foot, or before the ramp whoever is on the terrace already. */
const THERE = 20, FOOT = 14, WAY = 288, BEND = 34, RAMP = 262
/** So near the way he is on it, and so far from it he is not any more; and as long as he falls he is where he was before, for then he is out over the edge. Without that the number went
 * up and down by 50 with every tumble on the road round the foot. */
const NEAR = { on: 6, off: 10, falls: 45 }
/** Behind his back it changes over to the other side only when that is the shorter way round by so much, and has been for so many ticks: "right, left, right, left, all the time 415 m; probably the beach is exactly behind me,
 * but it does not tell me so. Annoyed, lost" (a stranger, 2026-12-31). */
const TURNS = 0.35, SURE = 50
/** Less than so far beside where he looks is straight on, in radians, and more than that is to the side. */
const ASIDE = [0.2, 0.36] as const, BEHIND = 2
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

/** Under two thumbs it has a corner to itself (cheese/page.css): where its picture is there, in CSS pixels, and how far over its point it is anywhere else. */
const CORNER = { x: 34, y: 28 }
/** Does the tag lie on that? */
const lies = (x: number, y: number, face: { at: V3; r: number }, shot: Shot): boolean => Math.abs(clear(x, y, face, shot) - x) > 1

/** Ticks after his first key in which nobody new is told about the mountain: "600 m of what?", three strangers out of three had asked, and why it grows (2026-12-31). */
const FIRST_MINUTE = 3600
/** With nobody on his hats the mountain has a tag only when it means something to him: "nobody on my head, a tag, mountain, 935 m, and it stands at 805 for eight seconds of dark road: why there?" (a stranger, 2026-12-31). For so many
 * ticks after the window "Trash", which is about what lies on its top; and while he steers for it, for so many ticks already, from so near, and for a while after that. */
const TRASH = 540, STEERS = { ticks: 150, near: 200, wide: 0.35, stays: 200 }
/** What is up there, for whoever has not been on the way yet: nobody has ever left such a button alone. */
const WHY = 'do not press'
/** So near to where somebody on his hats wants to be both of them see it. */
const HERE = 13

/** Where the way up ends: the jelly's goal (places/plate/green.ts). */
const UP_THERE = 'heap.gate'

/** The one on the top of everything (roll/props/summit.ts), from the front. */
function button(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  block(s, at(f, [0, -0.28, 0]), [0.48, 0.14, 0.2], hex(0x302035), 0.06)
  puff(s, at(f, [0, -0.06, 0.02]), [0.36, 0.34, 0.2], hex(0x1dc471), 24)
  puff(s, at(f, [0, 0.06, 0.12]), [0.24, 0.17, 0.12], hex(0x8dff9c), 18)
}
/** What the tag hangs over, how far it still is, and what is on it: what somebody on top of his hats thinks of, or the light on the mountain. */
interface Where { to: V3; left: number; far: number; who: LiftActor | null }
/** Where to, and how far, is worked out in one place, for whoever sits up there and points as well (isle/pile.ts): over the goal, once he can roll straight at it, and before that over the road ahead of him. */
function wantsTo(w: World, s: State): Where | null {
  const aim = s.aim, who = aim && liftsOf(w).find(({ id }) => id === aim.id)
  if (!aim || !who?.lift.want || aim.far < HERE) return null
  const [x, y, z] = aim.to
  return { to: [x, y + (aim.straight ? 4.5 : 3.6), z], left: aim.far, far: aim.left, who }
}
function upThere(r: Rules, s: State, on: Here | null): Where {
  // Straight at it leads round the wrong side of the mountain: first to where the way up begins, and then a bend ahead of him along that.
  const p = s.ride.at, first = p[1] > TERRACE.y - 1.5 && Math.hypot(p[0], p[2]) < TERRACE.r + 2 ? RAMP : FOOT
  // On the arrow, and the button is what he is on his way to: straight at it, as soon as he has lost it (isle/finale).
  const back = calledBack(s)
  const to = back ? BUTTON : on ? ahead(on) : beside(first, 0, 4.5)
  const left = back ? Math.hypot(...sub(to, p)) : on ? WAY - on.d : Math.hypot(...sub(to, p)) + WAY - first
  // In 1.0 the climb is still to come behind it.
  return { to, left, far: left + (r.beta || back ? 0 : CLIMBS), who: null }
}

/** The first window is about him, and nothing else is there to be read then. Later ones he has seen: "while it is open the marker is gone, and I ride past the turning to the beach" (a stranger, 2026-12-31). */
const first_ = (s: State): boolean => { const show = storyOf(s)?.show; return !!show && !show.small }
/** Does the tag lie on a window? Its point is at (x, y), and it hangs over that or, at the side of the picture, beside it. */
const covers = (x: number, y: number, side: number, em: number, all: ReturnType<typeof windowsIn>): boolean => {
  const mid = x - side * TAG.x * em, up = side ? y : y - TAG.up * em
  return all.some((b) => mid + TAG.x * em > b.x && mid - TAG.x * em < b.x + b.w && up + TAG.y * em > b.y && up - TAG.y * em < b.y + b.h)
}

/** Where it goes: a tag over it with the way there, at the edge of the picture while that is not in it. "No arrow, no flag in sight": five newcomers had rolled about and asked what the
 * goal is (2026-12-29). With somebody on top it is where he wants to go, of two of them the nearer one: "the cake has been riding with me for 90 s and nothing ever says where to"
 * (2026-12-31). But whoever is on his way up the mountain is told how far that is. */
export const Goal: FC<{ r: Rules; s: State; w: World; shot: Shot }> = ({ r, s, w, shot }) => {
  const was = useRef({ steers: 0, till: 0, on: false, side: 0, turns: 0, other: 0, who: '', tick: 0, to: [0, 0, 0] as V3 }).current
  if (s.auto || s.hang || s.place === 'under' || s.fall?.kind === 'drop' || r.pause || r.end || r.won || r.flag || s.inside || s.held === 'sky' || homeOf(s)?.sits || climbOf(s) || (inFinale(s) && !calledBack(s)) || (r.open && !r.open.out) || first_(s) || hasTheStage(s)) return null
  const p = s.ride.at
  const falls = s.fall || refereeOf(s)?.off
  const near = locate(p, falls ? (was.on ? NEAR.falls : 0) : was.on ? NEAR.off : NEAR.on), on = near && near.d > FOOT - 8 ? near : null
  was.on = !!on
  const guest = on || calledBack(s) ? null : wantsTo(w, s), first = firstOf(s), story = storyOf(s), its = Math.hypot(p[0], p[2])
  const steers = s.ride.v > 2 && its < STEERS.near && !s.fall && Math.abs(wrap(Math.atan2(p[2], -p[0]) - s.ride.yaw)) < STEERS.wide
  if (!steers || s.tick < was.steers || s.tick - was.steers > 900) was.steers = s.tick
  if (s.tick - was.steers > STEERS.ticks) was.till = s.tick + STEERS.stays
  const means = r.beta || !!on || calledBack(s) || (!!story?.n && s.tick - story.last < TRASH) || (s.tick < was.till && was.till - s.tick <= STEERS.stays)
  if (!guest && (!means || (!on && first?.on && s.tick - (first.woke || s.tick) < FIRST_MINUTE && !story?.n))) return null
  // Somebody is just getting off: that is what there is to be seen now.
  if (justThere(w, s, HALT)) return null
  // The jelly wants up there too: by the way the mountain has, and not by the shortest road round it. At the foot it had said 345 m and pointed away from it.
  const up = upThere(r, s, on), goal = guest?.who?.lift.to === UP_THERE ? { ...up, far: up.left, who: guest.who } : guest ?? up, { left, who } = goal
  if (!who && left < THERE) return null
  // The point on the road goes from one stone to the next: the tag glides after it.
  const old = was.who === (who?.id ?? '') && s.tick - was.tick < 30
  const to = who && old ? mix3(was.to, goal.to, 1 - 0.9 ** Math.max(0, s.tick - was.tick)) : goal.to
  Object.assign(was, { who: who?.id ?? '', tick: s.tick, to })
  const at = shot.see(to)
  // The ring is so near that its top is out of the picture: there is nothing left to point at, and what is written on it is to be read.
  if (!who && left < BEND && at && at.y < 0) return null
  const [low, high] = [EDGE.x * shot.w, (1 - EDGE.x) * shot.w]
  // Behind his back it stands at the side to which he has to turn.
  const [away, right] = [sub(to, shot.at), cross(sub(shot.aim, shot.at), shot.up)]
  const aside = dot(away, right) / (Math.hypot(...away) * Math.hypot(...right) || 1)
  if (at) was.side = 0
  else if (!was.side) was.side = Math.sign(aside) || 1
  if (at || was.side * aside > -TURNS) was.other = s.tick
  else if (s.tick - was.other > SURE) was.side = Math.sign(aside) || 1
  const faces = [faceOf(s), headAt(s, w), ...wishesAt(w, s, shot)].filter((f) => f !== null)
  let y = at ? clamp(at.y, Math.max(EDGE.top * shot.h, TAG.high * emOf(shot) + 7), EDGE.low * shot.h) : EDGE.low * 0.7 * shot.h
  let x = at ? clamp(at.x, low, high) : was.side < 0 ? low : high
  // Beside whatever is there; and where there is no room beside it, under it.
  if (at) for (let k = 0; k < 2; k++) x = clamp(faces.reduce((v, face) => clear(v, y, face, shot), x), low, high)
  for (let k = 0; k < 8 && faces.some((face) => lies(x, y, face, shot)); k++) y += shot.h * 0.06
  // Under two thumbs it hangs in its corner and not over the goal: there it says which way to turn. It had said straight on for whatever was in the picture, and the sea lay to the left ("so it is not true", 2026-12-31).
  // Seen from him, as the arm of whoever sits up there, and to the sides of the picture: where the eye looks at him from the side the two had said the opposite once more (another one, the same day).
  const thumbs = document.querySelector<HTMLElement>('.cheese[data-thumbs=true]'), off = wrap(Math.atan2(p[2] - goal.to[2], goal.to[0] - p[0]) - Math.atan2(shot.at[2] - shot.aim[2], shot.aim[0] - shot.at[0]))
  if (Math.abs(off) < ASIDE[0]) was.turns = 0
  else if (Math.abs(off) > ASIDE[1]) was.turns = Math.abs(off) > (was.turns === BEHIND ? 2.2 : 2.6) ? BEHIND : Math.sign(off)
  const points = thumbs ? (was.turns === BEHIND ? 'back' : was.turns ? (was.turns > 0 ? 'left' : 'right') : 'down') : !at || at.x < low || at.x > high ? (x === low ? 'left' : 'right') : 'down'
  if (!thumbs && covers(x, y, points === 'left' ? -1 : points === 'right' ? 1 : 0, emOf(shot), windowsIn(s, shot))) return null
  const picture = who?.lift.want ? wishPicture(who.id, who.lift.want) : r.beta ? null : wishPicture('button', button)
  if (!picture && !r.beta) return null
  // What he wants is on its way into it (isle/wish.ts): there it goes, and then it is there.
  Object.assign(tag, { who: who?.id ?? '', x: thumbs ? (thumbs.dataset.left === 'true' ? shot.w - 2.6 * CORNER.x : CORNER.x) : x, y: thumbs ? CORNER.y : y - CORNER.y })
  if (who && !arrived(w, s, who.id)) return null
  return <div key={who?.id ?? 'up'} className="isle-goal" data-points={points} data-who={who?.id} style={{ left: x, top: y }}>
    {picture ? <img src={picture} alt="" /> : <svg viewBox="0 0 20 20" aria-hidden><path d="M5 18V2.5" /><path d="M5 3l12 3.4L5 11z" fill="#1dc471" /></svg>}
    {!who && !on && !r.beta && !r.seen.all.includes('heap') && <span>{WHY}</span>}
    {Math.round(goal.far / 5) * 5} m
    {was.turns === BEHIND && points !== 'down' && <svg viewBox="0 0 20 20" className="isle-goal-turns" data-round={points === 'right' ? 'right' : 'left'} aria-hidden><path d="M15.5 17.5V9a5 5 0 0 0-10 0v7M1.8 12.4l3.7 4.2 3.7-4.2" /></svg>}
  </div>
}
