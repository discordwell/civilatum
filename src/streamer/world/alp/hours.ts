import { clamp, mix } from '../land/noise'
import type { Hour, RGB, V3, Weather } from '../types'

// The hours of the alp: one number, from 0, as the sun comes up out of the clouds, to 1, the middle of the night. The game says which it is (`Look.hour`), the painter lights everything by it. It may rest anywhere, but composed
// are the four of HOURS. In each of them there is one warm thing and one cold.

export const HOURS = { sunrise: 0, morning: 0.35, evening: 0.7, night: 1 } as const

/** What the painter's own sky, clouds and peaks want to know of an hour, beside its `Weather` (draw/alp/block.ts). */
export interface AlpAir {
  /** Whatever is lit up there, as light: the peaks by the sun and by the sky, the crests of the clouds and their hollows. */
  peak: RGB; peakSky: RGB; /** What stands over the peaks (clouds.ts). */ heap: RGB; crest: RGB; hollow: RGB; deep: RGB
  /** Which sun the air is lit by: how high it stands for the colours of the sky, how bright all of that is, and what somebody who paints takes out of it or puts in. */
  airy: number; bright: number; tint: RGB; full: number
  /** How much of the shadow of the earth lies on the air opposite the sun. */
  belt: number
  /** Towards the sun one sees, or the moon. */
  disc: V3
  /** How the air glows round it, and how strongly; how much of the far is lost in it. */
  flare: RGB; glare: number; haze: number
  /** How much of the glow round the sun turns to rose, farther out: by day none, or half of the blue is violet. */
  rose: number
  /** So far up the peaks lie in the shadow of the earth: tangent of the height at which their light begins. */
  dusk: number
  stars: number; cirrus: number
  /** How much mist lies in the hollows of the pasture, and how much comes up over the edge. */
  mist: number; wisps: number
}
interface Key extends Omit<AlpAir, 'disc'> { at: number; /** Where the light comes from, in degrees: from the east over the south, and over the horizon. */ round: number; high: number; /** Where one sees what it comes from, if that is lower. */ seen?: number
  night: number; light: Omit<Weather, 'sun' | 'haze' | 'rain'>; far: readonly [number, number]; mood: NonNullable<Hour['mood']> }

