import { cameFrom } from '../glitcheye'
import { ease, mix } from '../math'
import { overFace } from '../aside'
import type { Look, Shot, State } from '../types'

/** On two thirds of a stream or less the name stands over the whole Heap (title.tsx), and so does his height when he rests:
 * it is smaller there, and its foot is at the foot of the picture. */
export const LOW = { under: 1.4, size: 68, down: -0.23 }

/** Fit the tall sets in the camera's orthographic picture. Keep the axle where it was when adding headroom.
 * At rest, allow for the basket below zero, including the wires nearest the eye. In a fall the eye has its own places
 * (Shot.fit). Over your face he stays where he is (aside.ts): the wagon gets its headroom from further off alone. */
export function fitPicture(shot: Shot, s: State, aspect: number, look: Look = {}) {
  if (s.course === 'test') return
  const { vp, size, aim } = shot
  const { px = 600 } = look
  const over = overFace(look)
  const wide = ease((size - 28) / (Math.max(40, 48 / aspect) - 28))
  const [before, much] = cameFrom(s)
  const envelope = (from: number, to: number, fade: number) => {
    const at = (x: number) => ease((x - from) / fade) * ease((to - x) / fade)
    return mix(at(shot.where), at(before), much)
  }
  const full = s.course === 'full'
  const river = envelope(44, 68, 7)
  const wagon = full ? envelope(194, 218, 7) : 0
  const roof = wagon * (1 - ease((shot.where - 201) / 6))
  const storm = full ? envelope(209, 239, 5) : 0
  const tower = full ? envelope(230, 251, 6) : 0
  const climb = Math.max(14.5, 17.3 - (shot.where - 236) * 0.55)
  const ride = mix(size, Math.max(size, 13 * river, (over ? 18.2 : 13.2) * wagon, 12.1 * storm,
    tower * (px < 300 ? Math.min(16, climb) : climb)), shot.fit)
  const low = aspect < LOW.under
  const height = mix(ride, Math.max(low ? LOW.size : 49.5, 56 / aspect), wide)
  // Leave room below the bin for the keys. The beta's resting view is already aimed lower.
  const bin = low ? LOW.down : (full ? 12.7 : 1.35) / height
  const k = size / height
  for (let i = 0; i < 2; i++) {
    const pos = vp[i] * aim[0] + vp[i + 4] * aim[1] + vp[i + 8] * aim[2] + vp[i + 12]
    const shift = over ? 0 : shot.fit * (i === 0 ? tower * mix(0.58, 0.22, ease((aspect - 0.8) / 0.6))
      : river * 0.21 - 0.073 * tower - 0.05 * wagon - 0.31 * roof)
    for (let j = i; j < 16; j += 4) vp[j] *= k
    vp[i + 12] += ((1 - k) * pos + shift) * (1 - wide)
    vp[i + 12] += wide * (i === 0 ? 0.16 * k : bin)
  }
  shot.size = height
}
