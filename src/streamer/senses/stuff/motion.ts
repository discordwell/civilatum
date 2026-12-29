// What the things have in common in how they move.
import { clamp, n, n2 } from '../vtuber/kit'

/** 0 at `a`, 1 at `b`, smoothly. */
export const ease = (a: number, b: number, x: number): number => {
  const u = clamp((x - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
/** Up from 0 at `from`, 1 for a while, and down to 0 at `to`; `edge` seconds each way. */
export const swell = (from: number, to: number, x: number, edge = 0.15): number => Math.min(ease(from, from + edge, x), 1 - ease(to - edge, to, x))
/** A number from 0 to 1 for each whole `i`, the same every time. */
export const dice = (i: number, salt = 0): number => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}
/** What rings after a blow: it swings `hz` times a second and is gone after about `lasts`. */
export const ring = (age: number, hz: number, lasts: number): number => (age < 0 ? 0 : Math.exp((-4 * age) / lasts) * Math.sin(age * hz * 2 * Math.PI))
/** A bird holds its head still and then jerks it somewhere else: from one of its looks to the next, every `every` seconds. */
export function jerk(t: number, every: number, salt: number): number {
  const i = Math.floor(t / every)
  const u = ease(0, 0.11, t - i * every)
  return (dice(i - 1, salt) * (1 - u) + dice(i, salt) * u) * 2 - 1
}

/** SVG transforms about a moving joint. */
export const move = (x: number, y: number): string => `translate(${n(x)} ${n(y)})`
export const turn = (degrees: number, x = 0, y = 0): string => `rotate(${n(degrees)} ${x} ${y})`
export const size = (x: number, y = x): string => `scale(${n2(x)} ${n2(y)})`
