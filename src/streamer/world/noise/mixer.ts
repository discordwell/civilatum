import type { Out } from '../../../ui/audio/synth'
import { rng } from '../../../ui/audio/synth'
import { hiss, pass, RATE } from './dsp'
import type { Wave } from './dsp'

// The desk all voices go through. A voice is one wave that is played, once or round and round. There are never more than
// VOICES of them: when one more wants to be heard, the least of its own kind makes room, softly, or it stays out.

export const VOICES = 32
/** What plays, and how many of a kind at once. */
const MOST = { ground: 6, knock: 8, mouth: 5, band: 20,
  /** What there is to hear of a place by itself, and bells: both go on when he holds his breath. By noise/alp. */
  air: 13, bell: 13 } as const
export type Kind = keyof typeof MOST
/** How far ahead a voice may already be waiting for its moment. */
const SOON = 0.3

export interface How {
  kind?: Kind
  gain?: number
  /** 1 as it was made, 2 an octave up. */
  rate?: number
  /** Cents it goes to while it sounds. */
  slide?: number
  pan?: number
  /** Where it is by the time it is over: whoever goes past. */
  pans?: number
  /** Nothing above this many Hz: what is far away. */
  low?: number
  /** Not from its beginning, but from so many seconds on: after a pause. */
  from?: number
  /** Seconds after which it is let go, and how long that takes. */
  hold?: number
  fade?: number
  /** How much of it goes into the room. */
  send?: number
  /** How much of it goes out to the mountains, which give it back twice. By noise/alp. */
  echo?: number
  /** Who stays when it gets crowded: the greater. */
  weight?: number
}
export interface Voice {
  from: number
  until: number
  end(t: number, fade?: number): void
  /** Runs down like a record on which somebody lies: lower and lower, and gone after `sec`. */
  wind?(t: number, sec: number): void
}
interface Sounding extends Voice {
  kind: Kind
  weight: number
}
/** A voice that goes on until it is told not to, and what of it can be turned. */
export interface Held {
  rate: AudioParam
  gain(to: number, t: number, tau?: number): void
  pan(to: number, t: number): void
  /** Is it to be heard at all? */
  level: number
  end(t: number): void
}

const buffers = new WeakMap<Wave, AudioBuffer>()
export function bufferOf(w: Wave, rate = RATE): AudioBuffer {
  let b = buffers.get(w)
  if (!b) {
    b = new AudioBuffer({ length: w.length, sampleRate: rate, numberOfChannels: 1 })
    b.copyToChannel(w, 0)
    buffers.set(w, b)
  }
  return b
}

/** Whether the numbers of a buffer are gone for whoever holds them, as soon as it is played: so in Firefox, as the rules for sound have it, and not in Chrome and Safari. Nobody says so; it has to be tried. */
let takes: boolean | undefined
function takesAway(): boolean {
  if (takes !== undefined) return takes
  try {
    const b = new AudioBuffer({ length: 8, sampleRate: RATE, numberOfChannels: 1 }), data = b.getChannelData(0), src = new OfflineAudioContext(1, 8, RATE).createBufferSource()
    src.buffer = b
    src.start()
    return (takes = data.length === 0)
  } catch {
    return (takes = true)
  }
}
/** The same wave, but where the loudspeakers have it already: there is only one of each. A worker has no loudspeakers; and in Firefox there are two, for there it had been empty after its first note, and all of
 * the game was silent (2026-12-31). */
export function housed(w: Wave): Wave {
  if (typeof AudioBuffer === 'undefined' || w.length < 2) return w
  const b = bufferOf(w)
  if (takesAway()) return w
  const data = b.getChannelData(0) as Wave
  buffers.set(data, b)
  return data
}

