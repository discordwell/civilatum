import { mix3, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { puff, white } from '../../../roll/props/kit'
import { STUFF, type Look, type V3 } from '../../types'
import type { Evening } from './state'

// The sun is the clock: at first 14 degrees up, at the end on the sea. After an evening that was not enough it goes boing: flat onto the sea, out of
// the top of the picture, and twice more, less each time. What stands in the lot hops along.

const NORTH = (10 * Math.PI) / 180
export const HIGH = 14
/** Where its middle is when it touches the sea, in degrees. */
const TOUCH = 6
/** Each time it is thrown up by the sea: when, until when, how high, and how flat it was. */
export const HOPS = [
  { from: 18, to: 76, high: 30, flat: 1 },
  { from: 82, to: 122, high: 14, flat: 0.75 },
  { from: 126, to: 150, high: 0, flat: 0.45 },
] as const
/** Ticks of all of it. */
export const BACK = 150

/** Degrees above the sea; and how flat it is: 1 pressed onto it, below 0 long and thin on its way up. */
export function sunAt(r: Evening, long: number): { high: number; flat: number } {
  if (r.phase !== 'back') return { high: (HIGH * r.left) / (long * 60), flat: 0 }
  const { t } = r
  const i = HOPS.findIndex((h) => t < h.to), h = HOPS[i]
  if (!h) return { high: HIGH, flat: 0 }
  if (t < h.from) {
    // Pressed onto the sea.
    const was = HOPS[i - 1]?.to ?? 2, u = clamp((t - was) / (h.from - was)), k = Math.sin(Math.PI * Math.min(1, u * 1.1) * 0.5 + (u > 0.9 ? 0.2 : 0))
    return { high: mix(i ? TOUCH : 0, TOUCH - 3.4 * h.flat, k), flat: h.flat * k }
  }
  const u = (t - h.from) / (h.to - h.from), low = TOUCH - 3.4 * h.flat
  const flat = h.flat * (1 - ease(u * 5)) - 0.45 * h.flat * Math.sin(Math.PI * clamp(u * 2.4))
  // The last time it goes to its place and stays.
  if (!h.high) return { high: mix(low, HIGH, ease(u)) + 1.6 * Math.sin(Math.PI * u), flat }
  return { high: mix(low, TOUCH, u) + 4 * h.high * u * (1 - u), flat }
}
/** The last time the sea threw it up: which, and how many ticks ago. */
export function threw(r: Evening): { i: number; ago: number } | null {
  if (r.phase !== 'back') return null
  const i = HOPS.filter((h) => r.t >= h.from).length - 1
  return i < 0 ? null : { i, ago: r.t - HOPS[i]!.from }
}
const towards = (high: number): V3 => {
  const a = (high * Math.PI) / 180
  return [Math.cos(a) * Math.cos(NORTH), Math.sin(a), -Math.cos(a) * Math.sin(NORTH)]
}
/** Where one sees it touch the sea from a point. */
const FAR = 290
export const seaAt = (eye: V3): V3 => {
  const d = towards(0)
  return [eye[0] + d[0] * FAR, 0, eye[2] + d[2] * FAR]
}

const TOP: V3 = [0.42, 0.36, 0.78], LOW: V3 = [1, 0.62, 0.36], LATE = { top: [0.29, 0.2, 0.6] as V3, low: [1, 0.44, 0.3] as V3 }
export function light(r: Evening, long: number): Look {
  const { high, flat } = sunAt(r, long)
  const late = ease(1 - clamp(high / (HIGH * 0.7)))
  return { weather: { disc: towards(high), flat, top: mix3(TOP, LATE.top, late), low: mix3(LOW, LATE.low, late) } }
}

/** A ring of water runs out from where it has hit, and drops fly up as high as houses. */
export function drawSplash(sink: Sink, r: Evening, eye: V3): void {
  const it = threw(r)
  if (!it || it.ago > 54) return
  const { flat } = HOPS[it.i]!, o = seaAt(eye), u = it.ago / 54, side: V3 = [Math.sin(NORTH), 0, Math.cos(NORTH)]
  for (let i = 0; i < 26; i++) {
    const k = i - 12.5, fly = 1 - Math.abs(k) / 26 + ((i * 7) % 5) * 0.12, s = it.ago / 60
    const y = (76 * s - 62 * s * s) * fly * flat, x = k * (2.4 + 3.4 * u)
    if (y < 0) continue
    const size = (2.6 + ((i * 13) % 5) * 0.9) * flat * (1 - u * 0.6)
    puff(sink, turned([o[0] + side[0] * x, y, o[2] + side[2] * x], i), [size, size * 1.25, size], white, 7, STUFF.flat)
  }
  // Two rings, seen flat from here.
  for (const late of [0, 0.22]) {
    const v = clamp((u - late) / 0.7)
    if (!v || v >= 1) continue
    const wide = 40 + 130 * ease(v), high = 2.4 * (1 - v) * flat
    for (const k of [-1, 1]) {
      const p = (a: number, y: number): V3 => [o[0] + side[0] * a * k, y, o[2] + side[2] * a * k]
      sink.quad(p(wide * 0.55, 0.3), p(wide, 0.3), p(wide, 0.3 + high * 0.3), p(wide * 0.55, 0.3 + high), [-1, 0, 0], white, STUFF.flat)
    }
  }
}
