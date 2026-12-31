import { rng } from '../../../ui/audio/synth'
import { add, drive, ends, env, grain, hiss, hump, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave } from './dsp'
import type { Mode, Wave } from './dsp'
import { kept } from './shelf'

// What things say when they are hit. Each is a list of what it rings at, and a way of falling about afterwards. A thing is
// never hit twice in the same spot: every take of it is struck a little elsewhere, and the harder, the shorter the push.

/** `hard` from 0, a nudge, to 1, at full speed. */
type Struck = (dice: () => number, hard: number) => Wave

/** The same thing hit somewhere else: every tone of it a little off and more or less in it. */
const elsewhere = (dice: () => number, modes: readonly Mode[], all = 0.05): Mode[] => {
  const k = 1 + all * (2 * dice() - 1)
  return modes.map(([f, t, g]) => [f * k * (0.985 + 0.03 * dice()), t * (0.8 + 0.4 * dice()), g * (0.45 + 0.75 * dice())])
}
const hit = (dice: () => number, hard: number, modes: readonly Mode[], soft: number, sharp: number, rough = 0.3): Wave =>
  ring(push(soft + (sharp - soft) * hard, dice, rough), elsewhere(dice, modes), Math.max(...modes.map((m) => m[1])) * 1.1)
/** It comes down again and again, sooner each time and softer. */
function settling(dice: () => number, sec: number, first: number, n: number, one: (i: number) => Wave, less = 0.5, sooner = 0.68): Wave {
  const out = wave(sec)
  let [at, gap, gain] = [0.001, first * (0.85 + 0.3 * dice()), 1]
  for (let i = 0; i < n && at < sec; i++) {
    add(out, one(i), at, gain)
    at += gap
    gap *= sooner * (0.9 + 0.2 * dice())
    gain *= less * (0.8 + 0.4 * dice())
  }
  return out
}
const dust = (dice: () => number, sec: number, hz: number, gain: number, q = 0.8): Wave =>
  shape(pass(hiss(sec, dice), 'band', hz, q), (t) => gain * Math.min(1, t * 400) * Math.exp((-5 * t) / sec))
/** Two hard things touch: what is neither the one nor the other. */
const crack = (dice: () => number, sec: number, low: number, high: number): Wave =>
  shape(pass(pass(hiss(sec, dice), 'high', low), 'low', high), (t) => Math.min(1, t * 1250) * Math.exp((-6.9 * t) / sec))
/** Something bends: a tone that goes from here to there and shakes. */
const bendy = (sec: number, f: (t: number) => number, a: (t: number) => number, more = 0.3): Wave => {
  let p = 0
  return make(sec, (t) => {
    p += (TAU * f(t)) / RATE
    return a(t) * (Math.sin(p) + more * Math.sin(2 * p) + more * 0.5 * Math.sin(3 * p))
  })
}

/** What a thing is made of: the same tree each time, another plank of it. */
const MADE = {
  card: (d: () => number) => grain(d, 105, 2600, 13, 0.1, 0.55, 0.42), shell: (d: () => number) => grain(d, 180, 3600, 11, 0.15, 0.6, 0.5),
}
const CONE: Mode[] = [[205, 0.12, 0.3], [432, 0.13, 0.7], [790, 0.09, 0.55], [1310, 0.05, 0.3]]
const PIN: Mode[] = [[640, 0.1, 0.5], [1190, 0.11, 0.7], [2310, 0.06, 0.35], [3480, 0.03, 0.14]]
const BOX: Mode[] = [[112, 0.16, 0.35], [214, 0.16, 0.6], [352, 0.14, 0.7], [640, 0.06, 0.4], [1080, 0.03, 0.2]]
const BARREL: Mode[] = [[108, 0.9, 0.7], [181, 0.75, 0.6], [283, 0.9, 0.5], [291, 0.8, 0.4], [417, 0.6, 0.35], [604, 0.5, 0.25], [921, 0.35, 0.16], [1480, 0.2, 0.1]]
const SIGN: Mode[] = [[212, 1, 0.5], [347, 1.1, 0.6], [583, 1, 0.5], [871, 0.8, 0.4], [1240, 0.7, 0.32], [1910, 0.5, 0.24], [2960, 0.35, 0.16]]
const GLASS: Mode[] = [[1870, 0.35, 0.5], [3140, 0.28, 0.4], [4720, 0.22, 0.32], [6900, 0.15, 0.2]]
const BRICK: Mode[] = [[460, 0.07, 0.6], [1030, 0.055, 0.6], [1840, 0.035, 0.3], [3050, 0.018, 0.12]]
const CAN: Mode[] = [[560, 0.09, 0.3], [905, 0.16, 0.5], [1650, 0.13, 0.42], [2890, 0.1, 0.3], [4300, 0.06, 0.18]]
const POT: Mode[] = [[498, 0.5, 0.5], [1207, 0.45, 0.4], [2140, 0.35, 0.3], [3380, 0.22, 0.2]]
const FENCE: Mode[] = [[330, 0.1, 0.6], [742, 0.08, 0.55], [1480, 0.04, 0.25]]