/** The open air: a few late answers from far off, and no walls. A room has to be as fine as the loudspeakers it is heard from. */
const airs = new Map<number, AudioBuffer>()
function openAir(rate: number): AudioBuffer {
  let air = airs.get(rate)
  if (air) return air
  const dice = rng(77)
  airs.set(rate, (air = new AudioBuffer({ length: Math.round(1.1 * rate), sampleRate: rate, numberOfChannels: 2 })))
  for (const side of [0, 1]) {
    const w = pass(hiss(air.length / RATE, dice), 'low', (t) => 4200 * Math.exp(-t * 2.4) + 300).slice(0, air.length)
    for (let i = 0; i < w.length; i++) {
      const t = i / rate
      w[i] *= t < 0.012 ? 0 : 0.16 * Math.exp(-t * 6.2)
    }
    air.copyToChannel(w, side)
  }
  return air
}

/** How loud everything that is no music stands beside the band, before anybody has moved a slider (ear.ts). */
export const LEVELS = { ground: 0.65, knock: 0.7, mouth: 0.85 } as const
/** How much of the band comes back from its walls. */
const HALL = 0.18
const halls = new Map<number, AudioBuffer>()
/** A wooden room for two hundred people, not full: a few walls one after the other, and then all of them at once, darker and darker. */
export function hallOf(rate: number): AudioBuffer {
  let hall = halls.get(rate)
  if (hall) return hall
  const dice = rng(1907)
  const n = Math.round(1.5 * rate)
  halls.set(rate, (hall = new AudioBuffer({ length: n, sampleRate: rate, numberOfChannels: 2 })))
  const walls = [[0.0113, 0.5], [0.0171, 0.42], [0.0239, 0.4], [0.0307, 0.3], [0.0393, 0.3], [0.0486, 0.24], [0.0592, 0.2], [0.0713, 0.17]] as const
  for (const side of [0, 1]) {
    const w = new Float32Array(n)
    // Two tails: what is high is gone sooner. Each is noise that has been through one soft filter.
    let [a, b] = [0, 0]
    for (let i = 0; i < n; i++) {
      const t = i / rate
      const v = dice() * 2 - 1
      a += 0.5 * (v - a)
      b += 0.11 * (v - b)
      const in_ = Math.min(1, Math.max(0, (t - 0.012) / 0.05))
      w[i] = in_ * (0.052 * a * Math.exp(-t * 7.4) + 0.075 * b * Math.exp(-t * 4.1)) * (1 - t / 1.5)
    }
    for (const [i, [at, g]] of walls.entries()) {
      const j = Math.round(at * (1 + (side ? 0.041 : -0.037) * (i % 2 ? 1 : -1)) * rate)
      for (let k = 0; k < 14; k++) w[j + k]! += 0.26 * g * (i % 3 === 2 ? -1 : 1) * Math.exp(-k / 3.5) * (side === i % 2 ? 1 : 0.6)
    }
    hall.copyToChannel(w, side)
  }
  return hall
}

const caves = new Map<number, AudioBuffer>()
/** Stone on both sides and over him: the same knock six times in a tenth of a second, and a tail that is bright. */
function caveOf(rate: number): AudioBuffer {
  let cave = caves.get(rate)
  if (cave) return cave
  const dice = rng(411)
  const n = Math.round(0.95 * rate)
  caves.set(rate, (cave = new AudioBuffer({ length: n, sampleRate: rate, numberOfChannels: 2 })))
  for (const side of [0, 1]) {
    const w = new Float32Array(n)
    let a = 0
    for (let i = 0; i < n; i++) {
      const t = i / rate
      a += 0.42 * (dice() * 2 - 1 - a)
      w[i] = Math.min(1, t / 0.03) * 0.09 * a * Math.exp(-t * 6.6) * (1 - i / n)
    }
    for (let k = 1; k < 9; k++) { const j = Math.round((0.0134 * k + 0.0016 * (side ? k % 3 : (k + 1) % 3)) * rate); for (let q = 0; q < 10; q++) w[j + q]! += 0.2 * 0.74 ** k * Math.exp(-q / 3) }
    cave.copyToChannel(w, side)
  }
  return cave
}

