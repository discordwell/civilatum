import { add, drive, hiss, hump, make, pass, push, RATE, ring, shape, TAU, wave } from './dsp'
import type { Wave } from './dsp'

// What the drummer has in the van: a small old kit with felt on it, brushes, a box of things to shake, and his hands. He plays
// softly, near the microphone. `k` is how hard, 0 to 1: a hard stroke is not a loud soft one, it is a brighter one.

type Dice = () => number
type Stroke = (dice: Dice, k: number) => Wave
const puff = (dice: Dice, sec: number, hz: number, q: number, fall: number, rise = 900): Wave => shape(pass(hiss(sec, dice), 'band', hz, q), (t) => Math.min(1, t * rise) * Math.exp(-t * fall))
/** Bronze: six tones that have nothing to do with each other, and what is above them. */
const bronze = (dice: Dice, sec: number, low: number, fall: number): Wave => {
  const at = [1, 1.342, 1.539, 1.871, 2.314, 2.667].map((r) => [low * r * (0.995 + 0.01 * dice()), dice()] as const)
  const w = make(sec, (t) => { let v = 0; for (const [f, p] of at) v += ((f * t + p) % 1) < 0.5 ? 1 : -1; return v / 6 })
  return shape(add(pass(pass(w, 'high', 6200), 'high', 5200), pass(hiss(sec, dice), 'high', 7400), 0, 0.5), (t) => Math.exp(-t * fall))
}