const DAY: readonly Key[] = [
  // The sun has just come out of the clouds: gold on every edge, and blue wherever it does not get to.
  { at: 0, round: 38, high: 12.5, seen: 5.2, night: 0, light: { top: [0.3, 0.45, 0.72], low: [0.98, 0.82, 0.66], glow: [1.24, 0.97, 0.67], shade: [0.7, 0.77, 0.98], clouds: 0.3 }, far: [160, 2600], mood: { sun: 1.75, film: 0.62, gold: 0, dust: 1.3 },
    belt: 0.25, airy: 1.5, bright: 15.5, tint: [1.3, 0.9, 0.82], full: 1.6, flare: [5.4, 2, 0.62], peak: [4.6, 2.2, 0.95], peakSky: [0.3, 0.42, 0.74], heap: [4.6, 2.2, 0.95], crest: [3.1, 1.75, 0.8], hollow: [0.4, 0.42, 0.76], deep: [0.17, 0.22, 0.42], glare: 0.62, haze: 1, rose: 1, dusk: 0, stars: 0, cirrus: 0.7, mist: 0.6, wisps: 1 },
  { at: 0.13, round: 41, high: 13.5, seen: 13, night: 0, light: { top: [0.26, 0.5, 0.8], low: [0.94, 0.9, 0.84], glow: [1.14, 1.03, 0.86], shade: [0.6, 0.68, 0.88], clouds: 0.3 }, far: [130, 1000], mood: { sun: 1.85, film: 0.58, gold: 0, dust: 1 },
    belt: 0, airy: 12, bright: 17.4, tint: [1.02, 0.99, 1.01], full: 1.24, flare: [2.7, 2.1, 1.4], peak: [2.9, 2.3, 1.7], peakSky: [0.3, 0.46, 0.86], heap: [3.3, 2.75, 2.1], crest: [3.1, 2.7, 2.15], hollow: [0.42, 0.53, 0.84], deep: [0.2, 0.29, 0.54], glare: 0.6, haze: 0.7, rose: 0.7, dusk: 0, stars: 0, cirrus: 0.5, mist: 0.3, wisps: 0.7 },
  // The blue day, which is most of the play, and nearly all of it in its first hour. The ways run to the north, and from there east: a sun in the south stood right behind the lens on every one of them, and high, so the path was a biscuit. It stays
  // where it has come up, low in the east, and comes across all of them, warm, with soft shade beside it; and between him and the wood there is air (an art director, 2027-01-01).
  { at: 0.35, round: 40, high: 24, seen: 24, night: 0, light: { top: [0.2, 0.47, 0.84], low: [0.82, 0.91, 0.98], glow: [1.16, 1.01, 0.87], shade: [0.6, 0.66, 0.79], clouds: 0.3 }, far: [190, 2500], mood: { sun: 2.3, film: 0.58, gold: 0, dust: 0.4 },
    belt: 0, airy: 40, bright: 15.2, tint: [1, 1, 1], full: 1.28, flare: [2.4, 2.3, 2.1], peak: [2.7, 2.55, 2.3], peakSky: [0.28, 0.48, 0.95], heap: [3.9, 3.8, 3.6], crest: [3.9, 3.8, 3.6], hollow: [0.44, 0.6, 0.94], deep: [0.16, 0.25, 0.5], glare: 0.25, haze: 0.6, rose: 0, dusk: 0, stars: 0, cirrus: 0.45, mist: 0, wisps: 0.4 },
  // And then over the south, quickly, for there it would stand behind him once more.
  { at: 0.45, round: 150, high: 26, seen: 26, night: 0, light: { top: [0.2, 0.47, 0.84], low: [0.82, 0.91, 0.98], glow: [1.16, 1.01, 0.87], shade: [0.6, 0.66, 0.79], clouds: 0.3 }, far: [190, 2500], mood: { sun: 2.3, film: 0.58, gold: 0, dust: 0.4 },
    belt: 0, airy: 40, bright: 15.2, tint: [1, 1, 1], full: 1.28, flare: [2.4, 2.3, 2.1], peak: [2.7, 2.55, 2.3], peakSky: [0.28, 0.48, 0.95], heap: [3.9, 3.8, 3.6], crest: [3.9, 3.8, 3.6], hollow: [0.44, 0.6, 0.94], deep: [0.16, 0.25, 0.5], glare: 0.25, haze: 0.6, rose: 0, dusk: 0, stars: 0, cirrus: 0.45, mist: 0, wisps: 0.4 },
  { at: 0.56, round: 176, high: 18.5, seen: 11, night: 0, light: { top: [0.26, 0.45, 0.76], low: [0.98, 0.86, 0.7], glow: [1.24, 0.96, 0.66], shade: [0.7, 0.73, 0.96], clouds: 0.35 }, far: [220, 3200], mood: { sun: 1.8, film: 0.6, gold: 0, dust: 1.2 },
    belt: 0, airy: 6, bright: 20, tint: [1.05, 0.95, 0.95], full: 1.25, flare: [3.2, 2, 1], peak: [3.2, 2.1, 1.2], peakSky: [0.3, 0.42, 0.78], heap: [3.9, 2.55, 1.5], crest: [2.9, 2.05, 1.3], hollow: [0.44, 0.5, 0.78], deep: [0.19, 0.24, 0.45], glare: 0.8, haze: 0.8, rose: 0.6, dusk: 0, stars: 0, cirrus: 0.8, mist: 0.1, wisps: 0.5 },
  { at: 0.635, round: 200, high: 10, seen: 1.6, night: 0, light: { top: [0.3, 0.36, 0.62], low: [0.98, 0.66, 0.46], glow: [1.16, 0.72, 0.46], shade: [0.62, 0.62, 0.88], clouds: 0.35 }, far: [180, 2800], mood: { sun: 1.5, film: 0.72, gold: 0, dust: 1 },
    belt: 0.5, airy: 0.6, bright: 25, tint: [1.02, 0.95, 1.02], full: 1.3, flare: [3.8, 1.75, 0.6], peak: [3.4, 1.35, 0.56], peakSky: [0.24, 0.3, 0.56], heap: [4.4, 1.85, 0.76], crest: [2.6, 1.2, 0.62], hollow: [0.25, 0.32, 0.62], deep: [0.095, 0.145, 0.35], glare: 0.9, haze: 0.9, rose: 0.9, dusk: 0.004, stars: 0, cirrus: 1, mist: 0.2, wisps: 0.5 },
  // It has gone, the pasture is blue, and only the peaks still see it.
  { at: 0.7, round: 206, high: 15, seen: -1.6, night: 0.12, light: { top: [0.26, 0.31, 0.56], low: [0.82, 0.55, 0.52], glow: [0.62, 0.5, 0.56], shade: [0.5, 0.53, 0.82], clouds: 0.35 }, far: [160, 2600], mood: { sun: 1.2, film: 0.92, gold: 0, dust: 0.5 },
    belt: 1, airy: -0.8, bright: 27, tint: [1.08, 0.88, 1], full: 1.35, flare: [1.6, 0.62, 0.3], peak: [4.6, 0.92, 0.3], peakSky: [0.17, 0.2, 0.42], heap: [4.4, 1.05, 0.42], crest: [0.44, 0.34, 0.45], hollow: [0.185, 0.25, 0.49], deep: [0.075, 0.115, 0.28], glare: 0.5, haze: 1, rose: 1, dusk: 0.035, stars: 0.08, cirrus: 1, mist: 0.5, wisps: 0.6 },
  { at: 0.83, round: 47, high: 20, seen: 13, night: 0.75,
    light: { top: [0.12, 0.16, 0.36], low: [0.36, 0.34, 0.5], glow: [0.64, 0.75, 0.94],
      shade: [0.21, 0.29, 0.5], clouds: 0.3 },
    far: [160, 2600], mood: { sun: 1, film: 1.05, gold: 0, dust: 0.25 },
    belt: 0.6, airy: -4.5, bright: 34, tint: [0.8, 0.9, 1.3], full: 1.1, flare: [0.5, 0.6, 0.85], peak: [0.2, 0.25, 0.4], peakSky: [0.06, 0.085, 0.19], heap: [0.15, 0.19, 0.32], crest: [0.24, 0.3, 0.48], hollow: [0.075, 0.1, 0.2], deep: [0.03, 0.045, 0.11], glare: 0.3, haze: 0.8, rose: 1, dusk: 0, stars: 0.7, cirrus: 0.4, mist: 0.6, wisps: 0.5 },
  // More stars than one has ever seen, and a moon that is enough to go by.
  // (It stands where the sun of the morning stood, so it comes across every way too, and at the title it is high on the left: opposite the red of the evening, as a full one does. From there it shines on him from the front as often as from behind: with the third more that it had had in the south-west that was a grey day.)
  { at: 1, round: 47, high: 22, seen: 19, night: 1,
    light: { top: [0.07, 0.1, 0.26], low: [0.2, 0.26, 0.46], glow: [0.76, 0.89, 1.12],
      shade: [0.185, 0.26, 0.46], clouds: 0.25 },
    far: [160, 2800], mood: { sun: 1.1, film: 1.05, gold: 0, dust: 0.25 },
    belt: 0, airy: -5.5, bright: 22, tint: [0.62, 0.85, 1.5], full: 1.1, flare: [0.6, 0.72, 1],
    peak: [0.3, 0.36, 0.48], peakSky: [0.04, 0.062, 0.15], heap: [0.24, 0.31, 0.5],
    crest: [0.47, 0.56, 0.72], hollow: [0.048, 0.075, 0.161], deep: [0.016, 0.028, 0.074],
    glare: 0.35, haze: 0.7, rose: 1, dusk: 0, stars: 1, cirrus: 0.25, mist: 0.6, wisps: 0.6 },
]
const mix3 = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
export const towards = (round: number, high: number): V3 => {
  const [a, b] = [(round * Math.PI) / 180, (high * Math.PI) / 180]
  return [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]
}
/** A third of a degree a step: a shadow that is drawn anew for less than that costs more than anybody sees. */
const step = (v: number): number => Math.round(v * 3) / 3
/** So far on the way from the red to the night the one has gone and the other comes up. On his way home the evening rests at 0.76: by then the moon has to lie beside the gold of the lanterns (it had come at 0.4, and there was none). At 0.7 itself
 * nothing of this is to be seen: there all of the light is still the evening's. */
