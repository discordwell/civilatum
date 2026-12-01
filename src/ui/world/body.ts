// Your body as drawn: where the sim puts you, smoothed between its ticks. The sim moves you in steps of a tick
// (TICK_SEC, 5 paces at a walk); drawn as is, you would hop. Each new position is reached over one tick from where
// you are drawn, so the run is steady at the sim's own speed, a tick behind it, and never overshoots a stop. A change
// of place (a door, the stairs) is not smoothed: you are there. In type mode the sim's ticks come further apart in real
// time (store timeScale), and the run is that much slower: the follower and the footsteps go by the real tick.
import { useEffect, useRef, useState } from 'react'
import { TICK_SEC } from '../../sim/types'
import type { GameState, Place } from '../../sim/types'
import { placeOf } from '../../sim/world'
import { sfx } from '../audio'
import { getState, timeScale } from '../store'
import { avatarCycleSec } from './gait'
import { SCALE, pxPerSec } from './places'
import { WALK_SPEED } from '../../sim/world'

export interface Body {
  place: Place
  /** Paces from the place's left end. */
  x: number
  facing: 1 | -1
  /** The feet are moving: the run plays. */
  moving: boolean
}

/** What the follower keeps between frames. */
export interface Follow {
  body: Body
  /** Where the last step started and ends, and when it was seen (ms). */
  from: number
  to: number
  at: number
}

const TICK_MS = TICK_SEC * 1000
/** A stop shorter than this between two ticks is not a stop: the run keeps playing. */
const STILL_MS = 70
/** Real ms between two of the sim's ticks: TICK_MS mashing, longer typing the words. */
export const tickMs = (): number => TICK_MS / timeScale()

/** Where you face at a seat: the desk is to your left, the home laptop to the right of the bed. */
function seatFacing(s: GameState): 1 | -1 | null {
  const v = s.player.busy?.kind === 'sitting' ? s.player.busy.then : s.player.view
  return v === 'work' ? -1 : v === 'home' ? 1 : null
}

export function startFollow(s: GameState, now: number, tick = TICK_MS): Follow {
  const place = placeOf(s.player.view)
  const x = s.player.x
  return { body: { place, x, facing: seatFacing(s) ?? 1, moving: false }, from: x, to: x, at: now - tick - STILL_MS }
}

/**
 * One frame of the follower: the drawn body at `now` for the state `s`, with the sim's ticks `tick` ms apart. Pure:
 * returns the next follow state.
 */
export function followStep(f: Follow, s: GameState, now: number, tick = TICK_MS): Follow {
  const place = placeOf(s.player.view)
  const x = s.player.x
  if (place !== f.body.place) {
    // Through a door or up the stairs: you are there.
    return { body: { place, x, facing: f.body.facing, moving: false }, from: x, to: x, at: now - tick - STILL_MS }
  }
  let { from, to, at } = f
  if (Math.abs(x - to) > 1e-6) {
    // A new tick moved you: walk there over one tick, from where the last step has you now (its end, when the ticks
    // come on time), so the run keeps one speed and never stalls a frame at the seam.
    from = from + (to - from) * Math.min(1, Math.max(0, (now - at) / tick))
    to = x
    at = now
  }
  const u = Math.min(1, Math.max(0, (now - at) / tick))
  const drawn = from + (to - from) * u
  const going = to - from
  const moving = Math.abs(going) > 1e-3 && now - at < tick + STILL_MS
  const facing = seatFacing(s) ?? (Math.abs(going) > 1e-3 ? (going > 0 ? 1 : -1) : f.body.facing)
  return { body: { place, x: drawn, facing, moving }, from, to, at }
}

const same = (a: Body, b: Body): boolean => a.place === b.place && Math.abs(a.x - b.x) < 1e-4 && a.facing === b.facing && a.moving === b.moving

/**
 * The drawn body, every animation frame while it moves (React state only changes when it does), and the footsteps:
 * one per foot as the run plants it (a cycle is two steps, the near foot down at its start).
 */
export function useBody(): Body {
  const ref = useRef<Follow | null>(null)
  if (ref.current === null) ref.current = startFollow(getState(), typeof performance === 'undefined' ? 0 : performance.now(), tickMs())
  const [body, setBody] = useState<Body>(ref.current.body)
  useEffect(() => {
    let raf = 0
    let walkFrom = -1 // ms the run started
    let steps = 0
    let through: unknown = null // the door or flight last heard
    const frame = (now: number) => {
      const s = getState()
      const next = followStep(ref.current!, s, now, tickMs())
      const was = ref.current!.body
      ref.current = next
      if (!same(was, next.body)) setBody(next.body)
      // A door or a flight of stairs, as you start through it.
      const b = s.player.busy
      if (b && (b.kind === 'door' || b.kind === 'stairs') && b !== through) sfx(b.kind)
      through = b
      // Footsteps in time with the run on screen.
      if (next.body.moving && !s.clock.paused) {
        if (walkFrom < 0) {
          walkFrom = now
          steps = 0
        }
        const half = (avatarCycleSec(SCALE[next.body.place].size, pxPerSec(next.body.place, WALK_SPEED) * timeScale()) * 1000) / 2
        if (now - walkFrom >= steps * half) {
          steps++
          sfx('step')
        }
      } else walkFrom = -1
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return body
}
