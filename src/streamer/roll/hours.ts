import { hex, type RGB, type V3 } from '../deadwatch/ending/mesh'
import { along } from './arcs'
import { courseOf } from './course'
import { clamp, ease, mix } from './math'
import type { State } from './types'

// The climb is one day. Each of the deleted games on the way has its own hour of it: from the first light at the bottom of the basket to the evening over
// its rim. The sun goes round with him, so that it always comes through the wires from where he is going.

interface Hour {
  /** From here on, in metres of the way. */
  x: number
  /** Where the sun stands: so far round the Heap ahead of him, and so high, in degrees. */
  ahead: number
  high: number
  glow: RGB
  shade: RGB
  top: RGB
  low: RGB
  /** Metres at which the air begins to pale things, and at which nothing is left. */
  haze: [number, number]
  clouds: number
  rain?: number
}
const HOURS: Hour[] = [
  // The plate: early, and down here still dark.
  { x: 0, ahead: 88, high: 30, glow: [1.24, 0.98, 0.68], shade: [0.46, 0.56, 0.86], top: hex(0x3f6fb8), low: hex(0xffd9ae), haze: [60, 420], clouds: 0.5 },
  { x: 26, ahead: 88, high: 32, glow: [1.24, 0.98, 0.68], shade: [0.46, 0.56, 0.86], top: hex(0x3f6fb8), low: hex(0xffd9ae), haze: [60, 420], clouds: 0.5 },
  // The trail: morning on the prairie.
  { x: 38, ahead: 92, high: 34, glow: [1.3, 1.02, 0.66], shade: [0.58, 0.6, 0.76], top: hex(0x4a9ad8), low: hex(0xffe6b0), haze: [60, 430], clouds: 0.5 },
  { x: 66, ahead: 92, high: 38, glow: [1.28, 1.04, 0.7], shade: [0.58, 0.64, 0.82], top: hex(0x3d94dc), low: hex(0xfbe9c0), haze: [60, 430], clouds: 0.5 },
  // The road: noon, hot.
  { x: 80, ahead: 80, high: 46, glow: [1.22, 1.1, 0.88], shade: [0.62, 0.72, 0.96], top: hex(0x2f8be0), low: hex(0xe6f0f0), haze: [70, 460], clouds: 0.6 },
  { x: 114, ahead: 80, high: 42, glow: [1.24, 1.06, 0.8], shade: [0.62, 0.7, 0.94], top: hex(0x2f86da), low: hex(0xf4e8d4), haze: [70, 460], clouds: 0.6 },
  // The ramps: sunset.
  { x: 128, ahead: 100, high: 26, glow: [1.36, 0.82, 0.5], shade: [0.6, 0.5, 0.86], top: hex(0x5a4aa6), low: hex(0xffb070), haze: [60, 430], clouds: 0.6 },
  { x: 176, ahead: 100, high: 22, glow: [1.36, 0.74, 0.46], shade: [0.58, 0.46, 0.84], top: hex(0x553c98), low: hex(0xff9a62), haze: [60, 430], clouds: 0.6 },
  // The family: a summer evening, late.
  { x: 190, ahead: 96, high: 28, glow: [1.24, 0.86, 0.68], shade: [0.58, 0.58, 0.92], top: hex(0x4c62b4), low: hex(0xffc9a0), haze: [70, 460], clouds: 0.6 },
  { x: 208, ahead: 96, high: 28, glow: [1.16, 0.84, 0.72], shade: [0.54, 0.54, 0.86], top: hex(0x47549a), low: hex(0xf2b8a2), haze: [70, 440], clouds: 0.7 },
  // The storm.
  { x: 219, ahead: 110, high: 34, glow: [0.72, 0.66, 0.86], shade: [0.42, 0.42, 0.72], top: hex(0x2e2c58), low: hex(0x8a86b0), haze: [40, 300], clouds: 1 },
  { x: 233, ahead: 110, high: 30, glow: [0.8, 0.7, 0.82], shade: [0.44, 0.44, 0.74], top: hex(0x2e2f62), low: hex(0xa890a8), haze: [40, 320], clouds: 1 },
  // The boards: it has cleared, and the evening is over all of it.
  { x: 243, ahead: 100, high: 22, glow: [1.3, 0.8, 0.5], shade: [0.5, 0.5, 0.86], top: hex(0x35418f), low: hex(0xffb27a), haze: [80, 520], clouds: 0.7 },
  { x: 258, ahead: 100, high: 20, glow: [1.3, 0.78, 0.5], shade: [0.46, 0.48, 0.86], top: hex(0x2c367f), low: hex(0xffa56e), haze: [80, 520], clouds: 0.7 },
]

/** Where he is along the way, also while he falls. */
export function whereabouts(s: State): number {
  const f = s.fall
  if (!f) return s.x
  const c = courseOf(s)
  const x = c.shape.xAt(along(f.mouse, f.time).turn)
  return mix(f.from, Number.isFinite(x) ? x : f.to, ease(f.time / 0.4))
}

/** The light at this place of the way, as Look.weather wants it. */
export function hourAt(s: State) {
  const x = whereabouts(s)
  const i = Math.max(1, HOURS.findIndex((h) => h.x > x) === -1 ? HOURS.length - 1 : HOURS.findIndex((h) => h.x > x))
  const [a, b] = [HOURS[i - 1], HOURS[i]]
  const u = ease(clamp((x - a.x) / (b.x - a.x)))
  const n = (k: 'ahead' | 'high' | 'clouds') => mix(a[k], b[k], u)
  const v = (k: 'glow' | 'shade' | 'top' | 'low'): RGB => [0, 1, 2].map((j) => mix(a[k][j], b[k][j], u)) as unknown as RGB
  const round = courseOf(s).shape.bearing(x) + (n('ahead') * Math.PI) / 180
  // The painter lets every sun sink to 0.46 of its height (draw/light.ts).
  const sun: V3 = [Math.sin(round), Math.tan((n('high') * Math.PI) / 180) / 0.46, Math.cos(round)]
  return { sun, glow: v('glow'), shade: v('shade'), top: v('top'), low: v('low'), clouds: n('clouds'),
    haze: [mix(a.haze[0], b.haze[0], u), mix(a.haze[1], b.haze[1], u)] as const, rain: mix(a.rain ?? 0, b.rain ?? 0, u) }
}
