import type { Contact, Fall, Floor, Quat, State, V3, World } from '../types'
import { say } from './moments'
import { clamp } from './tuning'
import { along, cross, toQuat, unit } from './turns'

// How a fall ends says from how high it was, and nobody needs a number for that. From a metre or two there is a puff and he bounces on. From higher up he leaves the
// shape of a mouse in what is soft, goes through cardboard, hats and all, and on what is hard he is as flat as paper and has to peel himself off.

const SOFT: ReadonlySet<Floor> = new Set(['sand', 'wet', 'grass', 'dirt', 'mud', 'cloud', 'snow'])
const THIN: ReadonlySet<Floor> = new Set(['card', 'paper'])
/** Metres: from here on there is more than a puff, and through cardboard only from here on. */
export const HIGH = { shape: 3, hole: 5, all: 12 } as const

/** Ticks for which he lies there, by what became of him: from low down, and from very high. */
const LIES = { flat: [24, 44], shape: [18, 32], hole: [38, 46], puff: [0, 0] } as const
/** At the end of them he peels himself off, or comes up out of the hole. */
export const PEELS = { flat: 18, shape: 0, hole: 22, puff: 0 } as const

/** And then he looks at you for so many, before he goes for his wheel; not when he fell only just now. */
const SEES = 28
/** The tick at which he is round again, or out of it. */
export const outOf = (f: Fall): number => f.up - (f.again || !f.hit || f.hit.how === 'puff' ? 0 : SEES)

/** Ticks his helmet flies before it comes down beside him, rings, and rocks. */
export const CAP = 24
/** The tick at which it leaves him: a moment after he has gone over, or, from high up, when he hits the ground; far in the future as long as it sits on him. */
export function capOff(f: Fall): number {
  if (f.kind === 'splash' || f.caught || f.shot || f.hit?.how === 'hole') return 1e9
  return f.kind === 'drop' || f.kind === 'squash' || (f.hit && f.hit.how !== 'puff') ? f.hit?.tick ?? 1e9 : f.tick + 4
}
/** After a plain fall it goes straight up, and comes down on him where he sits or swims. From high up, or when he fell only just now, it lies beside him. */
export const falls = (f: Fall): boolean => (!f.again || f.wet) && !f.caught && !f.shot && f.kind !== 'thrown' && (!f.hit || f.hit.how === 'puff')
/** The tick at which he has it over his eyes; far in the future as long as nobody knows. */
export const capOn = (f: Fall): number => (falls(f) && f.still < 1e8 ? f.still + (f.wet ? 9 : 15) : 1e9)
/** So high over his head it goes, in so many ticks. */
const UP = { high: 2.1, ticks: 30 } as const
export const rises = (ticks: number): number => UP.high * (1 - (1 - clamp(ticks / UP.ticks)) ** 2)
/** How far it is on its way: up there half round, and the other half on its way down to him. */
export const capUp = (f: Fall, tick: number): number => clamp((Math.min(tick, f.still) - capOff(f)) / UP.ticks)
/** How high over the middle of him it is, in metres, as long as it is in the air; and nought, when he wears it or it lies there: for the lens, for it belongs into the picture (ride/compose.ts). */
export function capHigh(f: Fall, tick: number): number {
  const off = capOff(f), gone = tick - off
  if (gone < 0) return 0
  if (!falls(f)) return gone < CAP ? 0.5 + (f.hit && f.hit.how !== 'puff' && f.kind !== 'drop' ? rises(f.hit.tick - f.tick - 4) * (1 - gone / CAP) : 0) + 1.7 * Math.sin((Math.PI * gone) / CAP) : 0
  return tick < capOn(f) ? 0.75 + rises(Math.min(tick, f.still) - off) * (1 - clamp((tick - f.still) / (capOn(f) - f.still)) ** 2) : 0
}
/** What one hears of all that. */
export function rings(s: State, f: Fall): void {
  if (!f.wet && s.tick === (falls(f) ? capOn(f) : capOff(f) + CAP) && s.tick < f.up + 4) say(s, 'lid', 1, f.hit?.at ?? f.him.at)
  if (!f.hit || f.hit.how === 'puff') return
  if (f.hit.how === 'flat' && s.tick === outOf(f) - PEELS.flat) say(s, 'peel', 1, f.hit.at)
  if (f.hit.how !== 'shape' && s.tick === outOf(f) - 5) say(s, 'rounds', 1, f.hit.at)
}

