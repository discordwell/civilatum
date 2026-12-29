import type { Eye, State, V3, World } from '../types'
import { between, stand } from './antics'
import { justThere } from './lift'
import { machineEye } from './machine'
import { skyEye } from './sky'

/** A postcard: the eye goes back and up and opens, and he sits small in the corner of it. */
function wider(s: State, eye: Eye, u: number): Eye {
  const him = s.ride.at
  const [x, z] = [eye.at[0] - him[0], eye.at[2] - him[2]]
  return { ...eye, at: [him[0] + x * (1 + 0.45 * u), eye.at[1] + 3.2 * u, him[2] + z * (1 + 0.45 * u)], aim: [eye.aim[0] - x * 0.6 * u, eye.aim[1] + 0.8 * u, eye.aim[2] - z * 0.6 * u], wide: eye.wide + 0.2 * u }
}

/** The same way, but so far from what it looks at. */
function apart(eye: Eye, far: number): Eye {
  const d = [0, 1, 2].map((k) => eye.at[k] - eye.aim[k])
  const l = Math.hypot(d[0], d[1], d[2]) || 1
  const k = far / l
  return k < 1 ? eye : { ...eye, at: [eye.aim[0] + d[0] * k, eye.aim[1] + d[1] * k, eye.aim[2] + d[2] * k] }
}

/** The window called Trash lies over the left of the picture: he stands in what is left of it, and looks at whoever has stopped him. */
export function pauseEye(w: World, s: State, own: Eye): Eye | null {
  if (s.fall || s.foot) return null
  const { at, yaw } = s.ride
  const top = Math.min(5, 1.6 + s.hats.length * 0.12)
  // From in front of him, or from where there is room and nothing stands between the two; nearer, if it is narrow all round.
  for (const near of [1, 0.75]) for (const round of [0.5, -0.5, 1.4, -1.4, 2.4, -2.4]) {
    const a = yaw + round
    const far = (8.5 + top * 0.65) * near
    const o: V3 = [at[0] + Math.cos(a) * far, at[1] + 2.6, at[2] - Math.sin(a) * far]
    if ((w.solid.under(o[0], at[1] + 9, o[2])?.y ?? -99) > o[1] - 0.6 || w.solid.ray([at[0], at[1] + 2.2, at[2]], o)) continue
    const d: V3 = [at[0] - o[0], 0, at[2] - o[2]]
    const [c, n] = [Math.cos(0.51), Math.sin(0.51)]
    // To the left of him, so that he is on the right.
    return { ...own, at: o, aim: [o[0] + d[0] * c + d[2] * n, at[1] + 0.9 + top * 0.5, o[2] + d[2] * c - d[0] * n], up: [0, 1, 0], wide: 0.95, on: at }
  }
  return null
}

/** Ticks for which he stops where he has brought somebody: one sees her get into her chair. */
export const HALT = 150
const halts = new WeakMap<State, { since: number; at: V3 | null }>()
/** From one side, he who has brought her and she who is there; null when nothing of it is new, or it cannot be seen. */
function thereEye(w: World, s: State, own: Eye): Eye | null {
  const there = s.fall ? null : justThere(w, s, HALT)
  if (!there) return null
  const { at, yaw, v } = s.ride
  let here = halts.get(s)
  if (here?.since !== there.since) {
    // He rolls on a little before he stands.
    const on = (v * Math.abs(v)) / 9.2
    halts.set(s, (here = { since: there.since, at: stand(w, [at[0] + Math.cos(yaw) * on, at[1], at[2] - Math.sin(yaw) * on], there.at) }))
  }
  return here.at && { ...own, at: here.at, aim: between(at, there.at), up: [0, 1, 0], wide: 0.9, on: at }
}

/** The eye on the island: his own, or that of whatever has him in its hands. For Game.eye. */
export function islandEye(w: World, s: State, own: Eye, card = 0): Eye | null {
  const held = machineEye(w, s) ?? skyEye(w, s) ?? thereEye(w, s, own)
  if (held) return held
  if (card > 0) return wider(s, own, card)
  // Under the map nothing stands in its way: what it would keep clear of cannot be seen.
  return s.ride.at[1] > 1200 ? apart(own, 12.5) : null
}