export const THINGS = {
  // Hollow, and it never falls over without rocking first.
  cone: (dice, hard) => settling(dice, 0.55, 0.085 + 0.06 * hard, 4, () => hit(dice, hard, [...CONE, ...MADE.shell(dice)], 2.2, 0.8, 0.5)),
  pin: (dice, hard) => {
    const out = hit(dice, hard, PIN, 1.4, 0.45)
    const all = wave(0.5)
    add(all, out, 0.001)
    // Down on the lane, and against its neighbour.
    if (hard > 0.3) for (const [at, g] of [[0.05 + 0.05 * dice(), 0.4], [0.15 + 0.08 * dice(), 0.28], [0.27 + 0.09 * dice(), 0.14]]) add(all, hit(dice, 0.4, PIN, 1.4, 0.5), at, g)
    return all
  },
  box: (dice, hard) => {
    const out = wave(0.42)
    // It is mostly air: a flat slap, dull and gone at once, and hardly a tone in it.
    add(out, hit(dice, hard, [...BOX, ...MADE.card(dice)], 1.6, 0.7, 0.9), 0.001, 0.8)
    add(out, dust(dice, 0.07, 620, 0.42 + 0.2 * hard, 0.4), 0.001)
    // The flaps, and how it slides on.
    const flap = 0.06 + 0.05 * dice()
    add(out, hit(dice, 0.3, MADE.card(dice), 1.4, 0.9, 0.9), flap, 0.3)
    add(out, dust(dice, 0.05, 1100, 0.2, 0.5), flap)
    add(out, shape(pass(hiss(0.22, dice), 'band', 1500, 0.6), (t) => hump(t / 0.22) * 0.05), 0.1)
    if (hard > 0.5) for (let i = 0; i < 26; i++) add(out, push(0.4 + dice(), dice, 0.8), 0.15 * dice() ** 1.6, 0.9 * dice() ** 2)
    return out
  },
  barrel: (dice, hard) => settling(dice, 1.15, 0.21, 2 + Math.round(hard), () => drive(hit(dice, hard, BARREL, 4, 1.4), 1.2 + hard), 0.3),
  // It bounces more often than one would think.
  tyre: (dice, hard) =>
    settling(dice, 0.95, 0.16 + 0.12 * hard, 4, (i) => {
      const f = (96 + 10 * i) * (0.95 + 0.1 * dice())
      const out = bendy(0.24, (t) => f * (1 + 0.55 * Math.min(1, t / 0.09)) * (1 + 0.09 * Math.sin(TAU * 13 * t)), env(0.004, 0.02, 0.2), 0.35)
      return add(out, ring(push(3, dice, 0.4), [[210, 0.09, 0.6], [380, 0.07, 0.5], [640, 0.03, 0.2]], 0.12), 0, 1.9)
    }, 0.55, 0.75),
  // Sheet metal, and it goes on arguing.
  sign: (dice, hard) => {
    const w = ring(push(1.4, dice, 0.5), elsewhere(dice, SIGN), 1.15)
    const [rate, deep] = [11 + 4 * dice(), 0.5 + 0.35 * hard]
    const wob = new Float32Array(w.length)
    // It bends to and fro: every tone of it goes up and down with that, and so does what one hears.
    let p = 0
    for (let i = 0; i < w.length; i++) {
      const t = i / RATE
      p += (TAU * rate * Math.exp(-t * 0.8)) / RATE
      const j = Math.max(0, i - (34 + 30 * Math.sin(p)) * deep)
      const k = Math.floor(j)
      wob[i] = (w[k] * (1 - (j - k)) + (w[k + 1] ?? 0) * (j - k)) * (1 - deep * 0.55 + deep * 0.55 * Math.sin(p + 1))
    }
    return wob
  },
  // It holds, or it does not.
  glass: (dice, hard) => {
    const out = wave(hard > 0.55 ? 1.1 : 0.45)
    add(out, hit(dice, hard, GLASS, 0.6, 0.2), 0.001)
    if (hard > 0.55) {
      add(out, dust(dice, 0.2, 5200, 0.2), 0.001)
      for (let i = 0; i < 34; i++) {
        const f = 2300 + 7200 * dice()
        add(out, ring(push(0.15, dice), [[f, 0.06 + 0.22 * dice(), 0.5], [f * 1.61, 0.05 + 0.1 * dice(), 0.25]], 0.3), 0.02 + 0.75 * dice() ** 1.9, 0.12 + 0.3 * dice() ** 2)
      }
    }
    return out
  },
  // A rubber one: air out, and air in again.
  duck: (dice, hard) => {
    const f = 760 * (0.93 + 0.14 * dice())
    const reed = (sec: number, a: number, b: number) => {
      let p = 0
      const raw = make(sec, (t) => {
        const u = t / sec
        p = (p + (f * (a + (b - a) * Math.sin(Math.PI * Math.min(1, u * 1.3) * 0.5)) * (1 + 0.012 * (dice() - 0.5))) / RATE) % 1
        return (p < 0.32 ? 1 : -0.47) * (1 + 0.18 * (dice() - 0.5))
      })
      return shape(add(pass(raw, 'band', 2350, 2.2), pass(raw, 'band', 4100, 3), 0, 0.6), env(0.012, sec * 0.55, sec * 0.4))
    }
    const out = wave(0.5)
    add(out, reed(0.13 + 0.09 * hard, 0.9, 1.5 + 0.3 * hard), 0.001)
    return add(out, reed(0.15, 1.2, 0.72), 0.17 + 0.1 * hard, 0.5)
  },
  door: (dice, hard) => {
    const out = wave(0.6)
    // The air in the car, its floor and roof, the tin; and the lock says ka-chunk.
    add(out, shape(pass(pass(hiss(0.3, dice), 'low', 330), 'high', 50), (t) => Math.min(1, t * 700) * Math.exp(-t * 30)), 0.006, 1.2)
    add(out, ring(push(3, dice, 0.6), grain(dice, 90, 900, 9, 0.12, 0.5, 0.5), 0.2), 0.006, 1.1)
    add(out, ring(push(1.8, dice, 0.7), grain(dice, 170, 1500, 11, 0.09, 0.6, 0.3), 0.15), 0.004, 1.2)
    for (const [at, g] of [[0.001, 0.28], [0.03 + 0.01 * dice(), 0.4]] as const) add(out, add(ring(push(0.45, dice, 0.7), grain(dice, 1100, 7000, 11, 0.05, 0.4, 0.15), 0.06), crack(dice, 0.016, 1200, 8000), 0, 0.5), at, g)
    // The window is loose.
    if (hard > 0.4) for (let i = 0; i < 5; i++) add(out, push(0.8, dice), 0.07 + i * 0.023, 2 * 0.6 ** i)
    return out
  },
  brick: (dice, hard) => settling(dice, 0.32, 0.055, 3, () => hit(dice, hard, BRICK, 1.2, 0.5), 0.45),
  ball: (dice, hard) => {
    const f = 205 * (0.92 + 0.16 * dice())
    return settling(dice, 0.95, 0.3, 3, () => {
      const out = bendy(0.2, (t) => f * (1 + 0.5 * Math.exp(-t * 60)), (t) => Math.min(1, t * 900) * Math.exp(-t * 24), 0.25)
      return add(out, ring(push(1.6, dice), [[870, 0.09, 0.3], [1420, 0.07, 0.2]], 0.12), 0, 0.5 + 0.4 * hard)
    }, 0.5, 0.72)
  },
  can: (dice, hard) => settling(dice, 0.85, 0.11, 5, () => hit(dice, hard, CAN, 0.8, 0.3), 0.62, 0.86),
  // One end, the other end, and once more: sixteen heights at once, and none of them is a note.
  plank: (dice, hard) => pass(settling(dice, 0.5, 0.085, 3, () => add(ring(push(0.9 - 0.4 * hard, dice, 0.6), grain(dice, 170, 6500, 16, 0.07, 0.45, 0.25), 0.1), crack(dice, 0.02, 500, 6500), 0, 0.6), 0.62, 0.8), 'low', 3600),
  case: (dice, hard) => {
    const out = wave(0.45)
    add(out, hit(dice, hard, [[102, 0.14, 0.4], [180, 0.13, 0.6], [310, 0.12, 0.7], [560, 0.07, 0.4]], 2.8, 1.4), 0.001, 1.5)
    add(out, dust(dice, 0.08, 620, 0.2), 0.001)
    for (const at of [0.05, 0.096 + 0.02 * dice()]) add(out, hit(dice, 1, [[2350, 0.05, 0.5], [3900, 0.035, 0.35]], 0.4, 0.3), at, 0.3)
    return out
  },
  pot: (dice, hard) => settling(dice, 1, 0.17, 3, () => hit(dice, hard, POT, 0.9, 0.35), 0.4),
  // A stick along it: one knock a post.
  fence: (dice, hard) => {
    const out = wave(0.6)
    for (let i = 0; i < 6; i++) add(out, hit(dice, hard, FENCE, 1.8, 0.9), 0.001 + i * (0.075 - 0.03 * hard), 1 - 0.13 * i)
    return out
  },
  // Straw, a tent, a mattress: it gives.
  sack: (dice, hard) => {
    const out = wave(0.35)
    add(out, hit(dice, hard, [[96, 0.13, 0.4], [170, 0.13, 0.6], [290, 0.12, 0.7], [470, 0.08, 0.5]], 3, 1.6, 0.7), 0.001, 1.6)
    return add(out, dust(dice, 0.2, 760, 0.2, 0.6), 0.004)
  },
  spring: (dice, hard) => {
    const f = 96 * (0.9 + 0.2 * dice())
    return bendy(0.95, (t) => f * (1 + (2.2 + hard) * Math.min(1, t / 0.45)) * (1 + 0.16 * Math.sin(TAU * 15 * t) * Math.exp(-t * 2)), env(0.004, 0.1, 0.8), 0.45)
  },
  // A telephone wire: what is high runs ahead of what is low.
  wire: (dice, hard) => {
    const out = wave(0.9)
    for (const [i, at] of [0, 0.21, 0.4].entries()) {
      const top = (5200 + 1500 * hard) * (0.9 + 0.2 * dice())
      add(out, bendy(0.3, (t) => 210 + top * Math.exp(-t * 34) + 500 * Math.exp(-t * 9), (t) => Math.min(1, t * 1500) * Math.exp(-t * 15), 0.15), at, 0.5 ** i)
    }
    return out
  },
  bell: (dice, hard) => {
    const out = wave(1.3)
    for (const at of [0, 0.09, 0.18, 0.27]) add(out, hit(dice, hard, [[2093, 0.9, 0.5], [2101, 0.8, 0.4], [5030, 0.4, 0.25], [8100, 0.2, 0.12]], 0.4, 0.2, 0), 0.001 + at, 1 - at)
    return out
  },
  stone: (dice, hard) => hit(dice, hard, [[190, 0.05, 0.5], [690, 0.04, 0.5], [1530, 0.03, 0.4], [3100, 0.018, 0.25]], 2, 0.8, 0.6),
  // The seaside, the sea, a puddle.
  water: (dice, hard) => {
    const sec = 0.5 + 0.8 * hard
    const out = wave(sec + 0.45)
    // The slap; the hole that closes over him, with one deep gulp; and then all of it comes down again in handfuls: a hush with holes in it, and few drops one could count.
    add(out, shape(pass(hiss(0.4, dice), 'low', (t) => 6000 * Math.exp(-t * 11) + 500), (t) => Math.min(1, t * 220) * Math.exp(-t * 17)), 0, 1.1)
    const handfuls = Array.from({ length: 80 }, () => dice() ** 1.6)
    const falls = (t: number): number => { const u = t * 46, i = Math.floor(u) % 79; return handfuls[i]! + (handfuls[i + 1]! - handfuls[i]!) * (u - Math.floor(u)) }
    add(out, shape(pass(pass(hiss(sec + 0.3, dice), 'high', 700), 'low', (t) => 7500 - 3500 * Math.min(1, t / sec)), (t) => Math.min(1, t * 14) * Math.exp((-4.2 * t) / sec) * (0.25 + 0.75 * falls(t))), 0.03, 0.55)
    const f = 130 + 60 * dice()
    add(out, bendy(0.17, (t) => f * (1 + 1.7 * (t / 0.17) ** 2), (t) => hump(t / 0.17) ** 0.8, 0), 0.05 + 0.04 * hard, 0.34)
    for (let i = 0; i < 5 + 4 * hard; i++) { const [hz, t] = [320 + 520 * dice(), 0.03 + 0.04 * dice()]; add(out, bendy(t, (s) => hz * (1 + 0.8 * (s / t)), (s) => hump(s / t), 0), 0.12 + sec * 0.7 * dice(), 0.09 + 0.09 * dice()) }
    for (let i = 0; i < 30 + 60 * hard; i++) { const u = dice() ** 1.4; add(out, ring(push(0.2, dice, 0.9), [[1500 + 3800 * dice(), 0.006 + 0.01 * dice(), 0.6]], 0.02), 0.09 + sec * u, 1.3 * dice() ** 2.4 * (1 - 0.6 * u)) }
    return out
  },
} satisfies Record<string, Struck>
export type Thing = keyof typeof THINGS
export const THING_IDS = Object.keys(THINGS) as Thing[]

