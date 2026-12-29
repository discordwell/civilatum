import { wrap } from '../ride/tuning'
import { heightAt } from '../solid'
import type { Eye, State, V3, World } from '../types'
import { between, stand } from './antics'
import { justThere } from './lift'
import { machineEye } from './machine'
import { skyEye } from './sky'

/** Something he goes through that is not much wider than he is: a gate, a tunnel. The eye goes through it behind him. */
export interface Narrow { x: number; z: number; yaw: number; wide: number; long: number; /** So high over his feet the eye may be in there. */ low?: number }
const narrows = new WeakMap<World, readonly Narrow[]>()
const passages: Narrow[] = []
/** Called while a place is built. */
export function narrow(n: Narrow): void {
  if (!passages.some((p) => p.x === n.x && p.z === n.z)) passages.push(n)
}

const smooth = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

/** Metres along it, from its middle, and to its right. */
const within = (n: Narrow, x: number, z: number): [ahead: number, aside: number] => {
  const [dx, dz] = [x - n.x, z - n.z]
  return [dx * Math.cos(n.yaw) - dz * Math.sin(n.yaw), dx * Math.sin(n.yaw) + dz * Math.cos(n.yaw)]
}
/** What he goes through here, and how far the eye has to come round behind him for it: 0 not at all, 1 all the way. */
function tight(w: World, at: V3): { u: number; n: Narrow } | null {
  let near = narrows.get(w)
  if (!near) narrows.set(w, (near = [...passages]))
  let most: { u: number; n: Narrow } | null = null
  for (const n of near) {
    if (Math.abs(at[0] - n.x) > 30 || Math.abs(at[2] - n.z) > 30) continue
    const [ahead, aside] = within(n, at[0], at[2])
    const off = Math.max(0, Math.abs(ahead) - n.long / 2)
    const u = smooth((19 - off) / 9) * smooth((n.wide / 2 + 3 - Math.abs(aside)) / 3)
    if (u > (most?.u ?? 0)) most = { u, n }
  }
  return most
}
/** So high the eye may be where it is itself: under what hangs there it ducks, and it comes up again behind it. */
function under(w: World, eye: Eye): Eye {
  let y = eye.at[1]
  for (const n of narrows.get(w) ?? []) {
    if (!n.low) continue
    const [ahead, aside] = within(n, eye.at[0], eye.at[2])
    const off = Math.max(0, Math.abs(ahead) - n.long / 2)
    if (off < 7 && Math.abs(aside) < n.wide / 2 + 2) y = Math.min(y, (heightAt(w.land, n.x, n.z) || 0) + n.low + Math.max(0, off - 1.5) * 1.1)
  }
  return y === eye.at[1] ? eye : { ...eye, at: [eye.at[0], y, eye.at[2]] }
}

/** Round him by so much of the angle at which it looks past him, and everything it looks at with it. Whoever goes through aslant has it on the
 * line of the way through, and not behind his back: there the wall would be between the two. */
function behind(s: State, eye: Eye, { u, n }: { u: number; n: Narrow }): Eye {
  const him = s.fall?.him.at ?? s.ride.at
  const yaw = s.fall?.from.yaw ?? s.ride.yaw
  const back = wrap(n.yaw - yaw)
  const line = Math.abs(back) > Math.PI / 2 ? wrap(back + Math.PI) : back
  const want = yaw + line * smooth((1.5 - Math.abs(line)) / 0.4)
  const off = wrap(Math.atan2(eye.at[2] - him[2], him[0] - eye.at[0]) - want)
  const a = -(off - Math.sign(off) * Math.min(Math.abs(off), 0.06)) * u * smooth((2.4 - Math.abs(off)) / 0.5)
  const [c, d] = [Math.cos(a), Math.sin(a)]
  const round = (p: V3): V3 => {
    const [x, z] = [p[0] - him[0], p[2] - him[2]]
    return [him[0] + x * c + z * d, p[1], him[2] + z * c - x * d]
  }
  return { ...eye, at: round(eye.at), aim: round(eye.aim) }
}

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
  // From in front of him, or from where there is room.
  for (const round of [0.5, -0.5, 1.4, -1.4, 2.4]) {
    const a = yaw + round
    const far = 8.5 + top * 0.65
    const o: V3 = [at[0] + Math.cos(a) * far, at[1] + 2.6, at[2] - Math.sin(a) * far]
    if ((w.solid.under(o[0], at[1] + 9, o[2])?.y ?? -99) > o[1] - 0.6) continue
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
  if (s.ride.at[1] > 1200) return apart(own, 12.5)
  const t = tight(w, s.ride.at)
  const eye = under(w, t ? behind(s, own, t) : own)
  return eye === own ? null : eye
}