const SAYS = { flat: 'pancake', shape: 'imprint', hole: 'through' } as const

/** Which way his head lies when he comes down: the way he was going; or, slipped off an edge, to the wall, for he is seen from out there. */
export const headway = (f: Fall): number => (f.slipped ? Math.atan2(f.slipped.out[1], -f.slipped.out[0]) : f.from.yaw)
/** On his back, his head the way `yaw` says. */
export function onBack(yaw: number, n: V3 = [0, 1, 0]): Quat {
  const a = along(yaw)
  const z = unit(cross(n, a))
  return toQuat({ x: n, y: cross(z, n), z })
}

/** What he turns to while he falls: from high up, on his back. Null as long as the ground is near and he has only just begun. */
export function lies(w: World, f: Fall, at: V3, v: V3): Quat | null {
  if (f.wet || f.still < 1e8 || v[1] > -6) return null
  const deep = at[1] - (w.solid.under(at[0], at[1], at[2])?.y ?? -99)
  // Once on his back he stays there until he is down.
  if (deep < 3.5 && f.from.at[1] - at[1] < 3) return null
  return onBack(headway(f))
}

/** He touches down for the first time. True when that was it, and he does not bounce. */
export function splats(w: World, s: State, f: Fall, c: Contact, into: number): boolean {
  // Off a cliff he had fallen two metres already when it was a fall (ride/leap.ts).
  const high = Math.max(f.from.at[1] - c.at[1] + (f.kind === 'drop' && !f.slipped ? 2.2 : 0), (into * into) / 54)
  const floor = c.floor
  const how = high < HIGH.shape || f.kind === 'squash' || f.kind === 'thrown' || f.kind === 'bonk' ? 'puff' : SOFT.has(floor) ? 'shape' : THIN.has(floor) && high > HIGH.hole ? 'hole' : 'flat'
  // The ground itself, not the edge of something on it.
  const g = w.solid.under(c.at[0], c.at[1] + 0.6, c.at[2])
  const n: V3 = g && Math.abs(g.y - c.at[1]) < 0.5 ? g.n : c.n
  f.hit = { tick: s.tick, high, how, at: c.at, n }
  if (how === 'puff') return false
  const u = clamp((high - HIGH.shape) / (HIGH.all - HIGH.shape)), [least, most] = LIES[how]
  const at: V3 = [c.at[0] + n[0] * 0.6, c.at[1] + n[1] * 0.6, c.at[2] + n[2] * 0.6]
  f.him = { at, q: onBack(headway(f), n), v: [0, 0, 0], w: [0, 0, 0] }
  f.still = s.tick
  f.up = s.tick + Math.round(least + (most - least) * u) + (f.again ? 0 : SEES)
  say(s, 'land', 3, at, clamp(0.45 + high / 24), 'him')
  say(s, SAYS[how], high > HIGH.all - 1 ? 4 : 3, c.at, clamp(high / 20))
  return true
}

/** Seconds until he is down, if nothing stops him; `floor` is the height of what is under him. */
export function untilDown(at: V3, v: V3, floor: number, g = 27, most = 27): number {
  const h = Math.max(0, at[1] - 0.6 - floor), fast = Math.max(0, -v[1])
  const t = (most - fast) / g, falls = fast * t + (g * t * t) / 2
  return fast < most && falls > h ? (-fast + Math.sqrt(fast * fast + 2 * g * h)) / g : Math.max(0, t) + (h - Math.max(0, falls)) / most
}
