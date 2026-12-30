import { rng } from '../../../ui/audio/synth'
import { clamp } from '../../deadwatch/ending/mesh'
import type { State, V3, World } from '../types'
import { chance, type Mood } from './band'
import { add, hiss, hump, level, make, pass, RATE, shape, TAU, wave } from './dsp'
import type { Wave } from './dsp'
import type { Held, Mixer } from './mixer'
import { kept } from './shelf'

// The air of a place: what one hears there when the band has gone for a drink. Never loud, never in front; two loops at most, and
// now and then somebody small says something from far off.

type Dice = () => number
/** Its end runs into its beginning. */
const round = (w: Wave, seam: number): Wave => {
  const n = Math.round(seam * RATE)
  const out = w.slice(0, w.length - n)
  for (let i = 0; i < n; i++) out[i] = w[i]! * Math.sqrt(i / n) + w[out.length + i]! * Math.sqrt(1 - i / n)
  return out
}
const chirp = (hz: number, sec: number, pulse: number): Wave => {
  let p = 0
  return make(sec, (t) => ((p += (TAU * hz * (1 - 0.02 * (t / sec))) / RATE), Math.sin(p) * (0.5 - 0.5 * Math.cos(TAU * pulse * t)) * hump(t / sec) ** 0.4))
}
const BEDS = {
  /** Six of them in the grass, each with his own idea of the time. */
  crickets: () => {
    const [sec, dice] = [8, rng(12)]
    const out = wave(sec)
    for (let c = 0; c < 6; c++) {
      const [hz, each, far] = [3900 + 900 * dice(), sec / (7 + Math.floor(dice() * 6)), 0.25 + 0.75 * dice() ** 2]
      const one = chirp(hz, 0.13 + 0.05 * dice(), 24 + 7 * dice())
      for (let at = dice() * each; at < sec - 0.01; at += each) if (dice() < 0.86) add(out, one, at + 0.02 * dice(), far * (0.8 + 0.3 * dice()), true)
    }
    return level(out, -47)
  },
  /** A stadium full of cones, on the other side of the hill. */
  crowd: () => {
    const [sec, dice] = [9, rng(77)]
    const out = wave(sec)
    for (let i = 0; i < 260; i++) {
      const long = 0.09 + 0.16 * dice()
      const [f, g] = [240 + 520 * dice() ** 1.5, dice() ** 1.4]
      add(out, shape(pass(hiss(long, dice), 'band', f, 5), (t) => hump(t / long)), dice() * sec, g, true)
      add(out, shape(pass(hiss(long, dice), 'band', f * 2.6 + 300, 6), (t) => hump(t / long)), dice() * sec, g * 0.35, true)
    }
    return level(pass(out, 'low', 1500), -45)
  },
  /** Up there. */
  wind: () => {
    const [sec, dice] = [11, rng(5)]
    const gust = (t: number) => 0.55 + 0.3 * Math.sin((TAU * 2 * t) / sec + 1) + 0.15 * Math.sin((TAU * 5 * t) / sec)
    const w = pass(hiss(sec + 1, dice), 'band', (t) => 260 + 300 * gust(t), 1.3)
    const high = pass(hiss(sec + 1, dice), 'band', (t) => 900 + 500 * gust(t + 0.3), 2.4)
    for (let i = 0; i < w.length; i++) { const g = gust(i / RATE); w[i] = w[i]! * g ** 1.5 + high[i]! * 0.22 * g ** 3 }
    return level(round(w, 1), -46)
  },
  /** Miles of wire over sand, and they all sing the same two notes. */
  wires: () => {
    const [sec, dice] = [8, rng(9)]
    const w = make(sec, (t) => { let v = 0; for (const [k, hz] of [110, 164.875, 220.25, 329.75].entries()) v += (Math.sin(TAU * hz * t) + 0.5 * Math.sin(TAU * (hz + 0.25) * t)) * [1, 0.7, 0.35, 0.2][k]!; return v * (0.7 + 0.3 * Math.sin((TAU * t) / sec)) })
    const sand = pass(hiss(sec + 1, dice), 'band', (t) => 700 + 250 * Math.sin((TAU * 2 * t) / sec), 0.8)
    const all = round(sand, 1)
    return level(add(all.map((v) => v * 0.8), w, 0, 0.12), -47)
  },
} satisfies Record<string, () => Wave>
export type Bed = keyof typeof BEDS
const bed = (id: Bed): Wave => kept(`air.${id}`, BEDS[id])

