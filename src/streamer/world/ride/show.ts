import type { Eye, Hang, State, V3, World } from '../types'
import { fit } from './lent'
import { DT, clamp } from './tuning'
import { HANG, middleOf } from './hang'

// The eye when he and his cheese have parted, or are about to. While he hangs by his paws (ride/hang.ts) it is right beside him, a little below, with everything he
// could fall into behind him. It wraps the eye behind him (ride/eye.ts), which goes on by itself all the time, and gives back to it softly.

interface Show {
  tick: number
  /** Where it is, and which hang that belongs to. */
  eye: Eye
  /** 0 the eye behind him, 1 this one. */
  k: number
  from: Eye | null
}
const shows = new WeakMap<State, Show>()
const T = {
  /** Seconds to him and back. */
  there: 0.3,
  back: 0.55,
  wide: 0.98,
}
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mix3 = (a: V3, b: V3, u: number): V3 => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const smooth = (u: number): number => u * u * (3 - 2 * u)
const between = (a: Eye, b: Eye, u: number): Eye => ({ ...b, at: mix3(a.at, b.at, u), aim: mix3(a.aim, b.aim, u), up: mix3(a.up, b.up, u), wide: mix(a.wide, b.wide, u) })

/** Beside him, over nothing. He is a little to the wall's side of the middle, and the depth has the rest of the picture. */
function beside(s: State, h: Hang, shape: number): Eye {
  const him = middleOf(h, s.tick)
  const at = h.seen
  // Up again it goes up with him a little.
  const up = h.phase === 'pulls' ? smooth(clamp((s.tick - h.since) / HANG.pulls)) : 0
  const face: V3 = [him[0], him[1] + 0.35, him[2]]
  const l = Math.hypot(face[0] - at[0], face[2] - at[2]) || 1
  const aside = 0.55
  const aim: V3 = [face[0] + h.out[0] * aside, mix(face[1] - 0.1, h.edge[1] + 1.6, up), face[2] + h.out[1] * aside]
  return { at: [at[0], at[1] + 0.9 * up, at[2]], aim, up: [0, 1, 0], wide: fit(T.wide * clamp(3.6 / l, 0.8, 1.15), shape), on: face }
}

export function shown(_w: World, s: State, own: Eye, shape: number, calm: boolean): Eye {
  const was = shows.get(s)
  const gone = was ? s.tick - was.tick : Infinity
  if (!s.hang && !was) return own
  if (!was || gone < 0 || gone > 90) {
    if (!s.hang) return void shows.delete(s), own
    shows.set(s, { tick: s.tick, eye: own, k: 0, from: own })
    return own
  }
  const dt = gone * DT
  if (s.hang) {
    const eye = beside(s, s.hang, shape)
    was.k = calm ? 1 : Math.min(1, was.k + dt / T.there)
    // Down later than across: so it goes over the edge and not through it.
    const u = smooth(was.k), a = was.from ?? own, to = between(a, eye, u)
    was.eye = { ...to, at: [to.at[0], mix(a.at[1], eye.at[1], u * u), to.at[2]] }
  } else {
    was.from = own
    was.k = calm ? 0 : Math.max(0, was.k - dt / T.back)
    if (was.k <= 0) return void shows.delete(s), own
    was.eye = between(own, was.eye, smooth(was.k))
  }
  was.tick = s.tick
  return was.eye
}
