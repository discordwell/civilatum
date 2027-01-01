import { dice } from '../../deadwatch/ending/mesh'
import { clamp, mix, rise } from '../land/noise'
import type { V3 } from '../types'
import { lightAt, towards } from './hours'
import { passing, past } from './passes'

// The clouds that stand over the alp: which there are at a moment of a day, where, and how each has grown. They are born where they are born in truth, at the peaks, in the forenoon; each lives some minutes, boils up, frays and is gone, and another comes near
// the place, never the same one. One more goes by before the sun: that is the one whose shade runs over the meadow (passes.ts). All of it goes by the tick and the hour and by nothing else. What they look like is draw/alp/heaps.ts.

/** As many as the sky shows at once, and of how many balls each is made. */
export const MOST_CLOUDS = 10, BALLS = 24
/** Seconds after which a cloud is modelled anew; in between it goes over from one shape to the next. */
export const STEP = 8

export interface Cloud {
  /** Its own name, and how manieth of its shapes it is in now and how far it has gone over to the next. */
  id: string; step: number; over: number
  /** Towards the middle of its foot; how high that stands, as an angle; half its breadth, as a tangent; and how broad it is drawn for its height. */
  at: V3; high: number; size: number; wide: number
  /** How much of it there is; how much of the air lies before it; so much of it is gone from its foot up. */
  much: number; air: number; gone: number
  /** How brightly it glows from within, 0 to 1: lightning that nobody hears. */
  glows: number
  /** Of its own: 0 to 1; seconds it lives; its kind. */
  seed: number; lives: number; kind: Kind
}
type Kind = 'puff' | 'heap' | 'tower' | 'bank' | 'rag'
/** How high a kind grows, how many heads it has, how torn it is by nature, how stout its heads are, and how far from one another they stand. */
const KINDS: Readonly<Record<Kind, { tall: number; heads: number; torn: number; stout: number; apart: number }>> = {
  puff: { tall: 0.42, heads: 1, torn: 0.1, stout: 1, apart: 1 }, heap: { tall: 0.8, heads: 4, torn: 0.03, stout: 1.2, apart: 0.74 }, tower: { tall: 1.24, heads: 4, torn: 0, stout: 1.38, apart: 0.72 },
  bank: { tall: 0.5, heads: 4, torn: 0.06, stout: 1, apart: 1.2 }, rag: { tall: 0.5, heads: 4, torn: 0.44, stout: 0.95, apart: 1.35 },
}
/** Where clouds are born: over which point of the horizon (degrees from the east over the south), how high their foot, half their breadth (degrees), which, from which hour to which, for how many seconds, how far off as a part of the air, and broader than high by so much. */
interface Site { round: number; foot: number; size: number; kind: Kind; from: number; to: number; lives: number; air: number; wide?: number }
const SITES: readonly Site[] = [
  // At sunrise one bank, far off, beside the sun.
  { round: 52, foot: 1.7, size: 6, kind: 'bank', from: -1, to: 0.16, lives: 420, air: 0.2, wide: 1.7 },
  // Round the peak everybody would draw: a great one behind its shoulder, small ones to both sides.
  { round: 97, foot: 7.4, size: 15, kind: 'heap', from: 0.17, to: 0.76, lives: 320, air: 0.1 },
  { round: 64, foot: 9.5, size: 6.4, kind: 'puff', from: 0.12, to: 0.62, lives: 210, air: 0.13 },
  { round: 119, foot: 5.4, size: 4.4, kind: 'puff', from: 0.14, to: 0.66, lives: 170, air: 0.22 },
  // Over the white one.
  { round: 144, foot: 12.6, size: 17, kind: 'heap', from: 0.2, to: 0.74, lives: 340, air: 0.09 },
  { round: 170, foot: 9.4, size: 7, kind: 'puff', from: 0.15, to: 0.68, lives: 230, air: 0.18 },
  { round: 199, foot: 5.6, size: 6, kind: 'puff', from: 0.2, to: 0.68, lives: 250, air: 0.2 },
  // Beside the needles and not behind them: white on white it had swallowed their summits (two strangers, 2027-01-01).
  { round: 4, foot: 8, size: 11.5, kind: 'heap', from: 0.19, to: 0.77, lives: 290, air: 0.11 },
  { round: 53, foot: 5.4, size: 4.6, kind: 'puff', from: 0.13, to: 0.67, lives: 200, air: 0.24 },
  // In another valley, far out in the east, it is going to thunder: there the sun has gone from when it comes, so it has the afternoon on it, the evening, and then the night.
  { round: 33, foot: 2.4, size: 13, kind: 'tower', from: 0.4, to: 2, lives: 900, air: 0.3 },
  // At night, thin enough that the moon is seen through it: thicker it had looked like a saucer.
  { round: 70, foot: 17.4, size: 8, kind: 'rag', from: 0.76, to: 2, lives: 360, air: 0.1, wide: 1.9 },
  { round: 152, foot: 12, size: 5, kind: 'rag', from: 0.78, to: 2, lives: 300, air: 0.16, wide: 3.2 },
]
const RAD = Math.PI / 180