const cliffs = new Map<number, AudioBuffer>()
/** A wall of rock a mile wide: what comes back from it comes from a hundred places, one after the other, and is dull. */
function cliffOf(rate: number): AudioBuffer {
  let cliff = cliffs.get(rate)
  if (cliff) return cliff
  const dice = rng(2962), n = Math.round(0.6 * rate)
  cliffs.set(rate, (cliff = new AudioBuffer({ length: n, sampleRate: rate, numberOfChannels: 2 })))
  for (const side of [0, 1]) {
    const w = new Float32Array(n)
    for (let i = 0, a = 0; i < n; i++) { const t = i / rate; a += 0.5 * (dice() * 2 - 1 - a); w[i] = 0.085 * a * Math.min(1, t / 0.02) * Math.exp(-t * 9) * (1 - i / n) }
    for (let k = 0; k < 7; k++) { const j = Math.round((0.004 + 0.011 * k * (0.8 + 0.4 * dice())) * rate); for (let q = 0; q < 8; q++) w[j + q]! += 0.24 * 0.7 ** k * Math.exp(-q / 3) }
    cliff.copyToChannel(w, side)
  }
  return cliff
}
/** When the mountains answer, in seconds; what is left of it there (Hz); and how loud. */
const ANSWERS = [[1.5, 1900, 0.42], [2.9, 1050, 0.24]] as const

export type Mixer = ReturnType<typeof mixer>

