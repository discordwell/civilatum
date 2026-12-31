import { hex, type RGB, type V3 } from '../deadwatch/ending/mesh'
import { along } from './arcs'
import { courseOf, floor } from './course'
import { clamp, ease, mix } from './math'
import { point } from './model'
import { T } from './tuning'
import type { Course, Fall, State } from './types'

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
  { x: 0, ahead: 88, high: 30, glow: [1.24, 0.98, 0.7], shade: [0.46, 0.56, 0.88], top: hex(0x2c5cae), low: hex(0xffdcb6), haze: [60, 430], clouds: 0.5 },
  { x: 26, ahead: 92, high: 31, glow: [1.24, 0.98, 0.7], shade: [0.46, 0.56, 0.88], top: hex(0x2c5cae), low: hex(0xffdcb6), haze: [60, 430], clouds: 0.5 },
  // The trail: morning on the prairie, the sun in one's face.
  { x: 38, ahead: 108, high: 31, glow: [1.3, 1.02, 0.68], shade: [0.56, 0.6, 0.78], top: hex(0x2a78c8), low: hex(0xffeec6), haze: [60, 440], clouds: 0.6 },
  { x: 66, ahead: 104, high: 36, glow: [1.28, 1.04, 0.72], shade: [0.56, 0.62, 0.84], top: hex(0x2478cc), low: hex(0xfbf0d2), haze: [60, 440], clouds: 0.6 },
  // The road: noon, hot.
  { x: 80, ahead: 80, high: 47, glow: [1.24, 1.12, 0.9], shade: [0.6, 0.72, 0.98], top: hex(0x1f74d2), low: hex(0xe4f3f6), haze: [80, 480], clouds: 0.7 },
  { x: 114, ahead: 80, high: 42, glow: [1.26, 1.08, 0.82], shade: [0.6, 0.7, 0.96], top: hex(0x216fc8), low: hex(0xf2ecdc), haze: [80, 480], clouds: 0.7 },
  // The ramps: sunset, and he goes into it.
  { x: 128, ahead: 112, high: 25, glow: [1.36, 0.86, 0.55], shade: [0.54, 0.48, 0.9], top: hex(0x3a3390), low: hex(0xffb67a), haze: [60, 440], clouds: 0.6 },
  { x: 176, ahead: 112, high: 21, glow: [1.36, 0.78, 0.5], shade: [0.5, 0.44, 0.88], top: hex(0x2f2a80), low: hex(0xffa06a), haze: [60, 440], clouds: 0.6 },
  // The family: a summer evening, late.
  { x: 190, ahead: 96, high: 27, glow: [1.2, 0.88, 0.72], shade: [0.5, 0.54, 0.94], top: hex(0x2f4796), low: hex(0xffd0aa), haze: [70, 460], clouds: 0.6 },
  { x: 208, ahead: 96, high: 27, glow: [1.1, 0.84, 0.74], shade: [0.48, 0.52, 0.88], top: hex(0x31407e), low: hex(0xeebdaa), haze: [70, 440], clouds: 0.8 },
  // The storm.
  { x: 219, ahead: 110, high: 34, glow: [0.7, 0.66, 0.9], shade: [0.38, 0.4, 0.72], top: hex(0x1d1c44), low: hex(0x7f80ae), haze: [40, 300], clouds: 1, rain: 0.11 },
  { x: 233, ahead: 110, high: 30, glow: [0.78, 0.7, 0.86], shade: [0.4, 0.42, 0.74], top: hex(0x1f2050), low: hex(0xa08eb0), haze: [40, 320], clouds: 1, rain: 0.11 },
  // The boards: it has cleared, the sun is all but gone, and what is lit now is the button.
  { x: 243, ahead: 122, high: 14, glow: [1.12, 0.72, 0.52], shade: [0.42, 0.46, 0.88], top: hex(0x101a58), low: hex(0xf7ae8c), haze: [80, 540], clouds: 0.7 },
  { x: 258, ahead: 124, high: 10, glow: [0.94, 0.58, 0.46], shade: [0.38, 0.42, 0.86], top: hex(0x0a1248), low: hex(0xe89482), haze: [80, 540], clouds: 0.7 },
]

/** All that an hour is as one row of numbers, so that two can be mixed. */
const row = (h: Hour): number[] => [h.ahead, h.high, h.clouds, h.rain ?? 0, ...h.haze, ...h.glow, ...h.shade, ...h.top, ...h.low]
const mixed = (a: readonly number[], b: readonly number[], u: number): number[] => a.map((v, i) => mix(v, b[i], u))
const ROWS = HOURS.map(row)
function hour(x: number): number[] {
  const i = Math.max(1, HOURS.findIndex((h) => h.x > x) === -1 ? HOURS.length - 1 : HOURS.findIndex((h) => h.x > x))
  return mixed(ROWS[i - 1], ROWS[i], ease(clamp((x - HOURS[i - 1].x) / (HOURS[i].x - HOURS[i - 1].x))))
}
/** The button is down, and the sun comes round to where one sees his face. */
const DAWN = row({ x: 0, ahead: 52, high: 24, glow: [1.12, 0.8, 0.56], shade: [0.46, 0.47, 0.84], top: hex(0x22307e), low: hex(0xffbe92), haze: [80, 540], clouds: 0.7 })