const RISES = 0.25
/** Between which two hours that is, and how far; and from which of the two the light comes. The moon is not the sun: one goes, and then the other one stands there. */
function between(at: number): { a: Key; b: Key; u: number; from: Key; to: Key; dim: number } {
  const now = clamp(at), i = Math.max(1, DAY.findIndex((k) => k.at >= now)), [a, b] = [DAY[i - 1]!, DAY[i]!]
  const v = clamp((now - a.at) / (b.at - a.at)), u = v * v * (3 - 2 * v), turns = a.night < 0.5 && b.night > 0.5
  return { a, b, u, from: turns && v >= RISES ? b : a, to: turns && v < RISES ? a : b, dim: turns ? clamp(v < RISES ? (RISES - v) / (RISES * 0.9) : (v - RISES) / 0.3) : 1 }
}

export function lightAt(at: number): Hour {
  const { a, b, u, from, to, dim } = between(at), glow = mix3(a.light.glow, b.light.glow, u)
  return {
    at: clamp(at),
    light: {
      top: mix3(a.light.top, b.light.top, u), low: mix3(a.light.low, b.light.low, u), glow: [glow[0] * dim, glow[1] * dim, glow[2] * dim], shade: mix3(a.light.shade, b.light.shade, u),
      clouds: mix(a.light.clouds, b.light.clouds, u), haze: [mix(a.far[0], b.far[0], u), mix(a.far[1], b.far[1], u)],
      sun: towards(step(mix(from.round, to.round, u)), step(mix(from.high, to.high, u))), disc: towards(mix(from.round, to.round, u), mix(from.seen ?? from.high, to.seen ?? to.high, u)),
    },
    mood: Object.fromEntries(Object.keys(a.mood).map((k) => [k, mix(a.mood[k as 'sun']!, b.mood[k as 'sun']!, u)])),
    own: 0, night: mix(a.night, b.night, u),
  }
}

