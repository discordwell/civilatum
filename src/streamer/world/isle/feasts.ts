import { add, hex, turned, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { at, block, puff } from '../../roll/props/kit'
import { INK, write } from '../signs'
import { STUFF, type State } from '../types'
import type { LiftMe } from './lift'

// Somebody is where he wanted to be: for four seconds that is a feast, and each has his own. Grandma's chair, the cones and the dummy's carton are where they live (places/); here is what the
// others had not had: the jelly was gone, and stood on the mountain; the duckling was gone, and stood behind its mother; the pigeon walked off.

/** Seconds of it. The wheel stands still as long (HALT, isle/eyes.ts). */
export const FEAST = 4
/** Seconds since he got off, or null when that is over, or was in an earlier playtest. */
export function feastOf(me: LiftMe, s: State): number | null {
  const t = (s.tick - me.since) / 60
  return me.does === 'there' && me.got !== undefined && t < FEAST ? t : null
}
const ease = (u: number): number => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k) }

// ---- the jelly: it sees the light over it, makes itself long, makes itself flat, and is off

/** When it has seen it, when it ducks, when it leaves and when it is there. */
const LEAPS = { sees: 0.35, ducks: 1, goes: 1.35, there: 2.75 }
/** `squash` as for `jelly`; `flies` 0 to 1 on its way from the gate up to the light. */
export function leapsUp(t: number, from: V3, to: V3): { at: V3; squash: number; flies: number } {
  const { sees, ducks, goes, there } = LEAPS
  if (t < goes) return { at: from, flies: 0, squash: t < sees ? 0.4 * Math.exp(-t * 9) * Math.cos(t * 26) : t < ducks ? -0.34 * ease((t - sees) / 0.4) : 0.52 * ease((t - ducks) / 0.22) - 0.34 * (1 - ease((t - ducks) / 0.1)) }
  const u = Math.min(1, (t - goes) / (there - goes)), k = 1 - (1 - u) ** 1.7, left = t - there
  return {
    at: [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * k + 7 * 4 * u * (1 - u), from[2] + (to[2] - from[2]) * u], flies: u,
    squash: u < 1 ? -0.4 * (1 - u * 0.5) : 0.6 * Math.exp(-left * 4) * Math.cos(left * 17),
  }
}
const GLOWS = hex(0x5cf08a)
/** Behind it, wherever it was a moment before. */
export function trail(s: Sink, t: number, from: V3, to: V3): void {
  for (let i = 1; i < 16; i++) {
    const was = t - i * 0.055
    if (was < LEAPS.goes || was > LEAPS.there) continue
    const p = leapsUp(was, from, to).at, r = 0.62 * (1 - i / 16) * (1 - Math.max(0, t - LEAPS.there) * 1.4)
    if (r > 0.04) puff(s, turned([p[0] + Math.sin(i * 7) * 0.5, p[1] + 0.8 + Math.sin(i * 11) * 0.4, p[2] + Math.cos(i * 5) * 0.5], 0), [r, r, r], GLOWS, 9, STUFF.glow)
  }
}
export const LANDED = LEAPS.there

// ---- the duckling: its mother throws it up into the air, and once more, and counts

