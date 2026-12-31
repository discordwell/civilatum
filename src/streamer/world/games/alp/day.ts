import { clamp, hex, smooth, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import type { Hour, Weather } from '../../types'

// The day on the alp goes with what he has done: it is sunrise when he comes out of the cellar, and with each bell it is a little later; when all of them have rung the sun goes down. Nobody is ever late, for nothing moves while nothing happens.
// STAND-IN: the light of the hours is the job of `air` (alp/hours.ts); until that is here it is LIGHT below. `lightOf` is the only thing that has to go over to it.

/** Where it rests. From the night it goes on to NEXT, which is the sunrise again. */
export const DAY = { sunrise: 0, morning: 0.2, noon: 0.4, late: 0.6, glow: 0.8, night: 1 } as const
const NEXT = 1.2
export interface Day { now: number }

/** What it is after so many of the bells, 0 to 1: the morning from a quarter of them on, noon at the half, late light at three quarters, and with all of them the sun goes down. */
export const hourOf = (part: number): number => (part >= 1 ? DAY.glow : part >= 0.75 ? DAY.late : part >= 0.5 ? DAY.noon : part >= 0.25 ? DAY.morning : DAY.sunrise)
/** Of the day in a second: some forty seconds from one hour to the next. */
const RUNS = 0.2 / 40
/** On to that hour, never back: whoever wants it to be morning again lets it be night first. */
export function goesTo(day: Day, hour: number, quick = 1): void {
  const by = (hour - day.now + NEXT) % NEXT
  if (by < 1e-6 || by > NEXT / 2) return
  day.now = (day.now + Math.min(by, Math.max(RUNS, by * 0.06) * quick / 60)) % NEXT
}
/** Once the great bell has rung the days come and go by themselves, one in some twenty minutes. */
export const goesOn = (day: Day): void => void (day.now = (day.now + NEXT / (20 * 60 * 60)) % NEXT)

interface Key { at: number; /** Where the sun stands, or the moon: degrees from the east over the south, and over the horizon. */ round: number; high: number; night: number; light: Omit<Weather, 'sun' | 'haze' | 'rain'>; haze: readonly [number, number]; mood: NonNullable<Hour['mood']> }
const c = hex
const LIGHT: readonly Key[] = [
  { at: 0, round: 40, high: 15, night: 0, light: { top: c(0x3f86d8), low: c(0xffdcb4), glow: [1.28, 1.0, 0.7], shade: [0.5, 0.58, 0.9], clouds: 0.3 }, haze: [90, 760], mood: { sun: 2, film: 0.62, gold: 0.3, dust: 1.6 } },
  { at: 0.2, round: 54, high: 30, night: 0, light: { top: c(0x2f7fd6), low: c(0xf6ecd8), glow: [1.14, 1.02, 0.86], shade: [0.54, 0.6, 0.86], clouds: 0.35 }, haze: [120, 900], mood: { sun: 1.95, film: 0.57, gold: 0.14, dust: 1.1 } },
  { at: 0.4, round: 86, high: 48, night: 0, light: { top: c(0x2478d8), low: c(0xdfeef8), glow: [1.06, 1.03, 0.95], shade: [0.58, 0.63, 0.84], clouds: 0.45 }, haze: [150, 1000], mood: { sun: 1.9, film: 0.55, gold: 0.06, dust: 0.8 } },
  { at: 0.6, round: 140, high: 25, night: 0, light: { top: c(0x3a86d0), low: c(0xffe2b0), glow: [1.24, 1, 0.72], shade: [0.54, 0.56, 0.86], clouds: 0.4 }, haze: [110, 800], mood: { sun: 1.95, film: 0.58, gold: 0.3, dust: 1.4 } },
  { at: 0.8, round: 166, high: 7, night: 0.12, light: { top: c(0x34589c), low: c(0xff9a6a), glow: [1.4, 0.72, 0.46], shade: [0.42, 0.42, 0.72], clouds: 0.4 }, haze: [80, 680], mood: { sun: 1.9, film: 0.72, gold: 0.36, dust: 1.5 } },
  { at: 0.88, round: 171, high: 4, night: 0.45, light: { top: c(0x22386e), low: c(0xc87a80), glow: [0.9, 0.5, 0.46], shade: [0.32, 0.35, 0.62], clouds: 0.35 }, haze: [80, 660], mood: { sun: 1.5, film: 0.84, gold: 0.14, dust: 0.8 } },
  { at: 1, round: 64, high: 36, night: 1, light: { top: c(0x0e1434), low: c(0x3c4884), glow: [0.42, 0.52, 0.84], shade: [0.23, 0.27, 0.56], clouds: 0.25 }, haze: [90, 800], mood: { sun: 1.1, film: 0.94, gold: 0, dust: 0.3 } },
  { at: 1.12, round: 20, high: 5, night: 0.3, light: { top: c(0x4468b4), low: c(0xffb9a4), glow: [1.1, 0.72, 0.62], shade: [0.42, 0.48, 0.84], clouds: 0.3 }, haze: [80, 700], mood: { sun: 1.7, film: 0.78, gold: 0.18, dust: 1.2 } },
]
const ALL: readonly Key[] = [...LIGHT, { ...LIGHT[0]!, at: NEXT }]
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mix3 = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const sunAt = (round: number, high: number): V3 => { const [a, b] = [(round * Math.PI) / 180, (high * Math.PI) / 180]; return [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)] }
/** A third of a degree a step: a shadow that is drawn anew for less than that costs more than anybody sees. */
const step = (v: number): number => Math.round(v * 3) / 3

export function lightOf(now: number): Hour {
  const i = Math.max(1, ALL.findIndex((k) => k.at > clamp(now, 0, NEXT - 1e-4))), a = ALL[i - 1]!, b = ALL[i]!, v = clamp((now - a.at) / (b.at - a.at)), u = smooth(v)
  // The moon is not the sun: between evening and night, and between night and morning, one goes under and the other one stands there, and neither of them throws a shadow while they change.
  const over = Math.abs(a.round - b.round) > 40 && (a.night > 0.4 || b.night > 0.4), [from, to] = over ? (v < 0.5 ? [a, a] : [b, b]) : [a, b], dim = over ? clamp(Math.abs(v - 0.5) / 0.35) : 1
  const glow = mix3(a.light.glow, b.light.glow, u)
  return {
    light: {
      top: mix3(a.light.top, b.light.top, u), low: mix3(a.light.low, b.light.low, u), glow: [glow[0] * dim, glow[1] * dim, glow[2] * dim], shade: mix3(a.light.shade, b.light.shade, u), clouds: mix(a.light.clouds, b.light.clouds, u),
      haze: [mix(a.haze[0], b.haze[0], u), mix(a.haze[1], b.haze[1], u)], sun: sunAt(step(mix(from.round, to.round, u)), step(mix(from.high, to.high, u))),
    },
    mood: Object.fromEntries((Object.keys(a.mood) as (keyof typeof a.mood)[]).map((k) => [k, mix(a.mood[k]!, b.mood[k]!, u)])),
    own: 0, night: mix(a.night, b.night, u),
  }
}
