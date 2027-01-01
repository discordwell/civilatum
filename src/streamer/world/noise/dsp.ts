import { weighed } from '../../ui/audio/weighed'

// Sound worked out sample by sample: a thing that is struck, a string that is plucked, noise that is bent. Everything
// here is plain arithmetic on arrays, the same every time; mixer.ts plays what comes out.

export const RATE = 44100
export type Wave = Float32Array<ArrayBuffer>
export const TAU = Math.PI * 2

export const wave = (sec: number): Wave => new Float32Array(Math.max(1, Math.ceil(sec * RATE)))
/** A wave out of a function of time. */
export function make(sec: number, f: (t: number, i: number) => number): Wave {
  const w = wave(sec)
  for (let i = 0; i < w.length; i++) w[i] = f(i / RATE, i)
  return w
}
/** Adds `b` to `a` from `at` seconds on; what goes past the end is lost, or comes round to the beginning. */
export function add(a: Wave, b: Wave, at = 0, gain = 1, round = false): Wave {
  const from = Math.round(at * RATE)
  const n = a.length
  for (let i = 0; i < b.length; i++) {
    const j = from + i
    if (j < n) a[j] += b[i] * gain
    else if (round) a[j % n] += b[i] * gain
    else break
  }
  return a
}
export const scaled = (w: Wave, k: number): Wave => w.map((v) => v * k)
export function joined(...parts: readonly Wave[]): Wave {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) out.set(p, at), (at += p.length)
  return out
}

// ---- filters

export type Pass = 'low' | 'high' | 'band'
/** One biquad, as the browser's own (its `band` lets the middle through at 1). `f` may move. */
export function pass(x: Wave, kind: Pass, f: number | ((t: number) => number), q = 0.7071): Wave {
  const y = new Float32Array(x.length)
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  let [b0, b1, b2, a1, a2] = [0, 0, 0, 0, 0]
  const moves = typeof f === 'function'
  // The browser reads the Q of these two in decibels.
  const Q = kind === 'band' ? q : 10 ** (q / 20)
  for (let i = 0; i < x.length; i++) {
    if (i === 0 || (moves && i % 32 === 0)) {
      const w = (TAU * Math.min(RATE * 0.48, Math.max(10, moves ? f(i / RATE) : f))) / RATE
      const [c, al] = [Math.cos(w), Math.sin(w) / (2 * Q)]
      const a0 = 1 + al
      if (kind === 'band') [b0, b1, b2] = [al / a0, 0, -al / a0]
      else if (kind === 'low') [b0, b1, b2] = [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0]
      else [b0, b1, b2] = [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0]
      a1 = (-2 * c) / a0
      a2 = (1 - al) / a0
    }
    const v = x[i]
    const out = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = v
    y2 = y1
    y1 = out
    y[i] = out
  }
  return y
}

/** One way in which a thing rings: how high, how many seconds until it is gone (60 dB down), and how loud. */
export type Mode = readonly [f: number, sec: number, gain: number]
/** What a thing says to a push: `x` is the push. */
export function ring(x: Wave, modes: readonly Mode[], sec = 0): Wave {
  const y = new Float32Array(Math.max(x.length, Math.ceil(sec * RATE)))
  for (const [f, t, g] of modes) {
    if (f > RATE * 0.45) continue
    const r = 10 ** (-3 / (t * RATE))
    const w = (TAU * f) / RATE
    const [a1, a2, b] = [2 * r * Math.cos(w), -r * r, g * Math.sin(w)]
    let [y1, y2] = [0, 0]
    // Once the push is over and this one has died away, there is nothing left to work out.
    const until = Math.min(y.length, x.length + Math.ceil(t * 1.3 * RATE))
    for (let i = 0; i < until; i++) {
      const v = (i < x.length ? b * x[i] : 0) + a1 * y1 + a2 * y2
      y2 = y1
      y1 = v
      y[i] += v
    }
  }
  return y
}

