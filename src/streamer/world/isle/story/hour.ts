import { clamp, hex, smooth, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import type { Hour, State, Weather } from '../../types'

// The hour of the day: one number, from 0, the early morning, to 1, the next one. It moves with what he has done and not with a clock: a new place, the chase, the way up. From one
// hour to the next it glides in about a minute, and it stays only at one of HOURS: what lies between them is on the way. On the mountain it goes by how high he is, and whoever
// has fallen down it gets the light back that he had set out in.

/** What he has done has brought him so far. */
export const HOURS = { morning: 0, noon: 0.25, afternoon: 0.45, red: 0.62, night: 0.8, sunrise: 0.98, next: 1 } as const

export interface Day { now: number; /** The places he has been to since the first morning, the one he began in first. */ been: string[]; /** To which hour it goes on the mountain. */ to?: number; /** How often he had got away from the arrow before this day. */ won?: number; /** He has got away from it in this one: from then on it is night. */ night?: boolean }
export const morning = (): Day => ({ now: 0, been: [] })
/** The next playtest goes on in the same day. The arrow there knows nothing of a chase, so the day has to; one from before it did is a night if it looks like one. */
export const goesOn = ({ now = 0, been = [], night = now >= 0.7 }: Partial<Day> = {}): Day => ({ now, been: [...been], ...(night && { night }) })
/** So much of a day in a second: a minute from one hour to the next. */
const RUNS = 0.2 / 60
/** On to `goal`, or back to it, and the faster the farther that is. */
export const glide = (day: Day, goal: number, dt = 1 / 60): void => {
  const by = goal - day.now, most = dt * Math.max(RUNS, Math.abs(by) * 0.15)
  day.now += Math.abs(by) < most ? by : Math.sign(by) * most
}
/** The hour so far up the mountain, 0 to 1, for whoever set out at `from`: one of HOURS, and not the next one because of a hop. */
export function climbs(day: Day, from: number, up: number): number {
  const now = from + (HOURS.sunrise - from) * up, off = (h: number): number => Math.abs(h - now) - (h === day.to ? 0.03 : 0)
  return (day.to = Object.values(HOURS).filter((h) => h >= from && h < HOURS.next).reduce((a, b) => (off(b) < off(a) ? b : a)))
}

interface Key { at: number; /** Where the sun stands: degrees from the east over the south, and over the horizon. */ round: number; high: number; night: number; light: Omit<Weather, 'sun' | 'haze' | 'rain'>; haze: readonly [number, number]; mood: NonNullable<Hour['mood']>
  /** How much of a place's own colours is left in it. */ own: number }
const c = hex
/** The evening is gold to its end and never violet: violet is the light of Last Exit and of nowhere else. Between the evening and the morning the light comes from the moon. It takes over while neither of them throws a shadow. */
const DAY: readonly Key[] = [
  { at: 0, round: 17, high: 14, night: 0, own: 0.35, light: { top: c(0x4a9ce8), low: c(0xffe8cd), glow: [1.24, 1.03, 0.77], shade: [0.56, 0.64, 0.96], clouds: 0.5 }, haze: [60, 470], mood: { sun: 1.9, film: 0.6, gold: 0.22, dust: 1.5 } },
  { at: 0.25, round: 46, high: 34, night: 0, own: 1, light: { top: [0.24, 0.68, 0.96], low: [0.86, 0.95, 0.98], glow: [1.08, 1.02, 0.92], shade: [0.6, 0.62, 0.86], clouds: 0.4 }, haze: [90, 560], mood: { sun: 1.9, film: 0.56, gold: 0.12, dust: 1 } },
  { at: 0.45, round: 138, high: 23, night: 0, own: 0.8, light: { top: c(0x3a94e4), low: c(0xffeccb), glow: [1.16, 1, 0.8], shade: [0.58, 0.58, 0.88], clouds: 0.45 }, haze: [80, 520], mood: { sun: 1.9, film: 0.57, gold: 0.26, dust: 1.2 } },
  { at: 0.62, round: 188, high: 7, night: 0, own: 0.15, light: { top: c(0x4f86bd), low: c(0xffbf6a), glow: [1.42, 0.92, 0.5], shade: [0.54, 0.5, 0.62], clouds: 0.45 }, haze: [46, 420], mood: { sun: 1.9, film: 0.68, gold: 0.3, dust: 1.6 } },
  { at: 0.7, round: 194, high: 4.4, night: 0.3, own: 0, light: { top: c(0x2a4c80), low: c(0xf2a052), glow: [1.24, 0.7, 0.4], shade: [0.42, 0.44, 0.62], clouds: 0.45 }, haze: [50, 440], mood: { sun: 1.8, film: 0.78, gold: 0.2, dust: 1.2 } },
  { at: 0.78, round: -70, high: 38, night: 1, own: 0, light: { top: c(0x14163c), low: c(0x4a4e96), glow: [0.4, 0.5, 0.84], shade: [0.25, 0.27, 0.58], clouds: 0.35 }, haze: [60, 520], mood: { sun: 1.1, film: 0.92, gold: 0, dust: 0.4 } },
  { at: 0.88, round: -104, high: 32, night: 1, own: 0, light: { top: c(0x14163c), low: c(0x4a5c98), glow: [0.4, 0.5, 0.84], shade: [0.25, 0.27, 0.58], clouds: 0.35 }, haze: [60, 520], mood: { sun: 1.1, film: 0.92, gold: 0, dust: 0.4 } },
  { at: 0.93, round: 9, high: 4, night: 0.22, own: 0, light: { top: c(0x4d74c4), low: c(0xffc4b4), glow: [1.24, 0.78, 0.68], shade: [0.46, 0.5, 0.88], clouds: 0.45 }, haze: [46, 430], mood: { sun: 1.7, film: 0.76, gold: 0.16, dust: 1.4 } },
  { at: 0.97, round: 12, high: 6, night: 0, own: 0.1, light: { top: c(0x5b86d6), low: c(0xffc58e), glow: [1.34, 0.86, 0.58], shade: [0.54, 0.54, 0.88], clouds: 0.5 }, haze: [50, 440], mood: { sun: 1.8, film: 0.66, gold: 0.36, dust: 1.6 } },
]
const [first] = DAY as readonly [Key]
const ALL: readonly Key[] = [...DAY, { ...first, at: 1 }]
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mix3 = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const sunAt = (round: number, high: number): V3 => {
  const [a, b] = [(round * Math.PI) / 180, (high * Math.PI) / 180]
  return [Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)]
}
/** Half a degree a step: a shadow that is drawn anew for less than that costs more than anybody sees. */
const step = (v: number): number => Math.round(v * 3) / 3