/** Seconds of a throw, and how high each is; then it hops to its place behind her. */
const THROW = 0.72, HIGH = [2.4, 3.4, 4.6, 1.5] as const
/** How high over her head it is, how far round, which throw it is; and `home` 0 to 1 on its way to its place. */
export function thrownUp(t: number): { up: number; turn: number; n: number; home: number } {
  const n = Math.min(HIGH.length - 1, Math.floor(t / THROW)), u = t / THROW - n
  if (u >= 1) return { up: 0, turn: 0, n: HIGH.length, home: ease((t - THROW * HIGH.length) / 0.5) }
  return { up: HIGH[n]! * 4 * u * (1 - u), turn: n % 2 ? u * Math.PI * 2 : 0, n, home: 0 }
}
/** So many of them she has again: a card on a stick, that comes out of the ground beside her. */
export function counted(s: Sink, foot: V3, yaw: number, n: number, of: number, t: number): void {
  const up = ease(t / 0.3) * ease((FEAST - t) / 0.3)
  if (up < 0.02) return
  const f = turned([foot[0], foot[1] - 2.9 * (1 - up), foot[2]], yaw, 0, 0.05 * Math.sin(t * 9) * Math.exp(-t)), k = 1 + 0.25 * Math.exp(-Math.max(0, t - 1.45) * 7) * +(t > 1.45)
  block(s, at(f, [0, 1.1, 0]), [0.06, 1.1, 0.06], hex(0xb98552), 0.02, STUFF.wood)
  block(s, at(f, [0.06, 2.6, 0]), [0.05, 0.62 * k, 1.02 * k], hex(0xfffaf0), 0.04, STUFF.card)
  const g = at(f, [0.13, 2.6, 0])
  // The new one is added while one looks on.
  write(s, { o: g.o, x: [-g.z[0], -g.z[1], -g.z[2]], y: g.y, z: g.x }, `${t > 1.45 ? n : n - 1} of ${of}`, { high: 0.72 * k, wide: 1.9, middle: true, colour: INK, fat: 0.9, seed: n })
}

// ---- the ox: he lands on his belly among the daisies, and rolls in them like a dog

/** `flat`: his legs are out; `roll`: how far he has turned over, in radians; `kicks` 0 to 1. */
export function rollsAbout(t: number): { flat: number; roll: number; kicks: number } {
  const over = ease((t - 0.75) / 0.4) - ease((t - 3.25) / 0.4)
  return { flat: t < 0.6 || over > 0.05 ? 1 : 0, roll: over * Math.PI + (over > 0.9 ? 0.42 * Math.sin((t - 1.1) * 8.5) : 0), kicks: over }
}
const PETAL = hex(0xfffaf0), YOLK = hex(0xffbd17)
/** Petals, out of the grass he rolls in: a gust of them when he lands, and then as long as he goes on. */
export function petals(s: Sink, o: V3, t: number, seed: number): void {
  for (let i = 0; i < 64; i++) {
    const r = (k: number): number => { const v = Math.sin(i * 91.7 + k * 47.3 + seed) * 43758.5; return v - Math.floor(v) }
    const from = i < 24 ? 0.02 : 1 + (i - 24) * 0.055, u = (t - from) / (1.1 + r(1) * 0.7)
    if (u <= 0 || u >= 1) continue
    const a = r(2) * 6.2832, d = 0.9 + (1.6 + r(3) * 2.6) * u, y = 0.3 + (4.2 + r(4) * 3.6) * u - 6 * u * u + 0.2, k = 0.2 * Math.min(1, (1 - u) * 4)
    if (y < 0) continue
    const f = turned([o[0] + Math.cos(a) * d + Math.sin(u * 9 + i) * 0.25, o[1] + y, o[2] + Math.sin(a) * d], a + u * 7 * r(5), Math.sin(u * 11 + i) * 1.1, u * 5)
    puff(s, f, [k, k * 0.12, k * 0.48], i % 9 ? PETAL : YOLK, 6)
  }
}

// ---- the pigeon: the ground

/** Flat on it, its wings round as much of it as it can hold; it kisses it, and gets up. `lies`, `nods` and `wings` are 0 to 1. */
export function hugs(t: number): { lies: number; nods: number; wings: number } {
  const lies = ease(t / 0.35) * ease((3.3 - t) / 0.4), kiss = (t - 0.8) / 0.62
  return { lies, nods: lies * (kiss > 0 && kiss < 3 ? Math.sin((kiss % 1) * Math.PI) : 0), wings: lies * (0.75 + 0.15 * Math.sin(t * 11) * Math.exp(-t)) }
}
/** What grows round it at each kiss. */
export const blooms = (t: number, i: number): number => ease((t - 1.05 - Math.floor(i / 4) * 0.62 - (i % 4) * 0.06) / 0.25)
export const around = (i: number): V3 => { const a = i * 2.4 + 0.5, r = 1.05 + 0.5 * ((i * 7) % 5) / 5; return add([0, 0, 0], [Math.cos(a) * r, 0, Math.sin(a) * r], 1) }