/** A real thing rings at a dozen heights at once, not at four, and what is high in it is gone first: `sec` is how long 500 Hz last, `damp` how much
 * sooner the higher ones go, `tilt` how much less there is of them. */
export function grain(dice: () => number, low: number, high: number, n: number, sec: number, damp = 0.7, tilt = 0.5): Mode[] {
  return Array.from({ length: n }, (_, i) => {
    const f = low * (high / low) ** ((i + 0.75 * dice()) / n)
    return [f, sec * (500 / f) ** damp, (low / f) ** tilt * (0.35 + 0.65 * dice())]
  })
}

// ---- pushes

type Dice = () => number
export const hiss = (sec: number, dice: Dice): Wave => make(sec, () => dice() * 2 - 1)
/** Two things meet for `ms`: the harder, the shorter, and the shorter, the brighter. `rough` is how much it scratches. */
export function push(ms: number, dice: Dice, rough = 0.25): Wave {
  const n = Math.max(3, Math.round((ms / 1000) * RATE))
  const w: Wave = new Float32Array(n + 2)
  let sum = 0
  for (let i = 0; i < n; i++) {
    const v = (0.5 - 0.5 * Math.cos((TAU * (i + 1)) / (n + 1))) * (1 + rough * (dice() * 2 - 1))
    w[i] = v
    sum += v
  }
  // So that a short and a long one carry the same weight.
  for (let i = 0; i < n; i++) w[i] /= sum
  return w
}

/** What a big board rings at when something slips on it; gone in a twentieth of a second. */
export const BOARD: readonly Mode[] = [[310, 0.075, 0.5], [545, 0.07, 0.9], [890, 0.055, 1], [1330, 0.045, 0.9], [1980, 0.034, 0.7], [2870, 0.024, 0.5], [4100, 0.018, 0.45], [5600, 0.012, 0.3]]
/** Something sticks, and slips, `f` times a second, each time as short as a thread that breaks: slowly it ticks, fast it is a tone. That is what a creak is made of. */
export function slips(sec: number, f: (t: number) => number, dice: Dice, uneven = 0.04): Wave {
  const w = wave(sec)
  for (let t = 0.002; t < sec - 0.002; ) {
    const [i, g, r] = [Math.round(t * RATE), 0.7 + 0.6 * dice(), 3 + 2 * dice()]
    for (let j = 0; j < 40 && i + j < w.length; j++) w[i + j]! += g * Math.exp(-j / r)
    t += (1 + uneven * (2 * dice() - 1)) / Math.max(4, f(t))
  }
  return w
}

/** Something between 0 and 1 that goes up and down every so many metres, never twice the same, and fits at the ends. */
export function lumps(k: { long: number; dice: () => number }, each: number): (metre: number) => number {
  const n = Math.max(2, Math.round(k.long / each))
  const at = Array.from({ length: n }, () => k.dice())
  return (m) => {
    const u = ((((m / k.long) % 1) + 1) % 1) * n
    const i = Math.floor(u)
    const s = (u - i) ** 2 * (3 - 2 * (u - i))
    return at[i % n]! * (1 - s) + at[(i + 1) % n]! * s
  }
}

// ---- shape and loudness

/** In over so many seconds, out over so many: nothing begins or ends with a click. */
export function ends(w: Wave, fadeIn = 0.001, fadeOut = 0.01): Wave {
  const [a, b] = [Math.min(w.length, Math.round(fadeIn * RATE)), Math.min(w.length, Math.round(fadeOut * RATE))]
  for (let i = 0; i < a; i++) w[i] *= i / a
  for (let i = 0; i < b; i++) w[w.length - 1 - i] *= i / b
  return w
}
export function shape(w: Wave, f: (t: number) => number): Wave {
  for (let i = 0; i < w.length; i++) w[i] *= f(i / RATE)
  return w
}
/** Up in `a` seconds, held for `hold`, and gone `d` seconds after. */
export const env = (a: number, hold: number, d: number) => (t: number): number =>
  t < a ? t / a : t < a + hold ? 1 : t < a + hold + d ? Math.exp((-6.9 * (t - a - hold)) / d) * (1 - (t - a - hold) / d) : 0