/** In the far tower it lightens now and then: two or three flickers within a second, and then for a quarter of a minute nothing. */
function flash(seconds: number): number {
  const EACH = 14, k = Math.floor(seconds / EACH), since = seconds - k * EACH - mix(1, EACH - 3, dice(k * 3.7 + 1))
  return [0, mix(0.12, 0.3, dice(k * 3.7 + 2)), mix(0.45, 0.8, dice(k * 3.7 + 3))].reduce((sum, t, i) => Math.max(sum, since < t ? 0 : Math.exp(-(since - t) * 9) * (i ? 0.7 : 1)), 0)
}

/** `eye`: where from. The peaks are too far away for that to matter, but not the one that goes before the sun. */
export function cloudsAt(at: number, seconds: number, eye: V3): Cloud[] {
  const out: Cloud[] = [], { sun, disc = sun } = lightAt(at).light as { sun: V3; disc?: V3 }
  SITES.forEach((s, i) => {
    // Before its hour there is none of it, and it comes as slowly as breath on a pane.
    const here = rise(0, 0.06, at - s.from)
    if (here <= 0 || at >= s.to) return
    // One after the other; between two of them it is empty for a while.
    const often = s.lives * 1.16, since = seconds + dice(i * 13 + 5) * often, n = Math.floor(since / often), age = since - n * often
    if (age >= s.lives) return
    const roll = (k: number): number => dice(i * 131 + n * 17 + k), step = Math.floor(age / STEP), u = age / s.lives
    // They come small in the morning, and go with the wind, very slowly.
    const young = mix(0.62, 1, clamp((at - s.from) / 0.16)), size = s.size * mix(0.78, 1.22, roll(1)) * (s.kind === 'bank' || s.kind === 'rag' ? 1 : young)
    const round = s.round + mix(-4, 4, roll(2)) - age * 0.012, high = s.foot * mix(0.9, 1.12, roll(3))
    // By day the place before the sun belongs to the one that goes by there: two of them, one over the other, had looked like a pagoda.
    const to = towards(round, high), apart = Math.acos(Math.min(1, to[0] * disc[0] + to[1] * disc[1] + to[2] * disc[2])) / RAD, alone = mix(1, rise(s.size + 5, s.size + 11, apart), rise(0.08, 0.16, at) * (1 - rise(0.66, 0.74, at)))
    if (!alone) return
    out.push({ id: `${i}.${n}`, step, over: age / STEP - step, at: to, high: high * RAD, size: Math.tan(size * RAD), wide: (s.wide ?? 1) * mix(0.9, 1.25, roll(4)), much: rise(0, 0.05, u) * (1 - rise(0.8, 0.97, u)) * alone * here, air: s.air, gone: 1 - clamp((s.to - at) / 0.07), glows: s.kind === 'tower' ? flash(seconds) * clamp((at - 0.72) / 0.1) : 0, seed: roll(5), lives: s.lives, kind: s.kind })
  })
  const before = beforeTheSun(at, seconds, eye)
  if (before) out.unshift(before)
  // The farthest first, and those of which nobody sees much not at all.
  return out.slice(0, MOST_CLOUDS).sort((a, b) => b.air - a.air)
}