export const KIT = {
  /** Felt on calf: a push of air with a small click before it, so that a telephone hears it too. */
  thud: (dice, k) => {
    let p = 0
    const skin = make(0.34, (t) => ((p += (TAU * (52 + (50 + 60 * k) * Math.exp(-t * 38))) / RATE), Math.sin(p) * Math.min(1, t * 700) * Math.exp(-t * (11 + 3 * k))))
    add(skin, ring(push(3.4 - 1.6 * k, dice, 0.3), [[172, 0.05, 0.5], [298, 0.03, 0.3], [760, 0.012, 0.16]], 0.08), 0, 0.5 + 0.4 * k)
    return drive(add(skin, puff(dice, 0.02, 2400, 0.7, 240), 0, 0.1 + 0.16 * k), 1.3)
  },
  /** Wires under a skin, struck with a brush. */
  swat: (dice, k) => {
    const out = wave(0.26)
    for (let i = 0; i < 5; i++) add(out, puff(dice, 0.2, 2300 + 900 * dice(), 0.55, 24 - 6 * k, 500), 0.0025 * i * (0.6 + dice()), 0.36)
    add(out, ring(push(1.4, dice, 0.4), [[196, 0.08, 0.5], [331, 0.055, 0.34], [512, 0.03, 0.12]], 0.14), 0.001, 0.35 + 0.35 * k)
    return add(out, puff(dice, 0.2, 5600, 0.6, 30, 500), 0.002, 0.3)
  },
  /** Round and round on the skin: it only breathes. */
  sweep: (dice) => shape(pass(pass(hiss(0.3, dice), 'high', 1500), 'low', 6800), (t) => hump(t / 0.3) ** 2.2 * 0.5),
  /** The stick lies over the rim. */
  rim: (dice, k) => add(ring(push(0.55 - 0.2 * k, dice), [[480, 0.03, 0.4], [1240, 0.035, 0.8], [2380, 0.02, 0.4], [3650, 0.012, 0.2]], 0.07), puff(dice, 0.03, 1900, 1, 160), 0, 0.12),
  /** Two small cymbals that meet. */
  chick: (dice, k) => shape(bronze(dice, 0.1, 418, 62 - 16 * k), (t) => Math.min(1, t * 1800)),
  /** And let go. */
  splash: (dice, k) => shape(bronze(dice, 0.6, 402, 9 - 2 * k), (t) => Math.min(1, t * 900)),
  /** The big one, with the tip of the stick. */
  ping: (dice) => add(shape(bronze(dice, 0.8, 330, 6.5), () => 0.35), ring(push(0.3, dice), [[2140, 0.3, 0.2], [3370, 0.24, 0.24], [4850, 0.2, 0.2], [6420, 0.12, 0.14]], 0.4), 0, 0.5),
  /** All of it at once: somebody has arrived. */
  crash: (dice: Dice) => {
    const w = add(bronze(dice, 2, 296, 3.1), shape(pass(hiss(2, dice), 'high', 3600), (t) => Math.exp(-t * 4.2)), 0, 0.5)
    return shape(add(w, puff(dice, 0.3, 900, 0.7, 14), 0, 0.3), (t) => Math.min(1, t * 500) * (1 - t / 2))
  },
  /** Seeds in a gourd: there, and back. */
  seeds: (dice, k) => {
    const out = wave(0.11)
    for (let i = 0; i < 46; i++) { const u = dice(); add(out, push(0.16 + 0.12 * dice(), dice, 0.9), 0.012 + 0.07 * u, hump(u) ** 1.2 * (0.3 + dice())) }
    return shape(pass(pass(out, 'band', 6300, 0.8), 'high', 3400), () => 0.6 + 0.4 * k)
  },
  /** Brass coins in a ring of wood, on the ball of the hand. */
  jingle: (dice, k) => {
    const out = wave(0.34)
    for (let i = 0; i < 7; i++) add(out, ring(push(0.12, dice), [[4900 + 2600 * dice(), 0.11 + 0.1 * dice(), 0.4], [7600 + 2400 * dice(), 0.08 + 0.05 * dice(), 0.3]], 0.3), 0.02 * dice(), 0.5 * dice())
    return add(add(out, puff(dice, 0.08, 7200, 0.7, 55), 0, 0.14), ring(push(2.4, dice), [[235, 0.03, 0.4]], 0.05), 0, 0.3 * k)
  },
  /** Six hands, and none of them on time. */
  hands: (dice, k) => {
    const out = wave(0.24)
    for (let i = 0; i < 6; i++) {
      const at = i < 1 ? 0.002 : 0.026 * dice()
      add(out, puff(dice, 0.12, 980 + 900 * dice(), 1.5, 70 - 20 * k), at, 0.5)
      add(out, ring(push(0.8, dice, 0.5), [[720 + 500 * dice(), 0.012, 0.4], [1700 + 600 * dice(), 0.008, 0.3]], 0.03), at, 0.3)
    }
    return out
  },
  /** A block with a slot. */
  block: (dice, k) => ring(push(0.7 - 0.25 * k, dice, 0.15), [[905, 0.045, 0.8], [1395, 0.03, 0.35], [2710, 0.015, 0.2], [410, 0.02, 0.12]], 0.09),
  /** The same tree, a smaller piece of it. */
  chip: (dice, k) => ring(push(0.5 - 0.2 * k, dice, 0.15), [[1370, 0.04, 0.8], [2090, 0.025, 0.35], [3920, 0.012, 0.2]], 0.07),
  /** Steel in three corners. */
  ting: (dice) => ring(push(0.2, dice, 0.1), [[3120, 1.1, 0.35], [4980, 0.9, 0.3], [6870, 0.6, 0.25], [9240, 0.35, 0.16]], 1.3),
  /** A hollow with a skin, and a thumb. */
  tom: (dice, k) => {
    let p = 0
    const w = make(0.36, (t) => ((p += (TAU * (118 + 46 * Math.exp(-t * 26))) / RATE), Math.sin(p) * Math.min(1, t * 900) * Math.exp(-t * 12)))
    return add(w, ring(push(1.6, dice), [[262, 0.08, 0.3], [430, 0.04, 0.2], [1100, 0.01, 0.12]], 0.1), 0, 0.5 + 0.3 * k)
  },
} satisfies Record<string, Stroke>
export type Drum = keyof typeof KIT
export const DRUM_IDS = Object.keys(KIT) as Drum[]