const NUMBERS = ['belt', 'airy', 'bright', 'full', 'glare', 'haze', 'rose', 'dusk', 'stars', 'cirrus', 'mist', 'wisps'] as const, LIGHTS = ['peak', 'peakSky', 'heap', 'crest', 'hollow', 'deep', 'tint', 'flare'] as const
export function airAt(at: number): AlpAir {
  const { a, b, u, from, to } = between(at), out: Record<string, unknown> = { disc: towards(mix(from.round, to.round, u), mix(from.seen ?? from.high, to.seen ?? to.high, u)) }
  for (const k of NUMBERS) out[k] = mix(a[k], b[k], u)
  for (const k of LIGHTS) out[k] = mix3(a[k], b[k], u)
  return out as unknown as AlpAir
}
/** What the night does beside its light, 0 to 1, and nothing of it before the red has gone (`night` is 0.12 there): how much of one it is (`moonlight` in the shaders); how much of its colour a thing loses by the moon, and how much he does; and
 * how damp the air is round a flame. */
export function nightAt(at: number): { much: number; things: number; he: number; damp: number } {
  const u = clamp((at - HOURS.evening) / 0.13), much = u * u * (3 - 2 * u)
  return { much, things: 0.56 * much, he: 0.22 * much, damp: much }
}
/** Which of the two a lamp is at an hour: 0 up to the red of the evening, where it lights as it always has (a cone from above, draw/cones.ts; and he has the lamp on his helmet), and right after that 1, a flame (draw/alp/lamps.ts). */
export const flameAt = (at: number): number => { const u = clamp((at - HOURS.evening) / 0.03); return u * u * (3 - 2 * u) }
/** The four suns whose shadows lie on the peaks for good (draw/alp/peaks.ts), and how much of each there is at an hour. */
export const SUNS: readonly V3[] = [towards(10, 15), towards(132, 38), towards(206, 5), towards(24, 30)]
export function sunsAt(at: number): [number, number, number, number] {
  // (As long as the sun is in the east it is the first one's.)
  const now = clamp(at), knots = [0.35, 0.45, 0.62, 1], i = Math.max(1, knots.findIndex((k) => k >= now)), u = clamp((now - knots[i - 1]!) / (knots[i]! - knots[i - 1]!)), out: [number, number, number, number] = [0, 0, 0, 0]
  // From the evening to the night it is the moon's as soon as the moon is what gives the light.
  const v = i === 3 ? (now >= 0.7 + RISES * 0.13 ? 1 : 0) : u * u * (3 - 2 * u)
  out[i - 1] = 1 - v
  out[i] = v
  return out
}