/** Who says something now and then, by day and by night: how high, how often it sings, and how it goes. */
const CALLS: readonly { night: boolean; make(dice: Dice): Wave }[] = [
  { night: false, make: (d) => { const out = wave(0.9); let at = 0; for (let i = 0; i < 3 + Math.floor(d() * 3); i++) { const [a, b, s] = [2300 + 900 * d(), 2900 + 1300 * d(), 0.06 + 0.07 * d()]; let p = 0; add(out, make(s, (t) => ((p += (TAU * (a + (b - a) * (t / s))) / RATE), Math.sin(p) * hump(t / s) ** 0.8)), at, 0.6 + 0.4 * d()); at += s + 0.03 + 0.05 * d() } return out } },
  { night: false, make: (d) => { const out = wave(1); const f = 1500 + 500 * d(); for (const [at, k, s] of [[0, 1, 0.17], [0.24, 0.79, 0.3]] as const) { let p = 0; add(out, make(s, (t) => ((p += (TAU * f * k * (1 + 0.03 * Math.sin(TAU * 9 * t))) / RATE), Math.sin(p) * hump(t / s) ** 0.7)), at) } return out } },
  { night: true, make: (d) => { const out = wave(1.3); const f = 360 + 60 * d(); for (const [at, s, g] of [[0, 0.24, 0.7], [0.42, 0.13, 0.5], [0.6, 0.42, 1]] as const) { let p = 0; add(out, make(s, (t) => ((p += (TAU * f * (1 + 0.04 * hump(t / s))) / RATE), (Math.sin(p) + 0.18 * Math.sin(2 * p)) * hump(t / s) ** 0.8)), at, g) } return out } },
]
const call = (i: number, take: number): Wave => kept(`call.${i}.${take}`, () => level(CALLS[i]!.make(rng(i * 31 + take)), i === 2 ? -40 : -44))

export function air(mx: Mixer) {
  const on = new Map<Bed, Held>()
  let next = 4
  const put = (id: Bed, k: number, t: number) => {
    let h = on.get(id)
    if (!h && k < 0.03) return
    if (!h) on.set(id, (h = mx.hold(bed(id), t, 'ground', undefined, 0.45)))
    h.gain(k, t, 0.9)
    if (k < 0.03 && h.level < 0.03) h.gain(0, t, 0.3), h.end(t + 1), on.delete(id)
  }
  return {
    breathe(s: State, m: Mood, t: number, dt: number) {
      const near = (id: keyof Mood['near']) => clamp(((m.near[id] ?? 0) - 0.35) / 0.5)
      const high = clamp((s.ride.at[1] - 22) / 40)
      const under = s.place === 'under' ? 0 : 1
      const all: [Bed, number][] = [
        ['crickets', under * Math.max(m.night, 0.55 * near('trail'), 0.4 * near('flips')) * (1 - high)], ['crowd', under * near('rally') * (1 - 0.6 * m.night)],
        ['wind', under * Math.max(high, 0.18)], ['wires', under * near('exit')],
      ]
      // Two of them, and the rest is silent.
      const loud = [...all].sort((a, b) => b[1] - a[1]).slice(0, 2)
      for (const [id, k] of all) put(id, loud.some((x) => x[0] === id) ? k : 0, t)
      next -= dt
      if (next > 0 || !under) return
      const k = s.tick
      next = 5 + 9 * chance(k, 71)
      if (high > 0.6 || near('exit') > 0.5 || near('plate') > 0.8) return
      const i = m.night > 0.5 ? 2 : chance(k, 72) < 0.62 ? 0 : 1
      mx.play(call(i, Math.floor(chance(k, 73) * 4)), t, { kind: 'ground', gain: 0.5 + 0.5 * chance(k, 74), pan: 1.5 * chance(k, 75) - 0.75, send: 1.1, weight: 0.2, low: 6000 })
    },
    hush(t: number) {
      for (const h of on.values()) h.end(t)
      on.clear()
    },
  }
}
/** For whoever makes them beforehand. */
export const AIRS: readonly (() => void)[] = [...(Object.keys(BEDS) as Bed[]).map((id) => () => void bed(id)), () => { for (const i of [0, 1, 2]) for (let n = 0; n < 4; n++) call(i, n) }]

/** How much of a roof he has over him, and walls beside him: 0 in the open, 1 in a pipe. */
export function roofOver(w: World, at: V3): number {
  const head: V3 = [at[0], at[1] + 3.4, at[2]]
  if (!w.solid.ray(head, [at[0], at[1] + 15, at[2]])) return 0
  let walls = 0
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) if (w.solid.ray(head, [at[0] + x * 9, at[1] + 3, at[2] + z * 9])) walls++
  return 0.35 + 0.65 * clamp(walls / 2)
}