/** Where a cloud covers the sun when its front is there: so much of its half breadth, and so high over its foot. */
const REACH = 0.8, MIDST = 0.34
/** So many of its half breadths before the sun it begins, and after it it is gone: near enough that one does not see it run over the sky. */
const FAR = 3.2
/** The one that goes before the sun: its ends are at the sun when the front and the end of its shade are where one stands. */
export function beforeTheSun(at: number, seconds: number, eye: V3): Cloud | null {
  const p = passing(at, seconds)
  if (!p.deep) return null
  const { sun, disc = sun } = lightAt(at).light as { sun: V3; disc?: V3 }, half = 0.084 + 0.036 * p.seed / 6.28, lasts = p.long / p.speed
  // How far it has come, in its own half breadths: -1 where its front is at the sun.
  const v = past(p, eye) / p.speed, x = (v - lasts / 2) / (lasts / 2) * REACH, round = Math.atan2(disc[2], disc[0]), high = Math.asin(disc[1])
  // It is born beside the sun, is whole when it stands before it, and falls apart on the other side.
  const LIVES = 88, age = clamp((x + FAR) / (2 * FAR)) * LIVES, step = Math.floor(age / STEP)
  // From the right to the left, as the wind goes there, and a little upwards.
  const a = round - (x * half) / Math.max(Math.cos(high), 0.3), h = high - (MIDST + 0.5 * Math.sin(high)) * half + x * half * 0.16
  return { id: `sun.${p.nth}`, step, over: age / STEP - step, at: [Math.cos(h) * Math.cos(a), Math.sin(h), Math.cos(h) * Math.sin(a)], high: h, size: half, wide: 1, much: p.there * (1 - rise(0.8 * FAR, FAR, Math.abs(x))), air: 0.05, gone: 0, glows: 0, seed: p.seed / 6.28, lives: LIVES, kind: 'heap' }
}

/** What a cloud is made of when it is so many steps old: balls that run into one another, x to the right, y up, each with its size. It begins as some low ones, heads come up out of them one after the other, and in the end nothing holds it together. */
export function bodyOf(c: Cloud, step: number, out: Float32Array): { torn: number; risen: number; thick: number } {
  const age = step * STEP, u = clamp(age / c.lives), { tall, heads, torn, stout, apart } = KINDS[c.kind], roll = (k: number): number => dice(c.seed * 977 + k * 3.1), grown = rise(0, 0.34, u + 0.06), old = rise(0.62, 1, u)
  out.fill(0)
  let n = 0
  const ball = (x: number, y: number, z: number, r: number): void => { if (r > 0.02 && n < BALLS) out.set([x, y, z, r], n++ * 4) }
  // Where it is highest: never in its middle.
  const peak = mix(-0.5, 0.5, roll(1)) * (stout > 1.3 ? 0.45 : 1), FEET = 8, twins = roll(2) > 0.45
  for (let i = 0; i < FEET; i++) {
    const x = mix(-0.82, 0.82, (i + mix(-0.28, 0.28, roll(10 + i))) / (FEET - 1)), near = Math.exp(-(((x - peak) / 0.55) ** 2)), r = (0.13 + 0.17 * near) * mix(0.72, 1.2, roll(30 + i)) * mix(0.55, 1, grown) * (1 - 0.1 * old)
    ball(x * mix(0.72, 1, grown), r * 0.42, mix(-0.3, 0.3, roll(50 + i)), r)
  }
  for (let h = 0; h < heads; h++) {
    // Each head is a stack of smaller and smaller ones, and each of those comes up in its turn.
    const away = peak > 0 ? -1 : 1, x = h ? peak + (h === 1 ? away : h === 2 ? away * 1.75 : -away) * mix(0.3, 0.52, roll(70 + h)) * apart : peak, high = tall * (h ? mix(h === 1 && twins ? 0.72 : 0.34, h === 1 && twins ? 0.95 : 0.7, roll(74 + h)) : 1), lean = mix(-0.16, 0.2, roll(78 + h)), z = mix(-0.2, 0.2, roll(82 + h)), LUMPS = h > 1 ? 3 : h ? 4 : 6
    for (let j = 0; j < LUMPS; j++) {
      const v = (j + 1) / LUMPS, comes = 0.02 + 0.07 * h + 0.34 * v, up = rise(comes, comes + 0.22, u + 0.05) * (1 - 0.42 * old), side = mix(-1, 1, roll(100 + h * 20 + j)) * 0.17 * (1 - 0.3 * v), r = mix(0.3, 0.15, v ** 0.8) * mix(0.8, 1.15, roll(140 + h * 20 + j)) * (h ? 0.8 : 1) * stout * up
      // (No tile is higher than this.)
      ball(x + side + lean * v, Math.min(high * v * mix(0.72, 1, up) * (1 - 0.85 * old), 1.24 - r), z + side * 0.6, r)
    }
  }
  return { torn: torn + 0.3 * (1 - rise(0, 0.16, u)) + 0.66 * old, risen: age * 0.0016, thick: c.kind === 'rag' ? 0.055 : 1 }
}