export function mixer({ ctx, dest }: Out) {
  const gain = (v: number, to: AudioNode) => {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(to)
    return g
  }
  /** Two channels, always: a sum that is now one and now two makes some browsers drop a beat of silence. */
  const bus = (v: number, to: AudioNode) => {
    const g = gain(v, to)
    g.channelCount = 2
    g.channelCountMode = 'explicit'
    return g
  }
  const all = bus(1, dest)
  /** Everything but who has a mouth: what stops when he holds his breath, echoes too. */
  const rest = bus(1, all)
  /** What makes room in the band for whatever happens. */
  const duck = bus(1, rest)
  const buses = { ground: bus(LEVELS.ground, rest), knock: bus(LEVELS.knock, rest), mouth: bus(LEVELS.mouth, all), band: bus(1, duck), air: bus(1, all), bell: bus(1, all) }
  const room = ctx.createConvolver()
  room.normalize = false
  room.buffer = openAir(ctx.sampleRate)
  room.connect(rest)
  // The band stands in a hall of its own, on the island too: without one it sounds like a toy. What is low stays out of it.
  const hall = ctx.createConvolver()
  hall.normalize = false
  hall.buffer = hallOf(ctx.sampleRate)
  const door = ctx.createBiquadFilter()
  door.type = 'highpass'
  door.frequency.value = 320
  duck.connect(door).connect(hall).connect(bus(HALL, rest))
  // Under a bridge, in a pipe, in the car wash: near walls that answer at once. Shut until somebody is in there.
  const cave = ctx.createConvolver()
  cave.normalize = false
  cave.buffer = caveOf(ctx.sampleRate)
  const mouthOf = bus(0, cave)
  for (const b of [buses.ground, buses.knock, buses.mouth]) b.connect(mouthOf)
  duck.connect(gain(0.4, mouthOf))
  cave.connect(rest)
  /** Built when somebody first calls out to them: the island has none. */
  let mountains: { in: GainNode; from: StereoPannerNode[] } | null = null
  const farOff = () => {
    if (mountains) return mountains
    const [cliff, into] = [ctx.createConvolver(), ctx.createGain()]
    cliff.normalize = false
    cliff.buffer = cliffOf(ctx.sampleRate)
    cliff.connect(all)
    const from = ANSWERS.map(([sec, hz, k]) => {
      const [late, low, dull, p] = [ctx.createDelay(4), ctx.createBiquadFilter(), ctx.createBiquadFilter(), ctx.createStereoPanner()]
      late.delayTime.value = sec
      low.type = 'highpass'
      low.frequency.value = 190
      dull.frequency.value = hz
      into.connect(late).connect(low).connect(dull).connect(p).connect(gain(k, cliff))
      return p
    })
    return (mountains = { in: into, from })
  }
  let inside = 0
  let voices: Sounding[] = []
  /** The most there ever were at once, for whoever checks it. */
  let most = 0

  const now = (t: number, kind?: Kind) =>
    voices.filter((v) => v.until > t && v.from <= t + 0.001 && (!kind || v.kind === kind))
  /** Whoever sounds at `t` or is about to, those who are just leaving too. */
  const crowd = (t: number) => voices.filter((v) => v.until > t && v.from < t + SOON)
  /** Is there room for one more? If not it is made for the next, and this one stays out, unless it is more than somebody else is. */
  const admit = (kind: Kind, weight: number, t: number): boolean => {
    voices = voices.filter((v) => v.until > Math.max(ctx.currentTime, t - 0.5))
    const least = (of: Sounding[]) => of.reduce((a, b) => (worth(b, t) < worth(a, t) ? b : a))
    const all = crowd(t)
    if (all.length >= VOICES - (weight >= 2 ? 3 : 7)) return false
    const own = now(t, kind)
    if (own.length < MOST[kind]) return true
    const out = least(own)
    // Of two that begin at the same moment the first one stays.
    if (out.until === Infinity || worth(out, t) > weight || out.from > t - 0.05) return false
    out.end(t, 0.006)
    return true
  }
  /** One that has nearly rung out is easier to let go. */
  const worth = (v: Sounding, t: number) => v.weight * (v.until === Infinity ? 1 : Math.min(1, (v.until - t) / 0.3))
  const enter = (v: Sounding) => {
    voices.push(v)
    most = Math.max(most, now(v.from).length)
  }

  return {
    ctx,
    buses,
    all: all.gain,
    count: (t = ctx.currentTime) => now(t).length,
    most: () => most,
    /** Plays a wave once. Null when nobody would have heard it. What was due before the clock began it plays at once: a browser refuses every time below nought. */
    play(w: Wave, due: number, how: How = {}): Voice | null {
      const t = Math.max(0, due)
      const { kind = 'knock', gain: k = 1, rate = 1, slide, pan = 0, pans, low, from = 0, hold, fade = 0.03, send = 0, echo = 0, weight = k } = how
      if (k < 0.004 || w.length < 2 || !admit(kind, weight, t)) return null
      const src = ctx.createBufferSource()
      src.buffer = bufferOf(w)
      src.playbackRate.value = rate
      if (slide) {
        src.detune.setValueAtTime(0, t)
        src.detune.linearRampToValueAtTime(slide, t + (hold ?? w.length / RATE / rate))
      }
      const g = ctx.createGain()
      g.gain.value = k
      let node: AudioNode = src
      if (low && low < 14000) {
        const lp = ctx.createBiquadFilter()
        lp.frequency.value = low
        node = node.connect(lp)
      }
      node = node.connect(g)
      if (Math.abs(pan) > 0.02 || pans !== undefined) {
        const p = ctx.createStereoPanner()
        p.pan.value = Math.max(-1, Math.min(1, pan))
        if (pans !== undefined) p.pan.setValueAtTime(p.pan.value, t), p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, pans)), t + w.length / RATE / rate)
        node = node.connect(p)
      }
      node.connect(buses[kind])
      if (send) node.connect(gain(send, room))
      if (echo) node.connect(gain(echo, farOff().in))
      const long = w.length / RATE / rate - from
      const v: Sounding = {
        kind,
        weight,
        from: t,
        until: t + long,
        end(when, out = fade) {
          const at = Math.max(0, when)
          if (at + out * 5 >= v.until) return
          // It has not begun yet, and now it never will.
          if (at < v.from) {
            g.gain.setValueAtTime(0, at)
            src.stop(v.from + 0.001)
            v.until = at
            return
          }
          g.gain.setTargetAtTime(0, Math.max(at, v.from), out)
          v.until = Math.max(at, v.from) + out * 5
          src.stop(v.until + 0.02)
        },
        wind(when, sec) {
          const at = Math.max(0, when)
          if (v.from > at) return v.end(at, 0.01)
          if (!slide) src.detune.setValueAtTime(0, at)
          src.detune.linearRampToValueAtTime(-3100, at + sec)
          v.end(at + sec * 0.55, sec * 0.16)
        },
      }
      if (from) g.gain.setValueAtTime(0, t), g.gain.linearRampToValueAtTime(k, t + 0.4), src.start(t, from * rate)
      else src.start(t)
      src.stop(t + long + 0.02)
      enter(v)
      if (hold !== undefined) v.end(t + hold)
      return v
    },
    /** Plays a wave round and round through `through`, silent until it is given a gain. `wide`: in each ear another part of it, for what is all round him. */
    hold(w: Wave, due: number, kind: Kind, through?: (src: AudioNode) => AudioNode, weight = 9, wide = false): Held {
      const t = Math.max(0, due)
      const src = ctx.createBufferSource()
      src.buffer = bufferOf(w)
      src.loop = true
      const g = ctx.createGain()
      g.gain.value = 0
      const p = ctx.createStereoPanner()
      // Not always from its beginning.
      const long = w.length / RATE, from = (t * 0.377) % long, sources = [src]
      let into: AudioNode = src
      if (wide) {
        const [other, both] = [ctx.createBufferSource(), ctx.createChannelMerger(2)]
        other.buffer = src.buffer
        other.loop = true
        src.connect(both, 0, 0)
        other.connect(both, 0, 1)
        other.start(t, (from + long * 0.46) % long)
        sources.push(other)
        into = both
      }
      ;(through ? through(into) : into).connect(g).connect(p).connect(buses[kind])
      src.start(t, from)
      const v: Sounding = { kind, weight, from: t, until: Infinity, end: (at) => held.end(at) }
      const held: Held = {
        rate: src.playbackRate,
        level: 0,
        gain(to, at, tau = 0.03) {
          if (Math.abs(to - held.level) < 0.001 * (1 + held.level) && (to > 0 || held.level === 0)) return
          held.level = to
          g.gain.setTargetAtTime(to, Math.max(0, at), tau)
        },
        pan: (to, at) => void p.pan.setTargetAtTime(Math.max(-1, Math.min(1, to)), Math.max(0, at), 0.05),
        end(when) {
          const at = Math.max(0, when)
          if (v.until < Infinity) return
          g.gain.setTargetAtTime(0, at, 0.015)
          v.until = at + 0.1
          for (const x of sources) x.stop(at + 0.12)
        },
      }
      enter(v)
      return held
    },
    /** From which side, -1 to 1, the first and the second answer of the mountains comes now. */
    turn(sides: readonly number[], t: number) {
      for (const [i, p] of (mountains?.from ?? []).entries()) p.pan.setTargetAtTime(0.75 * sides[i]!, t, 0.15)
    },
    /** How much of a roof is over him, 0 to 1. */
    space(k: number, t: number) {
      if (Math.abs(k - inside) < 0.04) return
      mouthOf.gain.setTargetAtTime((inside = k), t, 0.12)
    },
    /** The band steps back by `k`, for `sec`, and comes back. */
    dip(t: number, k: number, sec = 0.07) {
      duck.gain.setTargetAtTime(1 - k, t, 0.012)
      duck.gain.setTargetAtTime(1, t + sec, sec > 0.2 ? 0.02 : 0.16)
    },
    /** Not a sound but his own, from `t` until then. */
    breath(t: number, until: number) {
      rest.gain.setTargetAtTime(0, t, 0.018)
      rest.gain.setTargetAtTime(1, until - 0.005, 0.002)
    },
    /** All of a kind run down at once. */
    wind(t: number, kind: Kind, sec: number) {
      for (const v of voices) if (v.kind === kind && v.until > t) (v.wind ?? v.end)(t, sec)
    },
    /** Everybody stops, those too who were only going to begin. */
    quiet(t: number, kind?: Kind) {
      for (const v of voices) if (v.until > t && (!kind || v.kind === kind)) v.end(t, 0.02)
    },
  }
}