/** Up and down once, for `u` from 0 to 1; never below nothing, or a root of it is no number. */
export const hump = (u: number): number => Math.max(0, Math.sin(Math.PI * u))
/** Bends what is too loud, and with it makes it dirty. */
export const drive = (w: Wave, k: number): Wave => w.map((v) => Math.tanh(v * k) / Math.tanh(k))
export const peak = (w: Wave): number => {
  let m = 0
  for (const v of w) if (Math.abs(v) > m) m = Math.abs(v)
  return m
}
/** To an ear, in decibels: its loudest third of a second, which is about as long as an ear adds up. */
export function loudness(w: Wave): number {
  const k = weighed(w, RATE)
  const span = Math.round(RATE / 3)
  let [sum, most] = [0, 0]
  for (let i = 0; i < k.length; i++) {
    sum += k[i] * k[i]
    if (i >= span) sum -= k[i - span] * k[i - span]
    if (sum > most) most = sum
  }
  return 10 * Math.log10(most / span + 1e-18)
}
/** Exactly so loud to an ear, unless a peak of it would stick out. */
export function level(w: Wave, db: number, top = 0.6): Wave {
  const k = Math.min(10 ** ((db - loudness(w)) / 20), top / (peak(w) || 1))
  for (let i = 0; i < w.length; i++) w[i] *= k
  return w
}
/** Without the silence at its end. */
export function trimmed(w: Wave, floor = 0.0004): Wave {
  let n = w.length
  while (n > 64 && Math.abs(w[n - 1]) < floor) n--
  return ends(w.slice(0, n), 0, 0.006)
}

// ---- strings

export interface Pluck {
  /** Seconds until it is gone. */
  t: number
  /** Where on the string, 0 at the bridge to 0.5 in the middle: the nearer the bridge, the sharper. */
  at?: number
  /** 0 a thumb, 1 a pick of steel. */
  hard?: number
  /** How much of its brightness it loses each time round. */
  dull?: number
  /** Cents it is sharp when it is hit. */
  sharp?: number
  /** Cents up or down while it sounds. */
  bend?: (t: number) => number
}
/** A string: noise that runs round and round, a little duller each time. */
export function pluck(f: number, sec: number, dice: Dice, { t, at = 0.13, hard = 0.7, dull = 0.4, sharp = 0, bend }: Pluck): Wave {
  const n = Math.ceil(sec * RATE)
  const size = Math.ceil(RATE / (f * 0.8)) + 8
  const line = new Float32Array(size)
  const out: Wave = new Float32Array(n)
  const burst = Math.round(RATE / f)
  const gone = 10 ** (-3 / (t * f))
  let [low, prev, w] = [0, 0, 0]
  const comb = Math.max(1, Math.round((burst * at)))
  const noise = new Float32Array(burst)
  let y = 0
  for (let i = 0; i < burst; i++) noise[i] = y += (0.15 + 0.8 * hard) * (dice() * 2 - 1 - y)
  for (let i = 0; i < n; i++) {
    const s = i / RATE
    const cents = (bend ? bend(s) : 0) + (sharp ? sharp * Math.exp(-s * 18) : 0)
    // Round it goes in one swing, less what the filter below takes.
    const len = RATE / (f * 2 ** (cents / 1200)) - dull / (1 + dull) - 0
    const r = w - len + size * 2
    const k = Math.floor(r)
    const u = r - k
    const back = line[k % size] * (1 - u) + line[(k + 1) % size] * u
    low = (back + dull * prev) / (1 + dull)
    prev = back
    const push = i < burst ? noise[i] - (i >= comb ? noise[i - comb] : 0) : 0
    const v = push + low * gone
    line[w] = v
    w = (w + 1) % size
    out[i] = v
  }
  return out
}