export function lightAt(now: number): Hour {
  const i = Math.max(1, ALL.findIndex((k) => k.at > clamp(now, 0, 0.9999))), [a, b] = [ALL[i - 1]!, ALL[i]!]
  const v = clamp((now - a.at) / (b.at - a.at)), u = smooth(v)
  // The moon is not the sun: one goes under, and the other one stands there.
  const [from, to] = Math.abs(a.round - b.round) > 120 ? (v < 0.3 ? [a, a] : [b, b]) : a.night > 0.9 && b.night < 0.9 ? (v < 0.7 ? [a, a] : [b, b]) : [a, b]
  const dim = a.night < 0.9 && b.night > 0.9 ? clamp(Math.abs(v - 0.3) / 0.3) : a.night > 0.9 && b.night < 0.9 ? clamp(Math.abs(v - 0.7) / 0.3) : 1
  const glow = mix3(a.light.glow, b.light.glow, u)
  return {
    light: {
      top: mix3(a.light.top, b.light.top, u), low: mix3(a.light.low, b.light.low, u), glow: [glow[0] * dim, glow[1] * dim, glow[2] * dim], shade: mix3(a.light.shade, b.light.shade, u),
      clouds: mix(a.light.clouds, b.light.clouds, u), haze: [mix(a.haze[0], b.haze[0], u), mix(a.haze[1], b.haze[1], u)], sun: sunAt(step(mix(from.round, to.round, u)), step(mix(from.high, to.high, u))),
    },
    mood: Object.fromEntries(Object.keys(a.mood).map((k) => [k, mix(a.mood[k as 'sun']!, b.mood[k as 'sun']!, u)])),
    own: mix(a.own, b.own, u), night: mix(a.night, b.night, u),
  }
}

/** How far the switch on the cloud has got with it (places/coast/clouds.ts). */
const switched = (s: State): number => (s.cast['coast.sky'] as { dark?: number } | undefined)?.dark ?? 0
/**
 * How dark it is on the island, whose own night is `own`: State.night, and nobody else writes that there. For three want something of it: the hour; the switch on the
 * cloud, which makes a night of the day and at night a day; and the lamp (hats/works/light.ts), which makes it night as long as its cord is pulled.
 */
export const darkOf = (s: State, own: number): number => Math.max(own < 0.5 ? Math.max(own, switched(s)) : 1 - switched(s), s.gifts?.dark ?? 0)
/** The hour one sees: whoever presses the switch at night gets the noon. */
export const hourOf = (s: State, now: number): number => (switched(s) > 0.5 && lightAt(now).night >= 0.5 ? HOURS.noon : now)