/** How loud each is at full speed, to an ear; the lightest nudge is 13 dB under that. */
const LOUD: Partial<Record<Thing, number>> = {
  pin: -26, barrel: -24, glass: -27, water: -26, case: -27, door: -26, bell: -29, can: -29, brick: -31, box: -27, spring: -26, sign: -26,
  duck: -27, wire: -28,
}

/** So many takes of each, so that no two are ever the same one after another. */
export const TAKES = 5
export function knock(thing: Thing, hard: number, take: number): Wave {
  const h = hard < 0.33 ? 0.12 : hard < 0.68 ? 0.5 : 1
  const n = ((take % TAKES) + TAKES) % TAKES
  return kept(`thing.${thing}.${h}.${n}`, () =>
    ends(trimmed(level(THINGS[thing](rng(THING_IDS.indexOf(thing) * 1009 + n * 31 + Math.round(h * 100)), h), (LOUD[thing] ?? -29) - 13 * (1 - h), 0.5)), 0.0005))
}
/** What a thing on the map is called, and what it sounds like. Whoever sets something down may use any of these words. */
const WORDS: Record<string, Thing> = {
  cones: 'cone', skittle: 'pin', bowling: 'pin', bottle: 'glass', carton: 'box', cardboard: 'box', card: 'box', drum: 'barrel', tire: 'tyre', wheel: 'tyre',
  plate: 'brick', stud: 'brick', lego: 'brick', plastic: 'cone', window: 'glass', lamp: 'glass', flamingo: 'cone', suitcase: 'case', luggage: 'case', bag: 'sack',
  hay: 'sack', straw: 'sack', tent: 'sack', cloth: 'sack', mattress: 'spring', trampoline: 'spring', rail: 'wire', rope: 'wire', cable: 'wire', tin: 'can',
  bin: 'can', bucket: 'can', metal: 'sign', pan: 'pot', kettle: 'pot', teapot: 'pot', wood: 'plank', log: 'plank', tree: 'plank', crate: 'plank', chair: 'plank',
  rock: 'stone', wall: 'stone', road: 'stone', concrete: 'stone', car: 'door', wagon: 'plank', splash: 'water', mud: 'water', sea: 'water',
  grass: 'sack', dirt: 'sack', sand: 'sack', paper: 'box', rubber: 'tyre', ice: 'glass', picket: 'fence',
}
/** By its name or by a word in its name; what nobody has heard of sounds like cardboard. */
export function thingOf(name: string | undefined): Thing {
  if (!name) return 'box'
  const low = name.toLowerCase()
  if (low in THINGS) return low as Thing
  if (WORDS[low]) return WORDS[low]
  return THING_IDS.find((k) => low.includes(k)) ?? WORDS[Object.keys(WORDS).find((k) => low.includes(k)) ?? ''] ?? 'box'
}