/** Where the way is as high as this. */
function levelAt(c: Course, up: number): number {
  let [a, b] = [0, c.long]
  for (let i = 0; i < 18; i++) {
    const m = (a + b) / 2
    if (c.shape.rise(m) < up) a = m
    else b = m
  }
  return (a + b) / 2
}
/** Seconds before and after over which a change of the light is spread in a fall. */
const SOFT = 0.3
/** How far down the day he is `t` seconds into a fall, in metres of the way. Down one turn or less it is the same hour still, for he is up again in a moment; a long way he falls through
 * all of them to where he is caught. Whatever throws him about from there on is no later and no earlier. */
function falls(c: Course, f: Fall, t: number): number {
  if (f.kind === 'up') return mix(f.from, f.to, ease(t / f.seat))
  return mix(f.from, Math.min(f.from, levelAt(c, along(f.mouse, Math.min(t, f.hit)).up)), ease((f.deep - 7) / 4) * ease(t / 0.4))
}
/** The light in a fall: by the time he rolls again it is that of the place where he does, and it goes there straight and not through the hours between. */
function light(c: Course, f: Fall): number[] {
  const wide = Math.max(0, Math.min(SOFT, f.time, f.last - f.time)), sum = new Array(ROWS[0].length).fill(0) as number[]
  for (const k of [-1, -0.5, 0, 0.5, 1]) {
    const t = f.time + k * wide
    mixed(hour(falls(c, f, t)), hour(f.to), f.kind === 'up' ? 0 : ease((t - f.hit) / (f.last - f.hit))).forEach((v, i) => { sum[i] += v / 5 })
  }
  return sum
}

/** How bright the lightning is now: with the blow of a gust (heap/storm.ts). */
const flash = ({ gust, tick }: State): number => {
  if (!gust) return 0
  const u = (tick - gust.tick) / 60 - T.gust.warn
  return ease((u + 0.1) / 0.08) * (1 - ease(u / 0.5)) * (0.75 + 0.25 * Math.cos(u * 50))
}
/** The one lamp there is to be seen from here, in the climb's own heights: a lantern in the tent, the lightning under the cloud, and the button on the top. */
export function lampAt(s: State, lit: boolean): { at: V3; hue: RGB; reach: number } | null {
  const c = courseOf(s), x = s.fall ? falls(c, s.fall, s.fall.time) : s.x
  if (x > 184 && x < 206) {
    const flicker = 1 + 0.05 * Math.sin(s.tick * 0.31) + 0.04 * Math.sin(s.tick * 0.83)
    const k = ease((x - 184) / 5) * ease((206 - x) / 5) * flicker
    return { at: point(c, 193, floor(c, 193) + 0.8, -4.2), hue: [5.5 * k, 2.9 * k, 0.9 * k], reach: 9 }
  }
  const bolt = flash(s)
  if (bolt > 0.01) return { at: point(c, x, floor(c, x) + 6.4, 1.6), hue: [5 * bolt, 5.4 * bolt, 8 * bolt], reach: 17 }
  if (!lit || x < 226) return null
  const beat = 1 + 0.12 * Math.sin(s.tick / 19), k = ease((x - 226) / 14) * beat
  // As he presses it, it lights what it lies on and hardly him: his face has the sun by then.
  const under = 1 - 0.72 * risen(s)
  return { at: point(c, 257.1, floor(c, 257.1) + 1.7), hue: [0.6 * k * under, 3.9 * k * under, 1.3 * k * under], reach: 13 }
}

/** The light at this place of the way, as Look.weather wants it. With the whole Heap in the picture (`far`, Shot.far) the sun comes round to our side of it. `from`: it is seen from this
 * bearing and stands still there, for an eye that does not go round with him (a film's). */
export function hourAt(s: State, far = 0, from?: number) {
  const c = courseOf(s), f = s.fall
  const turn = from ?? (f ? mix(c.shape.bearing(f.from), along(f.mouse, f.time).turn, ease(f.time / 0.3)) : c.shape.bearing(s.x))
  // Nor does an hour go by for it while he falls and is up again.
  const now = f && from !== undefined ? mixed(hour(f.from), hour(f.to), ease((f.time - f.hit) / (f.last - f.hit))) : f ? light(c, f) : hour(s.x)
  const [ahead, high, clouds, rain, near, haze, ...rest] = s.goal && c.id === 'full' ? mixed(now, DAWN, risen(s)) : now
  const [glow, shade, top, low] = [0, 3, 6, 9].map((i) => rest.slice(i, i + 3) as unknown as RGB)
  const round = turn + (mix(ahead, 38, far) * Math.PI) / 180
  const sun: V3 = [Math.sin(round), Math.tan((high * Math.PI) / 180), Math.cos(round)]
  const bolt = flash(s)
  return { sun, glow, shade: shade.map((k, i) => k * (1 + bolt * (0.5 + 0.12 * i))) as unknown as RGB, top, low, clouds, haze: [near, haze] as const, rain }
}
/** How far that sun has come. */
const risen = (s: State): number => (s.goal ? ease(((s.tick - s.goalTick!) / 60 - 0.15) / 1.2) : 0)
